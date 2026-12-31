package command

import (
	"bufio"
	"bytes"
	"crypto/sha256"
	"errors"
	"fmt"
	"io"
	"os"
	"testing"
)

type trialWriter struct {
	data bytes.Buffer
	calls int
	fail error
}

func (w *trialWriter) Write(p []byte) (int,error) {
	w.calls++
	if w.fail != nil { return 0,w.fail }
	return w.data.Write(p)
}

func TestTrial(t *testing.T) {
	input:=make([]byte,4096)
	for i:=range input {input[i]=byte(i)}
	for _, label:=range []string{"Mixed lines","Repeated lines","Already buffered"} {
		page:=input
		if label=="Repeated lines" {page=make([]byte,len(input))}
		w:=new(trialWriter)
		var sink io.Writer=w
		if label=="Already buffered" {sink=bufio.NewWriterSize(w,32768)}
		err:=dumpPage(sink,bytes.NewReader(page),0,uint64(len(page)))
		if err!=nil {t.Fatal(err)}
		if bw,ok:=sink.(*bufio.Writer);ok {
			if w.calls!=0 {t.Fatal("premature flush")}
			if err:=bw.Flush();err!=nil {t.Fatal(err)}
		}
		data:=w.data.Bytes()
		if len(data)==0 || !bytes.HasSuffix(data,[]byte("\n\n")) ||
			bytes.Contains(data,[]byte("0000010 *"))!=(label=="Repeated lines") {t.Fatal("format")}
		fmt.Printf("MATCH|%x\n",sha256.Sum256(data))
		fmt.Printf("OBS|%s|underlying Write calls|%d\n",label,w.calls)
		fmt.Printf("OBS|%s output|bytes emitted|%d\n",label,len(data))
	}
	if err:=dumpPage(io.Discard,bytes.NewReader(nil),1,4096); !errors.Is(err,io.EOF) {t.Fatal(err)}
	sentinel:=errors.New("write failed")
	code,err:=os.ReadFile("command_dump.go")
	if err!=nil {t.Fatal(err)}
	for _,n:=range []int{16,len(input)} {
		err=dumpPage(&trialWriter{fail:sentinel},bytes.NewReader(input),0,uint64(n))
		if bytes.Contains(code,[]byte("out.Flush()")) && !errors.Is(err,sentinel) {t.Fatal("lost write error")}
	}
}
