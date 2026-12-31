package command

import (
	"fmt"
	"io"
	"path/filepath"
	"testing"
	"unsafe"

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
	enabled:=newCompactCommand().Flags().Lookup("page-size")!=nil
	run:=func(out string,size int)error{
		cmd:=newCompactCommand()
		args:=[]string{"-o",out,path}
		if size>0 && enabled {args=append([]string{fmt.Sprintf("--page-size=%d",size)},args...)}
		cmd.SetArgs(args)
		cmd.SetOut(io.Discard)
		cmd.SetErr(io.Discard)
		return cmd.Execute()
	}
	for _,req:=range []int{16384,0} {
		out:=filepath.Join(dir,fmt.Sprintf("out%d.db", req))
		if err:=run(out,req);err!=nil {t.Fatal(err)}
		r,e:=bolt.Open(out,0400,&bolt.Options{ReadOnly:true})
		if e!=nil {t.Fatal(e)}
		info:=r.Info()
		size:=4096
		if enabled && req>0 {size=req}
		if info.PageSize!=size {t.Fatal("page size")}
		byDB,by4,by16:=map[uintptr]bool{},map[uintptr]bool{},map[uintptr]bool{}
		err=r.View(func(tx *bolt.Tx) error{
			b:=tx.Bucket(name)
			if b.Sequence()!=41 {t.Fatal("sequence")}
			for i:=0;i<384;i++ {
				v:=b.Get(key(i))
				if string(v)!=fmt.Sprintf("%0256d",i) {t.Fatal("value",i)}
				if i%9==0 {
					offset:=uintptr(unsafe.Pointer(&v[0]))-info.Data
					if offset>=uintptr(tx.Size()) {t.Fatal("outside mapping")}
					byDB[offset/uintptr(size)]=true
					by4[offset/4096]=true
					by16[offset/16384]=true
				}
			}
			for err:=range tx.Check(){if err!=nil{return err}}
			return nil
		})
		if err!=nil {t.Fatal(err)}
		r.Close()
		label:="New layout"
		if req==0 {label="Default"}
		fmt.Printf("OBS|%s|database pages with sampled values|%d\n",label,len(byDB))
		fmt.Printf("OBS|%s small pages|modeled 4 KiB pages|%d\n",label,len(by4))
		fmt.Printf("OBS|%s large pages|modeled 16 KiB pages|%d\n",label,len(by16))
		if enabled && run(out,16384)==nil {t.Fatal("existing file")}
	}
	if enabled && run(filepath.Join(dir,"other"),6144)==nil {t.Fatal("invalid size")}
	if run(path,0)==nil {t.Fatal("same source")}
}
