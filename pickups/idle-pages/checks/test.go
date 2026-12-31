package fastcache

import (
	"fmt"
	"testing"
)

func TestTrial(t *testing.T) {
	var blocks [][]byte
	for i := 0; i < 2*chunksPerAlloc; i++ {
		b := getChunk()
		b[0] = byte(i+1)
		b[chunkSize-1] = 77
		blocks = append(blocks, b)
	}
	for i := 1; i < len(blocks); i++ {
		if i != chunksPerAlloc { putChunk(blocks[i]); blocks[i] = nil }
	}
	if ReleaseIdle() != 0 { t.Fatal("partial region released") }
	fmt.Printf("OBS|One survivor per region|free bytes still mapped|%d\n", len(freeChunks)*chunkSize)
	putChunk(blocks[0])
	blocks[0] = nil
	released := ReleaseIdle()
	if released != 0 && released != chunksPerAlloc*chunkSize { t.Fatal("release size") }
	fmt.Printf("OBS|One idle region|free bytes still mapped|%d\n", len(freeChunks)*chunkSize)
	fmt.Printf("OBS|Returned to OS|unmapped bytes|%d\n", released)
	if ReleaseIdle() != 0 { t.Fatal("not idempotent") }
	held := blocks[chunksPerAlloc]
	if held[0] != byte(chunksPerAlloc+1) || held[chunkSize-1] != 77 { t.Fatal("live data") }
	var next [][]byte
	for i:=0; i<2*chunksPerAlloc; i++ {
		b := getChunk()
		b[0] = byte(i)
		next = append(next, b)
	}
	for i, b := range next {
		if b[0] != byte(i) { t.Fatal("alias") }
		putChunk(b)
	}
	if held[0] != byte(chunksPerAlloc+1) { t.Fatal("survivor") }
	putChunk(held)
	ReleaseIdle()
	fmt.Printf("OBS|After refill and return|free bytes still mapped|%d\n", len(freeChunks)*chunkSize)
	c := New(1)
	c.Set([]byte("hi"), []byte("ok"))
	ReleaseIdle()
	if string(c.Get(nil, []byte("hi"))) != "ok" { t.Fatal("cache value") }
	c.Reset()
	ReleaseIdle()
}
