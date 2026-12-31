package prometheus

import (
	"fmt"
	"strconv"
	"testing"
)

// Count only name resolutions during deletion. Verify the identity of every
// survivor through the public API after saving the count.
func TestSpeedTrialsPartialDelete(t *testing.T) {
	for _, c := range []struct {
		label   string
		size    int
		curried bool
		invalid bool
	}{
		{"4096 metrics", 4096, false, false},
		{"Curried region", 4096, true, false},
		{"Unknown label", 4096, false, true},
		{"One metric", 1, false, false},
		{"Empty vector", 0, false, false},
	} {
		v := NewGaugeVec(GaugeOpts{Name: "active", Help: "Fixture."}, []string{"id", "region", "pool"})
		labels := func(i int) (string, string, string) {
			region, pool := "east", "cold"
			if i%8 < 4 {
				region = "west"
			}
			if i%4 == 0 {
				pool = "hot"
			}
			return strconv.Itoa(i), region, pool
		}
		for i := 0; i < c.size; i++ {
			v.WithLabelValues(labels(i)).Inc()
		}
		view, filter := v, Labels{"pool": "hot"}
		if c.curried {
			view = v.MustCurryWith(Labels{"region": "west"})
		}
		if c.invalid {
			filter = Labels{"missing": "hot"}
		}
		speedTrialsLookups.Store(0)
		removed := view.DeletePartialMatch(filter)
		lookups := speedTrialsLookups.Load()
		want := 0
		for i := 0; i < c.size; i++ {
			id, region, pool := labels(i)
			match := !c.invalid && pool == "hot" && (!c.curried || region == "west")
			if match {
				want++
			}
			if v.DeleteLabelValues(id, region, pool) == match {
				t.Fatalf("%s: wrong survivor at %s", c.label, id)
			}
		}
		if removed != want {
			t.Fatalf("%s: removed %d, want %d", c.label, removed, want)
		}
		fmt.Printf("OBS|%s|label name lookups|%d\n", c.label, lookups)
	}
}
