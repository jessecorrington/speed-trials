// Package copydemo shows how changing the expression in range affects a callback.
// These two functions read the same input when the table stays stable.
package copydemo

type Table struct {
	Buckets [4][]byte
}

func Snapshot(t *Table, visit func([]byte)) {
	for _, bucket := range t.Buckets {
		if len(bucket) != 0 {
			visit(bucket)
		}
	}
}

func View(t *Table, visit func([]byte)) {
	for _, bucket := range t.Buckets[:] {
		if len(bucket) != 0 {
			visit(bucket)
		}
	}
}
