package imports

import (
	"bufio"
	"bytes"
	"fmt"
	"strings"
	"testing"
	"unsafe"
)

func TestTrial(t *testing.T) {
	const input = "\xef\xbb\xbfpackage p\nimport (\"fmt\"\n\"bytes\")\nfunc f() {}"
	var names []string
	got,err:=ReadImports(strings.NewReader(input),true,&names)
	if err!=nil || len(names)!=2 || !bytes.Equal(got,[]byte("package p\nimport (\"fmt\"\n\"bytes\")\n")) {
		t.Fatal(err,names,string(got))
	}
	r:=newImportReader(bufio.NewReader(strings.NewReader(input)))
	sum:=unsafe.Sizeof(r.b)+unsafe.Sizeof(r.buf)+unsafe.Sizeof(r.peek)+unsafe.Sizeof(r.err)+unsafe.Sizeof(r.eof)+unsafe.Sizeof(r.nerr)
	fmt.Printf("OBS|Reader|bytes per struct|%d\n",unsafe.Sizeof(*r))
	fmt.Printf("OBS|Padding|unused layout bytes|%d\n",unsafe.Sizeof(*r)-sum)
	fmt.Printf("OBS|Fields|declared field bytes|%d\n",sum)
	fmt.Printf("OBS|Parsed source|prefix bytes|%d\n",len(got))
	if unsafe.Offsetof(r.nerr)%unsafe.Alignof(r.nerr)!=0 || unsafe.Offsetof(r.err)%unsafe.Alignof(r.err)!=0 {t.Fatal("alignment")}
}
