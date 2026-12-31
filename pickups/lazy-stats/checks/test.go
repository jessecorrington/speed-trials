package bigcache

import (
	"bytes"
	"context"
	"fmt"
	"testing"
	"time"
	"unsafe"
)

func TestTrial(t *testing.T) {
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
		maps := 0
		for _, sh := range c.shards { if sh.hashmapStats != nil { maps++ } }
		fmt.Printf("OBS|Stats %t|live per-key maps|%d\n",stats,maps)
		if err := c.Close(); err != nil { t.Fatal(err) }
	}
}
