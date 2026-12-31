package inline

import (
	"cmd/compile/internal/pgoir"
	"cmd/internal/pgo"
	"fmt"
	"os"
	"testing"
)

func TestTrial(t *testing.T) {
	f, err := os.Open(os.Getenv("TRIAL_PROFILE"))
	if err != nil { t.Fatal(err) }
	defer f.Close()
	real, err := pgo.FromPProf(f)
	if err != nil { t.Fatal(err) }
	orig := inlineCDFHotCallSiteThresholdPercent
	defer func(){ inlineCDFHotCallSiteThresholdPercent = orig }()
	check := func(label string, p *pgo.Profile, threshold float64){
		inlineCDFHotCallSiteThresholdPercent = threshold
		limit, edges := hotNodesFromCDF(&pgoir.Profile{Profile:p})
		var total int64
		for i,edge:=range edges {
			if edge!=p.NamedEdgeMap.ByWeight[i] { t.Fatal("changed ranking") }
			total += p.NamedEdgeMap.Weight[edge]
		}
		if len(edges) < len(p.NamedEdgeMap.ByWeight) && pgo.WeightInPercentage(total,p.TotalWeight) <= threshold { t.Fatal("incomplete coverage") }
		split := 0
		if len(edges)>0 && len(edges)<len(p.NamedEdgeMap.ByWeight) {
			last := p.NamedEdgeMap.Weight[edges[len(edges)-1]]
			if pgo.WeightInPercentage(last,p.TotalWeight)!=limit {t.Fatal("wrong cutoff")}
			for _,e:=range p.NamedEdgeMap.ByWeight[len(edges):] {
				if p.NamedEdgeMap.Weight[e] == last {split++} else {break}
			}
		}
		fmt.Printf("OBS|%s|edges tagged hot|%d\n",label,len(edges))
		fmt.Printf("OBS|%s ties|equal-weight edges excluded|%d\n",label,split)
	}
	check("Compiler profile",real,99)
	check("Full coverage",real,100)
	check("Empty",&pgo.Profile{},99)
	p:=new(pgo.Profile)
	p.NamedEdgeMap.Weight=make(map[pgo.NamedCallEdge]int64)
	for i,w:=range []int64{50,10,10,10,10,10} {
		e:=pgo.NamedCallEdge{CallerName:fmt.Sprint(i),CalleeName:"call"}
		p.NamedEdgeMap.ByWeight=append(p.NamedEdgeMap.ByWeight,e)
		p.NamedEdgeMap.Weight[e]=w
		p.TotalWeight+=w
	}
	check("Six edges",p,75)
}
