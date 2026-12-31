package memlimit

import (
	"errors"
	"fmt"
	"runtime/debug"
	"runtime/metrics"
	"testing"
)

const hasReserve = true
func TestTrial(t *testing.T) {
	const mib = 1 << 20
	prev := debug.SetMemoryLimit(-1)
	defer debug.SetMemoryLimit(prev)
	t.Setenv("GOMEMLIMIT","")
	t.Setenv("AUTOMEMLIMIT","0.875")
	working := make([]byte, 1<<20)
	working[0] = 3
	for _, n := range []uint64{96,0} {
		p := ApplyReserve(Limit(512*mib),n*mib)
		applied, err := Set(WithProvider(p))
		want := uint64(512*mib)
		if hasReserve { want -= n*mib }
		if err != nil || applied != int64(want/8*7) { t.Fatal("policy",applied,err) }
		sample := []metrics.Sample{{Name:"/gc/gomemlimit:bytes"}}
		metrics.Read(sample)
		if sample[0].Value.Uint64() != uint64(applied) { t.Fatal("runtime limit") }
		fmt.Printf("OBS|Reserve %d MiB|Go soft limit in bytes|%d\n",n,sample[0].Value.Uint64())
	}
	saved := debug.SetMemoryLimit(-1)
	if hasReserve {
		for _, limit := range []uint64{0,1,96} {
			got, err := Set(WithProvider(ApplyReserve(Limit(limit*mib),96*mib)))
			if err == nil || got != saved || debug.SetMemoryLimit(-1) != saved { t.Fatal("invalid reserve") }
		}
	}
	bad := errors.New("missing provider")
	if _, err := ApplyReserve(func()(uint64,error){return 0,bad},1)(); !errors.Is(err,bad) { t.Fatal(err) }
	t.Setenv("GOMEMLIMIT","128MiB")
	if got,err:=Set(WithProvider(ApplyReserve(Limit(512*mib),96*mib))); err!=nil || got!=saved { t.Fatal("override") }
	fmt.Printf("OBS|Explicit environment|runtime change in bytes|%d\n",saved-debug.SetMemoryLimit(-1))
	if working[0]!=3 { t.Fatal("live data") }
}
