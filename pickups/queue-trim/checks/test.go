package bigcache

import (
	"bytes"
	"context"
	"fmt"
	"testing"
	"time"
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
		initial := c.Capacity()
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
		label := "Ordinary reset"
		reset := c.Reset
		if stats {
			label = "Trim on reset"
			if capper, ok := any(c).(interface{ResetAndTrim() error}); ok {
				reset = capper.ResetAndTrim
			}
		}
		if err := reset(); err != nil || c.Len() != 0 { t.Fatal("reset",err) }
		if c.KeyMetadata("a").RequestCount != 0 { t.Fatal("metadata reset") }
		if _, err := c.Get("a"); err == nil { t.Fatal("stale") }
		if err := c.Set("", []byte("ok")); err != nil { t.Fatal(err) }
		if v, err := c.Get(""); err != nil || string(v) != "ok" { t.Fatal("reuse") }
		fmt.Printf("OBS|%s|queue capacity in bytes|%d\n",label,c.Capacity())
		if stats {
			fmt.Printf("OBS|Initial|queue capacity in bytes|%d\n",initial)
			for _, sh := range c.shards { if sh.entries.Capacity() < initial/cfg.Shards { t.Fatal("undersized") } }
		}
		if err := c.Close(); err != nil { t.Fatal(err) }
	}
}
