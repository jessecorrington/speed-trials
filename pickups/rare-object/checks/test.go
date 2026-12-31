package fastjson

import (
	"fmt"
	"reflect"
	"strings"
	"testing"
	"unsafe"
)

func storage(c *cache) int {
	n := int(unsafe.Sizeof(*c)) + cap(c.vs)*int(unsafe.Sizeof(Value{}))
	blocks := reflect.ValueOf(c).Elem().FieldByName("objects")
	if blocks.IsValid() {
		n+=blocks.Cap()*int(blocks.Type().Elem().Size())
		n+=blocks.Len()*int(blocks.Type().Elem().Elem().Size())
	}
	return n
}

func TestTrial(t *testing.T) {
	for _, period := range []int{64,1} {
		text := make([]string,512)
		for i:=range text {
			text[i]="7"
			if i%period==0 { text[i]="{}" }
		}
		input:="["+strings.Join(text,",")+"]"
		var p Parser
		v,err:=p.Parse(input)
		if err!=nil || v.String()!=input {t.Fatal("array",err)}
		n:=storage(&p.c)
		if period==64 { fmt.Printf("OBS|Array backing|value header bytes|%d\n",unsafe.Sizeof(Value{})) }
		fmt.Printf("OBS|Object every %d|cache and header storage bytes|%d\n",period,n)
		for i,x:=range v.GetArray() {
			if (x.GetObject()!=nil)!=(i%period==0) {t.Fatal("presence",i)}
		}
		if _, err:=p.Parse("{\"x\":");err==nil {t.Fatal("error")}
		v,err=p.Parse("{\"a\":null,\"n\":0,\"empty\":{},\"nest\":{\"b\":1}}")
		if err!=nil || v.Get("missing")!=nil || v.Get("a")==nil || v.GetObject("a")!=nil ||
			v.GetObject("empty")==nil || v.GetInt("nest","b")!=1 { t.Fatal("reuse") }
		fmt.Printf("OBS|After burst %d|cache and header storage bytes|%d\n",period,storage(&p.c))
	}
	var a Arena
	root:=a.NewObject()
	for i:=0; i<80; i++ {
		v:=a.NewObject()
		root.Set(fmt.Sprint(i), v)
		v.Set("id",a.NewNumberInt(i))
	}
	if root.GetInt("79","id")!=79 || root.GetInt("1","id")!=1 {t.Fatal("stable object")}
	a.Reset()
	if a.NewObject().String()!="{}" {t.Fatal("stale")}
}
