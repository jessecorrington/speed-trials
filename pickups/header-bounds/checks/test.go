package bigcache

import (
	"bytes"
	"testing"
)

var trialWrap = wrapEntry

func TestTrial(t *testing.T) {
	for _, k := range []string{"", "abc", "é", string(bytes.Repeat([]byte("k"), maxKeyLength))} {
		for _, v := range [][]byte{nil, {1}, []byte("value")} {
			n := len(k)+len(v)+headersSizeInBytes
			for _, size := range []int{0,n-1,n,n+1} {
				b:=bytes.Repeat([]byte{255},size)
				result:=trialWrap(59,81,k,v,&b)
				if len(result)!=n || readTimestampFromEntry(result)!=59 || readHashFromEntry(result)!=81 ||
					readKeyFromEntry(result)!=k || !bytes.Equal(readEntry(result),v) {
					t.Fatal(size,len(k),len(v))
				}
				if size>n && b[n]!=255 { t.Fatal("canary") }
			}
		}
	}
}
