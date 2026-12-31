package table

import (
	"bytes"
	"crypto/sha256"
	"fmt"
	"testing"
	"github.com/syndtr/goleveldb/leveldb/opt"
	"github.com/syndtr/goleveldb/leveldb/storage"
)

var trialBytes int

func TestTrial(t *testing.T) {
	for _, tc := range []struct{
		label string
		restart int
		common bool
	}{
		{"Shared path", 16,true},
		{"Restart every key",1,true},
		{"Disjoint",16,false},
	} {
		var file bytes.Buffer
		options := &opt.Options{Compression: opt.NoCompression, BlockSize: 16384, BlockRestartInterval:tc.restart}
		w := NewWriter(&file, options,nil,0)
		var keys [][]byte
		trialBytes = 0
		for i:=0; i<64; i++ {
			k := []byte(fmt.Sprintf("tenant/region/documents/versions/%04d",i))
			if !tc.common { k[0] = byte(i) }
			keys = append(keys, append([]byte(nil),k...))
			if err := w.Append(k,[]byte{byte(i)}); err != nil { t.Fatal(err) }
			for j:=range k { k[j]=0xff }
			if !bytes.Equal(w.dataBlock.prevKey,keys[i]) { t.Fatal("borrowed key") }
		}
		fmt.Printf("OBS|%s|bytes appended to previous key|%d\n",tc.label,trialBytes)
		if err:=w.Close(); err != nil { t.Fatal(err) }
		fmt.Printf("OBS|%s table|file bytes|%d\n",tc.label,file.Len())
		fmt.Printf("MATCH|%x\n",sha256.Sum256(file.Bytes()))
		r,err:=NewReader(bytes.NewReader(file.Bytes()),int64(file.Len()),storage.FileDesc{},nil,nil,options)
		if err !=nil { t.Fatal(err) }
		for i:=63;i>=0;i-- {
			v,err:=r.Get(keys[i],nil)
			if err!=nil || !bytes.Equal(v,[]byte{byte(i)}) { t.Fatal("lookup",i,err) }
		}
		r.Release()
	}
	var block blockWriter
	block.restartInterval=3
	block.scratch=make([]byte,30)
	for _,k:=range []string{"a","aa","aaaaaaaaaaaaa","ab","abc","ad","b"} {
		if err:=block.append([]byte(k),nil);err!=nil || string(block.prevKey)!=k { t.Fatal("changing length") }
	}
}
