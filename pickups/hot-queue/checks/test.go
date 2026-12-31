package geoindex

import (
	"crypto/sha256"
	"fmt"
	"reflect"
	"testing"

	"github.com/tidwall/geoindex/child"
)

var pages = map[uintptr]bool{}
var stride uintptr

func trialDist(i int, d float64, size uintptr) float64 {
	stride = size
	pages[uintptr(i)*size/4096] = true
	return d
}

func dataSize(v reflect.Value) int {
	if v.Kind()==reflect.Slice { return v.Cap()*int(v.Type().Elem().Size()) }
	total:=0
	for i:=0;i<v.NumField();i++ { total+=dataSize(v.Field(i)) }
	return total
}

type flat struct { Interface }
func (flat) Children(_ interface{}, reuse []child.Child) []child.Child {
	for _, id := range []int{6,1,3,5} {
		reuse = append(reuse, child.Child{Data:id,Item:true})
	}
	return reuse
}

func TestTrial(t *testing.T) {
	var q queue
	out := sha256.New()
	seen := make(map[int]bool)
	pages = map[uintptr]bool{}
	put := func(i int) {
		q.push(qnode{float64(i*57%101),child.Child{Data:i,Item:true,Min:[2]float64{float64(i),3}}})
	}
	take := func() float64 {
		n,ok:=q.pop()
		if !ok { t.Fatal("short queue") }
		i:=n.child.Data.(int)
		if seen[i] || n.dist != float64(i*57%101) || n.child.Min[0]!=float64(i) || !n.child.Item { t.Fatal("mismatch") }
		seen[i]=true
		fmt.Fprintf(out,"%d\n",i)
		return n.dist
	}
	for i:=0;i<1024;i++ { put(i) }
	fmt.Printf("OBS|Compare while filling|modeled 4 KiB key pages|%d\n",len(pages))
	fmt.Printf("OBS|Heap entry|bytes moved per heap slot|%d\n",stride)
	fmt.Printf("OBS|All arrays|backing capacity in bytes|%d\n",dataSize(reflect.ValueOf(q)))
	for i:=0;i<400;i++ { take() }
	for i:=1024;i<1425;i++ { put(i) }
	last:=-1.0
	for i:=0;i<1025;i++ {
		d:=take()
		if d < last { t.Fatal("out of order") }
		last=d
	}
	if _,ok:=q.pop();ok {t.Fatal("not empty")}
	fmt.Printf("OBS|All records|distinct payloads returned|%d\n",len(seen))
	fmt.Printf("MATCH|%x\n",out.Sum(nil))
	var got []int
	Wrap(flat{}).Nearby(func(_, _ [2]float64,data interface{},_ bool) float64 {return float64(data.(int))},
		func(_, _ [2]float64,data interface{},_ float64) bool {
			got=append(got,data.(int))
			return len(got)<2
		})
	if !reflect.DeepEqual(got,[]int{1,3}) {t.Fatal("early stop")}
}
