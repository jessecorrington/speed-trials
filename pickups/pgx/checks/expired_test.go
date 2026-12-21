package pgproto3

import (
	"bytes"
	"io"
	"testing"
)

func TestExpiredResultBuffer(t *testing.T) {
	var wire []byte
	for _, m := range []BackendMessage{
		&DataRow{Values: [][]byte{[]byte("a"), make([]byte, 65536)}},
		&CommandComplete{CommandTag: []byte("SELECT 1")},
		&ReadyForQuery{TxStatus: 'I'},
		&DataRow{Values: [][]byte{[]byte("b")}},
		&CommandComplete{CommandTag: []byte("SELECT 1")},
		&ReadyForQuery{TxStatus: 'I'},
	} {
		var err error
		wire, err = m.Encode(wire)
		if err != nil {
			t.Fatal(err)
		}
	}
	f := NewFrontend(bytes.NewReader(wire), io.Discard)
	for range 6 {
		if _, err := f.Receive(); err != nil {
			t.Fatal(err)
		}
	}
	for _, v := range f.dataRow.Values[:cap(f.dataRow.Values)] {
		if len(v) == 65536 {
			t.Fatal("expired column retained")
		}
	}
}
