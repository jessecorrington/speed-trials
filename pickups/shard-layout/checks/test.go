package bigcache

import (
	"bytes"
	"context"
	"fmt"
	"runtime"
	"testing"
	"time"
	"unsafe"
)

var keep [32]*cacheShard

func TestTrial(t *testing.T) {
	var first, last runtime.MemStats
	runtime.ReadMemStats(&first)
	for i := range keep { keep[i] = new(cacheShard) }
	runtime.ReadMemStats(&last)
	class := 0
	for i, b := range last.BySize {
		if b.Mallocs - first.BySize[i].Mallocs >= uint64(len(keep)) && uintptr(b.Size) >= unsafe.Sizeof(cacheShard{}) {
			if class != 0 { t.Fatal("ambiguous allocator class") }
			class = int(b.Size)
		}
	}
	if class == 0 { t.Fatal("allocator class unavailable") }
	fmt.Printf("OBS|Go allocator class|bytes per shard allocation|%d\n", class)
	runtime.KeepAlive(keep)
	for _, stats := range []bool{false,true} {
		cfg := DefaultConfig(time.Hour)
		cfg.Shards = 8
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
		if !stats {
			fmt.Printf("OBS|Shard stride|bytes|%d\n", unsafe.Sizeof(*s))
			fmt.Printf("OBS|Queue stride|bytes|%d\n", unsafe.Sizeof(s.entries))
			fmt.Printf("OBS|Shard pointer array|bytes|%d\n", uintptr(len(c.shards))*unsafe.Sizeof(s))
			fmt.Printf("OBS|Offset of statistics|bytes|%d\n", unsafe.Offsetof(s.stats))
			if unsafe.Offsetof(s.stats)%8 != 0 { t.Fatal("atomic alignment") }
		}
		if err := c.Close(); err != nil { t.Fatal(err) }
	}
}
