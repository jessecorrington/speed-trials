package command

import (
	"fmt"
	"io"
	"path/filepath"
	"testing"
	"os"
	"bytes"

	bolt "go.etcd.io/bbolt"
	"go.etcd.io/bbolt/internal/common"
)

func TestTrial(t *testing.T) {
	old:=common.DefaultPageSize
	common.DefaultPageSize=4096
	defer func(){common.DefaultPageSize=old}()
	dir:=t.TempDir()
	path:=filepath.Join(dir,"in.db")
	db,err:=bolt.Open(path,0600,nil)
	if err!=nil {t.Fatal(err)}
	key:=func(i int)[]byte{return []byte(fmt.Sprintf("k%04d",i))}
	name:=[]byte("records")
	if err:=db.Update(func(tx *bolt.Tx) error {
		b,e:=tx.CreateBucket(name)
		if e!=nil {return e}
		for i:=0;i<384;i++ {
			if e=b.Put(key(i),[]byte(fmt.Sprintf("%0256d",i)));e!=nil {return e}
		}
		return b.SetSequence(41)
	});err!=nil {t.Fatal(err)}
	if err:=db.Close();err!=nil {t.Fatal(err)}
	original,e:=os.ReadFile(path)
	if e!=nil {t.Fatal(e)}
	out:=filepath.Join(dir,"out.db")
	cmd:=newCompactCommand()
	cmd.SetArgs([]string{"-o",out,path})
	cmd.SetOut(io.Discard)
	cmd.SetErr(io.Discard)
	bolt.TrialReadHints,bolt.TrialWriteHints=0,0
	if err:=cmd.Execute();err!=nil {t.Fatal(err)}
	fmt.Printf("OBS|Compact source|MADV_RANDOM requests|%d\n",bolt.TrialReadHints)
	fmt.Printf("OBS|Compact destination|MADV_RANDOM requests|%d\n",bolt.TrialWriteHints)
	after,e:=os.ReadFile(path)
	if e!=nil || !bytes.Equal(original,after) {t.Fatal("source changed")}
	bolt.TrialReadHints=0
	r,e:=bolt.Open(out,0400,&bolt.Options{ReadOnly:true})
	if e!=nil {t.Fatal(e)}
	defer r.Close()
	if err:=r.View(func(tx *bolt.Tx) error{
		b:=tx.Bucket(name)
		if b.Sequence()!=41 {t.Fatal("sequence")}
		for i:=0;i<384;i++ {
			if string(b.Get(key(i)))!=fmt.Sprintf("%0256d",i) {t.Fatal("value",i)}
		}
		for err:=range tx.Check(){if err!=nil{return err}}
		return nil
	});err!=nil {t.Fatal(err)}
	if bolt.TrialReadHints!=1 {t.Fatal("normal open")}
	fmt.Printf("OBS|Normal read-only open|MADV_RANDOM requests|%d\n",bolt.TrialReadHints)
}
