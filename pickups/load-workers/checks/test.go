package fastcache

import (
	"fmt"
	"os"
	"path/filepath"
	"reflect"
	"sync/atomic"
	"runtime"
	"testing"
	"github.com/golang/snappy"
)

const bounded = false
var gate chan struct{}
var entered chan int
var live, peak atomic.Int32
func trialGate(r *snappy.Reader) func() {
	n := live.Add(1)
	for p := peak.Load(); n > p; p = peak.Load() {
		if peak.CompareAndSwap(p,n) { break }
	}
	v := reflect.ValueOf(r).Elem()
	entered <- v.FieldByName("buf").Cap() + v.FieldByName("decoded").Cap()
	<-gate
	return func(){ live.Add(-1) }
}

func TestTrial(t *testing.T) {
	prev := runtime.GOMAXPROCS(2)
	defer runtime.GOMAXPROCS(prev)
	dir := filepath.Join(t.TempDir(), "snapshot")
	c := New(1)
	c.Set([]byte("a"), []byte("kept"))
	if err := c.SaveToFile(dir); err != nil { t.Fatal(err) }
	c.Reset()
	for _, files := range []int{1,6} {
		for i:=1;i<files;i++ {
			if err := os.WriteFile(filepath.Join(dir, fmt.Sprintf("data.%d.bin", i)), nil, 0600); err != nil { t.Fatal(err) }
		}
		peak.Store(0)
		entered = make(chan int, files)
		gate = make(chan struct{})
		total := files
		if bounded && files > 2 { total = 2 }
		done := make(chan error,1)
		go func(){
			got, err := LoadFromFile(dir)
			if err == nil {
				if string(got.Get(nil, []byte("a"))) != "kept" { err = fmt.Errorf("value lost") }
				got.Reset()
			}
			done <- err
		}()
		size := 0
		for i:=0; i<total; i++ { size += <- entered }
		close(gate)
		if err := <-done; err != nil { t.Fatal(err) }
		if int(peak.Load()) != total || live.Load() != 0 { t.Fatal("concurrency bound") }
		if len(entered)+total != files { t.Fatal("skipped file") }
		fmt.Printf("OBS|%d snapshot files|simultaneous decoder buffer bytes|%d\n",files,size)
		fmt.Printf("OBS|%d files drained|opened readers|%d\n",files,len(entered)+total)
	}
	entered = make(chan int, 7)
	if err := os.WriteFile(filepath.Join(dir, "data.6.bin"), []byte("bad"), 0600); err != nil { t.Fatal(err) }
	if _, err := LoadFromFile(dir); err == nil || len(entered) != 7 { t.Fatal("error drain", err) }
}
