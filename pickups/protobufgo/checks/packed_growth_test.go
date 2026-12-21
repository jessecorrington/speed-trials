package impl

import (
	"encoding/binary"
	"math/rand/v2"
	"testing"
)

func TestReservationMatchesVarints(t *testing.T) {
	rng := rand.New(rand.NewPCG(1, 2))
	for pad := 0; pad < 16; pad++ {
		storage := make([]byte, pad, 2048)
		for count := 0; count < 160; count++ {
			b := storage[pad:]
			for _, spare := range []int{0, count / 2, max(0, count-1), count, len(b), len(b) + 1} {
				want := count
				if spare >= count {
					want = 0
				}
				if got := packedVarintGrowth(b, spare); got != want {
					t.Fatalf("pad %d count %d spare %d got %d, want %d", pad, count, spare, got, want)
				}
			}
			v := rng.Uint64() >> rng.IntN(64)
			storage = binary.AppendUvarint(storage, v)
		}
	}
}
