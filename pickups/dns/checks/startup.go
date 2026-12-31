package atom

import (
	"fmt"
	"log/slog"
	"strings"
	"testing"

	"codeberg.org/miekg/dns"
)

func TestSpeedTrialsStartup(t *testing.T) {
	old := slog.Default()
	slog.SetDefault(slog.New(slog.DiscardHandler))
	defer slog.SetDefault(old)
	for _, n := range []int{1024, 128, 2, 1} {
		var data strings.Builder
		for i := 0; i < n; i++ {
			fmt.Fprintf(&data, "z%04d.example. {\n whoami\n}\n", i)
		}
		dns.SpeedTrialsEntries.Store(0)
		dns.SpeedTrialsUpdates.Store(0)
		server, err := New("<fixture>", strings.NewReader(data.String()))
		if err != nil {
			t.Fatal(err)
		}
		if len(server.global.Registered) != n {
			t.Fatalf("registered %d, want %d", len(server.global.Registered), n)
		}
		label := fmt.Sprintf("%d zones", n)
		if n == 1 {
			label = "One zone"
		}
		fmt.Printf("OBS|%s|prior entries in clone inputs|%d\n", label, dns.SpeedTrialsEntries.Load())
		fmt.Printf("OBS|%s (updates)|table updates|%d\n", label, dns.SpeedTrialsUpdates.Load())
	}
	_, err := New("<fixture>", strings.NewReader(strings.Repeat("same.example. {\n whoami\n}\n", 2)))
	if err == nil || !strings.Contains(err.Error(), "already registered") {
		t.Fatalf("duplicate zone: %v", err)
	}
	server, err := New("<fixture>", strings.NewReader("same.example./IN {\n whoami\n}\nsame.example./CH {\n whoami\n}\n"))
	if err != nil || len(server.global.Registered) != 2 {
		t.Fatalf("separate classes: %v", err)
	}
}
