package inline

import (
	"cmd/compile/internal/pgoir"
	"cmd/internal/pgo"
	"fmt"
	"math"
	"os"
	"slices"
	"testing"
)

var divisions int
func trialPercent(w, total int64) float64 {
	divisions++
	return pgo.WeightInPercentage(w,total)
}

func TestTrial(t *testing.T) {
	before:=inlineCDFHotCallSiteThresholdPercent
	defer func(){inlineCDFHotCallSiteThresholdPercent=before}()
	load:=func(name string)*pgo.Profile{
		f,err:=os.Open(os.Getenv(name))
		if err!=nil {t.Fatal(err)}
		defer f.Close()
		p,err:=pgo.FromPProf(f)
		if err!=nil {t.Fatal(err)}
		return p
	}
	check:=func(label string, p *pgo.Profile) {
		u:=&pgoir.Profile{Profile:p}
		for _,percent:=range []float64{99,0,1,50,75,98.99999999999999,99.99999999999999,100}{
			inlineCDFHotCallSiteThresholdPercent=percent
			want,required:=trialOriginal(u)
			divisions=0
			got,selected:=hotNodesFromCDF(u)
			if math.Float64bits(got)!=math.Float64bits(want) || !slices.Equal(selected,required) {
				t.Fatal(label,percent,got,want,len(selected),len(required))
			}
			if percent==99 && label!=""{
				fmt.Printf("OBS|%s|percentage calculations|%d\n",label,divisions)
				fmt.Printf("OBS|%s hot|selected edges|%d\n",label,len(selected))
			}
		}
	}
	check("Compiler profile",load("TRIAL_PROFILE"))
	check("Inline profile",load("TRIAL_INLINE"))
	synth:=func(n int, w int64)*pgo.Profile{
		p:=new(pgo.Profile)
		p.NamedEdgeMap.Weight=make(map[pgo.NamedCallEdge]int64)
		for i:=0;i<n;i++ {
			e:=pgo.NamedCallEdge{CallerName:"a",CalleeName:"b",CallSiteOffset:i}
			p.NamedEdgeMap.ByWeight=append(p.NamedEdgeMap.ByWeight,e)
			p.NamedEdgeMap.Weight[e]=w
			p.TotalWeight+=w
		}
		return p
	}
	check("Tie boundary",synth(100,1))
	check("Empty",synth(0,0))
	for _,n:=range []int{1,63,64,65,67,128} {
		for _,w:=range []int64{0,-1,1,3,(1<<53)/int64(n),math.MaxInt64/int64(n)} {
			check("",synth(n,w))
		}
	}
}
