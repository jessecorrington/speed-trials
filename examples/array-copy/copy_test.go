package copydemo

import (
	"fmt"
	"testing"
)

// Each visit sees the same order when the headers stay stable. Try every
// arrangement of occupied and empty entries, including both edge cases.
func TestStableTable(t *testing.T) {
	for mask := 0; mask < 16; mask++ {
		var table Table
		var want string
		for i := range table.Buckets {
			if mask&(1<<i) != 0 {
				value := byte('A' + i)
				table.Buckets[i] = []byte{value}
				want += string(value)
			}
		}
		for label, walk := range map[string]func(*Table, func([]byte)){"snapshot": Snapshot, "view": View} {
			var got string
			walk(&table, func(b []byte) { got += string(b) })
			if got != want {
				t.Fatalf("%s with mask %04b gave %q, want %q", label, mask, got, want)
			}
		}
	}
}

func Example() {
	for _, walk := range []func(*Table, func([]byte)){Snapshot, View} {
		table := Table{Buckets: [4][]byte{[]byte("A"), []byte("B")}}
		walk(&table, func(b []byte) {
			fmt.Print(string(b))
			table.Buckets[1] = []byte("C")
		})
		fmt.Println()
	}
	// Output:
	// AB
	// AC
}

// Copying a slice header still leaves both loops sharing its underlying bytes.
func TestPayloadMutation(t *testing.T) {
	for _, walk := range []func(*Table, func([]byte)){Snapshot, View} {
		var got string
		table := Table{Buckets: [4][]byte{[]byte("A"), []byte("B")}}
		walk(&table, func(b []byte) {
			got += string(b)
			table.Buckets[1][0] = 'C'
		})
		if got != "AC" {
			t.Fatalf("saw %q, want shared payload AC", got)
		}
	}
}
