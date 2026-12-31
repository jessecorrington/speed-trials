package hyperloglog

import (
	"bytes"
	"fmt"
	"slices"
	"testing"
)

var trialReads int

func TestTrial(t *testing.T) {
	existing := []uint32{0, 127, 255, 16638, 33022}
	for i := uint32(0); i < 59; i++ { existing = append(existing, 50000+i*13) }
	for _, tc := range []struct {
		title string
		add []uint32
	}{
		{"Low keys",func() []uint32{var low []uint32;for i:=uint32(1);i<127;i++ {low=append(low,i)};return low}()},
		{"Duplicate and low",[]uint32{0,1,255,255}},
		{"High keys",[]uint32{60000,70000,4294967295}},
		{"Middle",[]uint32{50013,50014,50016}},
		{"Last overlap",[]uint32{existing[len(existing)-1]}},
	} {
		s := New()
		for _, k := range existing { s.sparseList.Append(k) }
		for _, k := range tc.add { s.tmpSet.add(k) }
		keys := append(slices.Clone(existing), tc.add...)
		slices.Sort(keys)
		keys = slices.Compact(keys)
		ref := newCompressedList(0)
		for _, k := range keys { ref.Append(k) }
		trialReads = 0
		s.mergeSparse()
		got := s.sparseList
		if !bytes.Equal(ref.b,got.b) || ref.count != got.count || ref.last != got.last || s.tmpSet.Len() != 0 {
			t.Fatal(tc.title)
		}
		fmt.Printf("OBS|%s|old varints decoded|%d\n", tc.title, trialReads)
		if tc.title == "Low keys" { fmt.Printf("OBS|Low key stream|encoded gap bytes|%d\n",len(got.b)) }
		iter := got.Iter()
		for _, k := range keys {
			if !iter.HasNext() || iter.Next() != k { t.Fatal("decode") }
		}
		if iter.HasNext() { t.Fatal("tail") }
	}
}
