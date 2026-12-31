package rle

import (
	"bytes"
	"crypto/sha256"
	"encoding/binary"
	"fmt"
	"testing"
)

// Read the little-endian length and the hybrid run stream independently.
// Only consume the byte-aligned 1-bit groups this fixture passes to the encoder.
func trialUnpack(t *testing.T, raw []byte, n int) []byte {
	t.Helper()
	if len(raw) < 4 || int(binary.LittleEndian.Uint32(raw)) != len(raw)-4 {
		t.Fatal("incorrect length prefix")
	}
	p := raw[4:]
	out := make([]byte, 0, n)
	for len(p) > 0 {
		tag, used := binary.Uvarint(p)
		if used <= 0 || tag < 2 {
			t.Fatal("invalid tag")
		}
		p = p[used:]
		count := int(tag >> 1)
		if tag&1 != 0 {
			if count > len(p) || count > n-len(out) {
				t.Fatal("truncated literal")
			}
			out = append(out, p[:count]...)
			p = p[count:]
		} else {
			if count%8 != 0 || count/8 > n-len(out) || len(p) == 0 || p[0] > 1 {
				t.Fatal("bad run")
			}
			for i := 0; i < count/8; i++ {
				out = append(out, 255*p[0])
			}
			p = p[1:]
		}
	}
	return out
}

func TestTrial(t *testing.T) {
	enc := &Encoding{BitWidth: 1}
	sum := sha256.New()
	check := func(input []byte) int {
		src := bytes.Clone(input)
		data, err := enc.EncodeBoolean(make([]byte, 0, 32), src)
		if err != nil || !bytes.Equal(input, src) {
			t.Fatal("encode", err)
		}
		decoded, err := enc.DecodeBoolean(nil, data)
		if err != nil || !bytes.Equal(input, decoded) || !bytes.Equal(input, trialUnpack(t, data, len(input))) {
			t.Fatalf("round trip of %d bytes failed: %v", len(input), err)
		}
		sum.Write(decoded)
		return len(data)
	}
	// Exhaust all strings of length 1..5 over a four-byte alphabet.
	for n := 1; n <= 5; n++ {
		for mask := 0; mask < 1<<(2*n); mask++ {
			input := make([]byte, n)
			for i := range input {
				input[i] = []byte{0, 255, 85, 170}[(mask>>(2*i))&3]
			}
			check(input)
		}
	}
	for _, n := range []int{1, 2, 7, 8, 63, 64, 1023, 1024} {
		for _, b := range []byte{0, 0xff, 0x17} {
			check(append(append([]byte{0x83}, bytes.Repeat([]byte{b}, n)...), 3))
		}
	}
	for _, tc := range []struct {
		name string
		data []byte
	}{
		{"Ones after literal", append([]byte{17}, bytes.Repeat([]byte{255}, 512)...)},
		{"Same mixed byte", bytes.Repeat([]byte{85}, 512)},
		{"Zeros after literal", append([]byte{17}, bytes.Repeat([]byte{0}, 512)...)},
		{"Alternating", bytes.Repeat([]byte{0, 255}, 256)},
		{"Short ones", []byte{17, 255, 255, 33}},
	} {
		fmt.Printf("OBS|%s|encoded bytes|%d\n", tc.name, check(tc.data))
	}
	fmt.Printf("MATCH|%x\n", sum.Sum(nil))
}
