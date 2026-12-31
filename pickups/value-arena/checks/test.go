package fastjson

import (
	"bytes"
	"fmt"
	"strings"
	"testing"
	"unsafe"
)

type trialCopier interface { Copy(*Value) *Value }

func TestTrial(t *testing.T) {
	var a Arena
	copier,ok:=interface{}(&a).(trialCopier)
	for _,size:=range []int{32768,0} {
		var p Parser
		input:="{\"log\":\""+strings.Repeat("x",size)+"\",\"keep\":{\"a\":[null,true,false,-1.25e+4,\"A\\tB\",{\"b\\u0063\":\"hello\"}],\"d\":1,\"d\":2}}"
		raw,err:=p.Parse(input)
		if err!=nil {t.Fatal(err)}
		v:=raw.Get("keep")
		if v==nil {t.Fatal("keep")}
		if size==0 && string(v.GetStringBytes("a","4"))!="A\tB" {t.Fatal("decoded")}
		expected:=v.MarshalTo(nil)
		if ok {v=copier.Copy(v)}
		first:=uintptr(unsafe.Pointer(&p.b[0]))
		held:=0
		var walk func(*Value)
		check:=func(s string) {
			ptr:=uintptr(unsafe.Pointer(unsafe.StringData(s)))
			if len(s)>0 && ptr>=first && ptr<first+uintptr(len(p.b)) {held=cap(p.b)}
		}
		walk=func(v *Value) {
			switch v.t {
			case TypeArray: for _,e:=range v.a {walk(e)}
			case TypeObject: for _,kv:=range v.o.kvs {check(kv.k);walk(kv.v)}
			default: check(v.s)
			}
		}
		walk(v)
		if ok {
			if held!=0 || copier.Copy(nil)!=nil {t.Fatal("owner")}
			if _,err:=p.Parse("["+strings.Repeat("123,",size/4+24)+"1]");err!=nil {t.Fatal(err)}
		}
		if !bytes.Equal(v.MarshalTo(nil),expected) || string(v.GetStringBytes("a","5","bc"))!="hello" {t.Fatal("changed copy")}
		fmt.Printf("OBS|%d discarded bytes|source buffer bytes referenced by survivor|%d\n",size,held)
		fmt.Printf("OBS|%d copied text|arena text bytes written|%d\n",size,len(a.b))
		fmt.Printf("OBS|%d values|new arena value slots|%d\n",size,len(a.c.vs))
		a.Reset()
	}
}
