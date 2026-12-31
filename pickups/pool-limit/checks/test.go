package fastjson

import (
	"fmt"
	"strings"
	"testing"
)

var trialCaps []int

func TestTrial(t *testing.T) {
	type limited interface { PutWithLimit(*Parser, int) }
	for _, size := range []int{131072, 256} {
		trialCaps = nil
		var pool ParserPool
		cutoff, hasCutoff := any(&pool).(limited)
		in := "{\"label\":\"" + strings.Repeat("x", size) + "\"}"
		ps := make([]*Parser, 4)
		for i := range ps {
			p := pool.Get()
			ps[i] = p
			v, err := p.Parse(in)
			if err != nil || len(v.GetStringBytes("label")) != size || v.String() != in {
				t.Fatal("parse", err)
			}
		}
		for _, p := range ps {
			if hasCutoff {
				cutoff.PutWithLimit(p, 65536)
			} else {
				pool.Put(p)
			}
		}
		sum := 0
		for _, v := range trialCaps { sum += v }
		fmt.Printf("OBS|Four parsers of %d|input capacity admitted in bytes|%d\n", size, sum)
		if !hasCutoff || size == 256 {
			if len(trialCaps) != 4 { t.Fatal("unexpected drop") }
		} else if len(trialCaps) != 0 { t.Fatal("unexpected admission") }
		p := pool.Get()
		if _, err := p.Parse("["); err == nil { t.Fatal("bad JSON") }
		v, err := p.Parse("[42]")
		if err != nil || v.GetInt("0") != 42 { t.Fatal("reuse", err) }
		if hasCutoff {
			trialCaps = nil
			cutoff.PutWithLimit(p, cap(p.b))
			if len(trialCaps) != 1 { t.Fatal("boundary") }
			trialCaps = nil
			cutoff.PutWithLimit(pool.Get(), -1)
			if len(trialCaps) != 0 { t.Fatal("disabled") }
		}
	}
}
