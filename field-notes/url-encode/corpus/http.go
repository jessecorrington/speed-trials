package main

import (
	"crypto/sha256"
	_ "embed"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"math/rand"
	"net"
	"net/http"
	"net/url"
	"os"
	"runtime"
	"runtime/pprof"
	"strconv"
	"strings"
	"time"
)

//go:embed airports.json
var payload []byte

type fixture struct {
	fields url.Values
	name   url.Values
	uri    string
	want   string
}

func prepare(seed int64) []fixture {
	var rows []map[string]string
	if err := json.Unmarshal(payload, &rows); err != nil {
		panic(err)
	}
	if len(rows) != 1024 {
		panic("wrong corpus size")
	}
	out := make([]fixture, 0, len(rows))
	for _, row := range rows {
		q := make(url.Values, len(row))
		for k, v := range row {
			q.Set(k, v)
		}
		uri := "/search?" + q.Encode()
		u, err := url.ParseRequestURI(uri)
		if err != nil {
			panic(err)
		}
		out = append(out, fixture{q, url.Values{"q": {row["name"]}}, uri, render(*u)})
	}
	rng := rand.New(rand.NewSource(seed))
	rng.Shuffle(len(out), func(i, j int) { out[i], out[j] = out[j], out[i] })
	return out
}

func render(u url.URL) string {
	q := u.Query()
	q.Set("page", "2")
	u.RawQuery = q.Encode()
	return u.RequestURI()
}

type task func(fixture) string

func network() (task, func()) {
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		panic(err)
	}
	server := &http.Server{
		ReadHeaderTimeout: 5 * time.Second,
		Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method != "GET" || r.URL.Path != "/search" {
				w.WriteHeader(404)
				return
			}
			w.Header().Set("Content-Type", "text/plain")
			io.WriteString(w, render(*r.URL))
		}),
	}
	done := make(chan error, 1)
	go func() { done <- server.Serve(listener) }()
	transport := &http.Transport{Proxy: nil, DisableCompression: true, MaxConnsPerHost: 1, MaxIdleConnsPerHost: 1}
	client := &http.Client{Transport: transport, Timeout: 5 * time.Second, CheckRedirect: func(_ *http.Request, _ []*http.Request) error { return http.ErrUseLastResponse }}
	prefix := "http://" + listener.Addr().String()
	return func(f fixture) string {
		response, err := client.Get(prefix + f.uri)
		if err != nil {
			panic(err)
		}
		body, err := io.ReadAll(response.Body)
		response.Body.Close()
		if err != nil || response.StatusCode != 200 || response.Proto != "HTTP/1.1" || response.Close || string(body) != f.want {
			panic("response changed")
		}
		return string(body)
	}, func() {
		transport.CloseIdleConnections()
		server.Close()
		if err := <-done; err != http.ErrServerClosed {
			panic(err)
		}
	}
}

func operation(shape string) (task, int, func()) {
	noop := func() {}
	switch shape {
	case "http":
		fn, stop := network()
		return fn, 2048, stop
	case "rewrite":
		return func(f fixture) string {
			u, err := url.ParseRequestURI(f.uri)
			if err != nil {
				panic(err)
			}
			return render(*u)
		}, 16384, noop
	case "fields":
		return func(f fixture) string { return f.fields.Encode() }, 32768, noop
	case "single":
		return func(f fixture) string { return f.name.Encode() }, 65536, noop
	case "verify":
		return func(f fixture) string { return f.uri + "\n" + f.want + "\n" + f.name.Encode() }, 0, noop
	}
	panic("bad shape")
}

var result string

func main() {
	runtime.GOMAXPROCS(1)
	shape := os.Args[1]
	seed, err := strconv.ParseInt(os.Args[2], 10, 64)
	if err != nil {
		panic(err)
	}
	profile := strings.HasPrefix(shape, "profile_")
	shape = strings.TrimPrefix(shape, "profile_")
	cases := prepare(seed)
	work, ops, stop := operation(shape)
	defer stop()
	hash := sha256.New()
	var size [8]byte
	for _, f := range cases {
		s := work(f)
		binary.LittleEndian.PutUint64(size[:], uint64(len(s)))
		hash.Write(size[:])
		hash.Write([]byte(s))
	}
	out := map[string]any{"check": fmt.Sprintf("%x", hash.Sum(nil))}
	runtime.GC()
	if profile {
		file, err := os.OpenFile(os.Args[3], os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
		if err != nil {
			panic(err)
		}
		if err = pprof.StartCPUProfile(file); err != nil {
			panic(err)
		}
		begin := time.Now()
		count := 0
		for time.Since(begin) < 4*time.Second {
			for _, f := range cases {
				result = work(f)
			}
			count += len(cases)
		}
		pprof.StopCPUProfile()
		if err = file.Close(); err != nil {
			panic(err)
		}
		out["profile_ops"] = count
	} else if ops > 0 {
		start := time.Now()
		for i := 0; i < ops; i++ {
			result = work(cases[i&1023])
		}
		out["ns"] = time.Since(start).Nanoseconds()
		out["ops"] = ops
	}
	if err := json.NewEncoder(os.Stdout).Encode(out); err != nil {
		panic(err)
	}
}
