package fastcache

import (
	"bytes"
	"fmt"
	"reflect"
	"sync"
	"testing"
	"unsafe"
)

func TestTrial(t *testing.T) {
	c:=New(1)
	for _, distinct:=range []int{64,1} {
		c.Reset()
		for i:=0;i<64;i++ {
			key:=[]byte(fmt.Sprint(i%distinct))
			if c.GetBig(nil,key)!=nil {t.Fatal("miss")}
		}
		var snapshot Stats
		c.UpdateStats(&snapshot)
		if snapshot.GetBigCalls!=64 || snapshot.GetCalls!=64 {t.Fatal("counts",snapshot)}
		c.UpdateStats(&snapshot)
		if snapshot.GetBigCalls!=128 {t.Fatal("additive")}
		peak:=c.bigStats.GetBigCalls
		shards:=reflect.ValueOf(c).Elem().FieldByName("bigReads")
		if shards.IsValid(){
			for i:=0;i<shards.Len();i++ {
				v:=shards.Index(i).FieldByName("calls").Uint()
				if peak<v {peak=v}
			}
		}
		fmt.Printf("OBS|%d keys|updates to busiest counter|%d\n",distinct,peak)
		fmt.Printf("OBS|%d keys snapshot|total after two additions|%d\n",distinct,snapshot.GetBigCalls)
	}
	fmt.Printf("OBS|Cache header|bytes|%d\n",unsafe.Sizeof(*c))
	c.Reset()
	v:=bytes.Repeat([]byte("w"),maxSubvalueLen+19)
	c.SetBig([]byte("a"),v)
	c.Set([]byte("bad"),[]byte{1,2})
	if c.GetBig(nil,[]byte("bad"))!=nil {t.Fatal("metadata")}
	var wg sync.WaitGroup
	for i:=0;i<4;i++ {
		wg.Add(1)
		go func(){
			defer wg.Done()
			if !bytes.Equal(c.GetBig([]byte("!"),[]byte("a")),append([]byte("!"),v...)) {t.Error("value")}
		}()
	}
	wg.Wait()
	var s Stats
	c.UpdateStats(&s)
	if s.SetBigCalls!=1 || s.GetBigCalls!=5 || s.InvalidMetavalueErrors!=1 {t.Fatal(s)}
	c.Reset()
	s.Reset()
	c.UpdateStats(&s)
	if s.GetBigCalls!=0 || s.SetBigCalls!=0 {t.Fatal("reset")}
}
