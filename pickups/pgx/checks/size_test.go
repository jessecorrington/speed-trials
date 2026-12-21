package pgproto3

import (
	"testing"
	"unsafe"
)

var readerForSize *chunkReader

func TestReaderFootprint(t *testing.T) {
	t.Logf("chunkReader=%d Frontend=%d Backend=%d", unsafe.Sizeof(chunkReader{}), unsafe.Sizeof(Frontend{}), unsafe.Sizeof(Backend{}))
}

// Make the reader escape, as it does in NewFrontend. Exclude network buffers.
func BenchmarkReaderObject(b *testing.B) {
	b.ReportAllocs()
	for b.Loop() {
		readerForSize = new(chunkReader)
	}
}
