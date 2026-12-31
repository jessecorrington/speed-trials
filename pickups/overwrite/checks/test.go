package hashmap

import (
	"fmt"
	"testing"
	"unsafe"
)

func TestTrial(t *testing.T) {
	var m Map[int, int]
	for i := 0; i < 870; i++ {
		if _, ok := m.Set(i, -1); ok {
			t.Fatal("new")
		}
	}
	if m.growAt != m.Len() || len(m.buckets) != 1024 {
		t.Fatal("expected threshold")
	}
	for i := 0; i < 870; i++ {
		if v, ok := m.Set(i, i+2); !ok || v != -1 || m.Len() != 870 {
			t.Fatal("replace", i)
		}
	}
	fmt.Printf("OBS|Update at threshold|buckets|%d\n", len(m.buckets))
	fmt.Printf("OBS|Table backing|bucket bytes|%d\n", uintptr(cap(m.buckets))*unsafe.Sizeof(m.buckets[0]))
	if _, ok := m.Set(870, 872); ok {
		t.Fatal("unexpected old value")
	}
	fmt.Printf("OBS|Insert new key|buckets|%d\n", len(m.buckets))
	for i := 0; i < 871; i++ {
		if v, ok := m.Get(i); !ok || v != i+2 {
			t.Fatal("get", i)
		}
		if v, ok := m.Delete(i); !ok || v != i+2 {
			t.Fatal("delete", i)
		}
	}
	if m.Len() != 0 { t.Fatal("not empty") }
	fmt.Printf("OBS|After deletes|buckets|%d\n", len(m.buckets))
	s := New[string, string](0)
	for _, k := range []string{"", "α", "1", "\x00", "b", "A"} { s.Set(k, k) }
	if prev, ok := s.Set("", "next"); !ok || prev != "" || s.Len() != 6 { t.Fatal("strings") }
	if _, ok := s.Get("z"); ok { t.Fatal("miss") }
}
