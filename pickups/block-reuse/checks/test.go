package fastcache

import (
	"fmt"
	"testing"
)

func TestTrial(t *testing.T) {
	home:=map[*byte]int{}
	var live [][]byte
	// getChunk fills a whole new mapping before allocating the next.
	PackFreeChunks()
	for i:=0; i<2*chunksPerAlloc; i++ {
		b:=getChunk()
		home[&b[0]]=i/chunksPerAlloc
		b[0]=byte(i)
		live=append(live,b)
	}
	for i,b:=range live {
		if i>=5 && i!=8 { putChunk(b); live[i]=nil }
	}
	count:=func(label string) {
		slabs:=map[int]bool{}
		seen:=map[*byte]bool{}
		for i,b:=range live {
			if b==nil {continue}
			if b[0]!=byte(i) || seen[&b[0]] { t.Fatal("moved or aliased") }
			id,ok:=home[&b[0]]
			if !ok {t.Fatal("unexpected region")}
			seen[&b[0]]=true
			slabs[id]=true
		}
		if len(seen)+len(freeChunks)!=16 {t.Fatal("capacity")}
		fmt.Printf("OBS|%s|bytes in nonempty regions|%d\n",label,len(slabs)*chunksPerAlloc*chunkSize)
		fmt.Printf("OBS|%s payload|live chunk bytes|%d\n",label,len(seen)*chunkSize)
	}
	count("Scattered survivors")
	PackFreeChunks()
	PackFreeChunks()
	for i:=0;i<3;i++ {
		b:=getChunk()
		b[0]=byte(len(live))
		live=append(live,b)
	}
	count("Both owners live")
	putChunk(live[8]);live[8]=nil
	count("Transient owner gone")
	for len(freeChunks)>0 {
		b:=getChunk()
		b[0]=byte(len(live))
		live=append(live,b)
	}
	count("Refilled")
	for _,b:=range live {putChunk(b)}
}
