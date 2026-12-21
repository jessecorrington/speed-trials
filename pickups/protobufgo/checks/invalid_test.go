package proto_test

import (
	"bytes"
	"testing"

	"google.golang.org/protobuf/encoding/protowire"
	pb "google.golang.org/protobuf/internal/testprotos/test"
	"google.golang.org/protobuf/proto"
)

// Counting terminators is only a capacity hint. Both the preallocated and
// fresh paths must still reject malformed packed fields, even on word edges.
func TestRejectMalformedPackedVarints(t *testing.T) {
	all := &pb.TestPackedTypes{
		PackedInt32: make([]int32, 0, 128), PackedUint32: make([]uint32, 0, 128),
		PackedSint32: make([]int32, 0, 128), PackedInt64: make([]int64, 0, 128),
		PackedUint64: make([]uint64, 0, 128), PackedSint64: make([]int64, 0, 128),
		PackedBool: make([]bool, 0, 128),
	}
	opts := proto.UnmarshalOptions{Merge: true}
	fields := all.ProtoReflect().Descriptor().Fields()
	count := 0
	for i := 0; i < fields.Len(); i++ {
		fd := fields.Get(i)
		switch fd.Kind().String() {
		case "bool", "uint32", "int32", "sint32", "uint64", "int64", "sint64":
		default:
			continue
		}
		for pad := 0; pad <= 32; pad++ {
			for _, tail := range [][]byte{
				{0x80}, bytes.Repeat([]byte{0xff}, 11),
				append(bytes.Repeat([]byte{0x80}, 9), 2),
				append(bytes.Repeat([]byte{0x80}, 10), 0),
			} {
				body := append(make([]byte, pad), tail...)
				header := protowire.AppendTag(nil, fd.Number(), protowire.BytesType)
				wire := protowire.AppendBytes(header, body)
				for _, dst := range []*pb.TestPackedTypes{{}, all} {
					if err := opts.Unmarshal(wire, dst); err == nil {
						t.Fatalf("accepted %s padding=%d tail=%x", fd.Name(), pad, tail)
					}
					count++
				}
			}
		}
	}
	if count != 7*33*4*2 {
		t.Fatalf("unexpected input coverage: %d", count)
	}
	t.Logf("rejected %d malformed inputs", count)
}
