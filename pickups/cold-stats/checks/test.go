package bigcache

import (
	"bytes"
	"context"
	"fmt"
	"testing"
	"time"
	"unsafe"
	"reflect"
)

type trialLog struct{ calls int }
func (l *trialLog) Printf(format string, args ...interface{}) { l.calls++ }
type trialHash struct{}
func (trialHash) Sum64(string) uint64 {return 1}

func TestTrial(t *testing.T) {
	for _, n := range []int{64,1} {
		cfg := DefaultConfig(time.Hour)
		cfg.Shards=n
		cfg.Logger=nil
		stats:=true
		cfg.CleanWindow = 0
		cfg.MaxEntrySize = 32
		cfg.MaxEntriesInWindow = 64
		cfg.Verbose = false
		cfg.StatsEnabled = stats
		c, err := New(context.Background(), cfg)
		if err != nil { t.Fatal(err) }
		s := c.shards[0]
		_ = s
		_ = unsafe.Sizeof(*s)
		payload := bytes.Repeat([]byte("x"), 131072)
		if err := c.Set("a", payload); err != nil { t.Fatal(err) }
		if err := c.Set("b", []byte("b")); err != nil { t.Fatal(err) }
		if err := c.Append("b", []byte("!")); err != nil { t.Fatal(err) }
		before := c.Stats().Hits
		for key, want := range map[string][]byte{"a":payload,"b":[]byte("b!")} {
			got, err := c.Get(key)
			if err != nil || !bytes.Equal(got, want) { t.Fatal(err) }
		}
		if c.Stats().Hits-before != 2 { t.Fatal("hits") }
		if (c.KeyMetadata("a").RequestCount > 0) != stats { t.Fatal("metadata") }
		if err := c.Delete("b"); err != nil { t.Fatal(err) }
		if err := c.Reset(); err != nil || c.Len() != 0 { t.Fatal("reset",err) }
		if c.KeyMetadata("a").RequestCount != 0 { t.Fatal("metadata reset") }
		if _, err := c.Get("a"); err == nil { t.Fatal("stale") }
		if err := c.Set("", []byte("ok")); err != nil { t.Fatal(err) }
		if v, err := c.Get(""); err != nil || string(v) != "ok" { t.Fatal("reuse") }
		size:=unsafe.Sizeof(*s)*uintptr(n)
		if f,ok:=reflect.TypeOf(*s).FieldByName("shardHooks");ok {
			size+=f.Type.Elem().Size()
		}
		loggers:=make(map[Logger]bool)
		for _,sh:=range c.shards {loggers[sh.logger]=true}
		fmt.Printf("OBS|%d shards|shard and hook bytes|%d\n",n,size)
		fmt.Printf("OBS|%d loggers|default logger instances|%d\n",n,len(loggers))
		if err := c.Close(); err != nil { t.Fatal(err) }
	}

	cfg:=DefaultConfig(time.Hour)
	cfg.Shards=2
	cfg.CleanWindow=0
	cfg.MaxEntriesInWindow=16
	cfg.Hasher=trialHash{}
	cfg.Verbose=true
	logger:=new(trialLog)
	cfg.Logger=logger
	removed:=0
	cfg.OnRemove=func(key string, data []byte) {
		if key!="a" || string(data)!="123" { t.Fatal("callback") }
		removed++
	}
	c,e:=New(context.Background(),cfg)
	if e!=nil {t.Fatal(e)}
	defer c.Close()
	if e:=c.Set("a",[]byte("123"));e!=nil {t.Fatal(e)}
	if _,e:=c.Get("b");e!=ErrEntryNotFound || logger.calls!=1 {t.Fatal("log",e,logger.calls)}
	if e:=c.Delete("a");e!=nil || removed!=1 {t.Fatal("remove",e,removed)}
}
