package main

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"math/rand"
	"net/url"
	"os"
	"runtime"
	"strconv"
	"strings"
	"time"
)

var sink string

type sample struct {
	q    url.Values
	raw  string
	page string
}

func fixtures(shape string, rng *rand.Rand) ([]sample, int) {
	inputs := make([]sample, 64)
	ops := 0
	for i := range inputs {
		one := sample{q: make(url.Values), page: strconv.Itoa(rng.Intn(90) + 10)}
		switch shape {
		case "plain", "rewrite":
			for _, k := range []string{"region", "type", "sort", "topic", "status", "page", "per_page", "min", "max", "view", "format", "lang"} {
				one.q.Set(k, "item-"+strconv.Itoa(100+rng.Intn(900)))
			}
			ops = 24576
			if shape == "rewrite" {
				one.raw = "https://example.org/search?" + one.q.Encode()
				ops = 8192
			}
		case "tiny":
			one.q.Set("k", strconv.Itoa(rng.Intn(10)))
			ops = 327680
		case "escaped":
			for k := 0; k < 8; k++ {
				one.q.Set("item"+strconv.Itoa(k), "São Paulo & co /+? "+strconv.Itoa(rng.Intn(100)))
			}
			ops = 12288
		case "many":
			for j := 0; j < 32; j++ {
				one.q.Add("tag", "tag_"+strconv.Itoa(rng.Intn(1000)))
			}
			ops = 16384
		case "omitted":
			for j := 0; j < 12; j++ {
				one.q["k"+strconv.Itoa(j)] = nil
			}
			ops = 32768
		default:
			panic("unknown workload")
		}
		inputs[i] = one
	}
	return inputs, ops
}

func work(in sample) string {
	if in.raw == "" {
		return in.q.Encode()
	}
	parsed, err := url.Parse(in.raw)
	if err != nil {
		panic(err)
	}
	q := parsed.Query()
	q.Set("page", in.page)
	parsed.RawQuery = q.Encode()
	return parsed.String()
}

// A length-delimited digest compares results across separate executables.
// It is outside the measured region. Include bytes that are invalid UTF-8.
func fingerprint(cases []sample) string {
	h := sha256.New()
	var size [8]byte
	for _, one := range cases {
		s := work(one)
		binary.LittleEndian.PutUint64(size[:], uint64(len(s)))
		h.Write(size[:])
		h.Write([]byte(s))
	}
	return fmt.Sprintf("%x", h.Sum(nil))
}

func verify(rng *rand.Rand) string {
	cases := []sample{{q: nil}, {q: url.Values{}}, {q: url.Values{"": {""}, "a": nil, "b": {}, "c": {"", "c", "a"}}},
		{q: url.Values{"\x00\xff?": {"+", "a b", " ", "%00"}}},
		{q: url.Values{"huge": {strings.Repeat("x", 1<<20)}}}}
	for i := 0; i < 4096; i++ {
		q := url.Values{}
		for k := rng.Intn(12); k > 0; k-- {
			key := make([]byte, rng.Intn(15))
			rng.Read(key)
			var values []string
			for j := rng.Intn(5); j > 0; j-- {
				value := make([]byte, rng.Intn(35))
				rng.Read(value)
				values = append(values, string(value))
			}
			q[string(key)] = values
		}
		cases = append(cases, sample{q: q})
	}
	return fingerprint(cases)
}

func main() {
	runtime.GOMAXPROCS(1)
	if len(os.Args) != 3 {
		panic("expected workload and seed")
	}
	shape := os.Args[1]
	seed, err := strconv.ParseInt(os.Args[2], 10, 64)
	if err != nil {
		panic(err)
	}
	rng := rand.New(rand.NewSource(seed))
	enc := json.NewEncoder(os.Stdout)
	if shape == "verify" {
		if err := enc.Encode(map[string]any{"check": verify(rng)}); err != nil {
			panic(err)
		}
		return
	}
	measureMemory := strings.HasPrefix(shape, "memory_")
	inputs, n := fixtures(strings.TrimPrefix(shape, "memory_"), rng)
	check := fingerprint(inputs)
	runtime.GC()
	var before, after runtime.MemStats
	if measureMemory {
		runtime.ReadMemStats(&before)
	}
	start := time.Now()
	for i := 0; i < n; i++ {
		sink = work(inputs[i&63])
	}
	elapsed := time.Since(start)
	if measureMemory {
		runtime.ReadMemStats(&after)
	}
	ret := map[string]any{"ops": n, "check": check}
	if measureMemory {
		ret["allocated"] = after.TotalAlloc - before.TotalAlloc
		ret["mallocs"] = after.Mallocs - before.Mallocs
	} else {
		ret["ns"] = elapsed.Nanoseconds()
	}
	if err := enc.Encode(ret); err != nil {
		panic(err)
	}
}
