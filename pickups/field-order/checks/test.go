package http2

import (
	"bytes"
	"fmt"
	"testing"
	"unsafe"
)

type trialContext struct {
	writeContext
	fr *Framer
}
func (c trialContext) Framer() *Framer {return c.fr}
func TestTrial(t *testing.T) {
	var buf bytes.Buffer
	c:=trialContext{fr:NewFramer(&buf,nil)}
	w:=writeData{streamID:7, p:[]byte("abc"), endStream:true}
	if w.staysWithinBuffer(11) || !w.staysWithinBuffer(12) || !writeEndsStream(&w) {t.Fatal("queue")}
	if e:=w.writeFrame(c);e!=nil {t.Fatal(e)}
	if !bytes.Equal(buf.Bytes(),[]byte{0,0,3,0,1,0,0,0,7,'a','b','c'}) {t.Fatal("wire bytes")}
	fmt.Printf("OBS|DATA request|bytes per struct|%d\n",unsafe.Sizeof(w))
	fmt.Printf("OBS|Internal gaps|padding bytes|%d\n",unsafe.Sizeof(w)-unsafe.Sizeof(w.p)-unsafe.Sizeof(w.streamID)-unsafe.Sizeof(w.endStream))
	fmt.Printf("OBS|Payload|backing bytes|%d\n",cap(w.p))
	fmt.Printf("OBS|DATA frame|wire bytes|%d\n",buf.Len())
}
