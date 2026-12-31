package bbolt

import (
	"fmt"
	"path/filepath"
	"reflect"
	"testing"

	"go.etcd.io/bbolt/internal/common"
)

func TestTrial(t *testing.T) {
	for _, step := range []common.Pgid{1,64} {
		free := make(map[common.Pgid]bool)
		for i:=common.Pgid(0); i<1024; i++ {
			id := step*i
			if free[id] {t.Fatal("neighbor already set")}
			free[id] = true
			if !free[id] {t.Fatal("missing")}
		}
		typ:=reflect.TypeOf(free)
		fmt.Printf("OBS|Stride %d|map entries|%d\n",step,len(free))
		fmt.Printf("OBS|Stride %d fields|key and value bytes|%d\n",step,len(free)*int(typ.Key().Size()+typ.Elem().Size()))
		for id:=common.Pgid(0);id<1026;id++ {
			if free[id]!=(id%step==0 && id/step<1024) {t.Fatal("lookup",id)}
		}
		id := ^common.Pgid(0)
		free[id] = true
		if !free[id] {t.Fatal("last id")}
		page := new(common.Page)
		page.SetId(63)
		page.SetFlags(common.LeafPageFlag)
		page.SetOverflow(1)
		seen := make(map[common.Pgid]*common.Page)
		ch := make(chan error,10)
		verifyPageReachable(page,1024,nil,seen,free,ch)
		want:=2
		if step==64 {want=1}
		if len(ch)!=want {t.Fatal("reachable freed",len(ch))}
		verifyPageReachable(page,1024,nil,seen,free,ch)
		if len(ch)!=2*want+2 {t.Fatal("duplicate")}
	}
	db,err:=Open(filepath.Join(t.TempDir(),"sample.db"),0600,nil)
	if err!=nil {t.Fatal(err)}
	defer db.Close()
	err=db.Update(func(tx *Tx) error{
		b,e:=tx.CreateBucket([]byte("docs"))
		if e!=nil {return e}
		return b.Put([]byte("row"),make([]byte,32768))
	})
	if err!=nil {t.Fatal(err)}
	if err:=db.View(func(tx *Tx) error{
		for e:=range tx.Check() {if e!=nil {return e}}
		return nil
	});err!=nil {t.Fatal(err)}
}
