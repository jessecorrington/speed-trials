namespace Memory {
  // The exported chart has a fixed canvas. Stack rows on phones to keep units and signs legible.
  export function figure(s:Footprint.Study){
    const compact=Footprint.statistics(s).map(r=>{
      const lo=Math.min(0,r.base.min,r.change.min),hi=Math.max(0,r.base.max,r.change.max)
      const x=(v:number)=>100*(v-lo)/(hi-lo||1)
      return `<div class="mem-mobile-metric"><b>${e(r.label)}</b>
        <p>${r.n} per side · ${r.design}</p>
        ${[r.base,r.change].map((v,i)=>`<div class="mem-mini-bar"><span>${i?"Candidate":"Baseline"}</span><b>${number(v.median)} ${r.unit}</b>
          <div><i style="left:${x(Math.min(0,v.median))}%;width:${Math.abs(x(v.median)-x(0))}%"></i>
          <u style="left:${x(0)}%"></u></div></div>`).join("")}
        <p>${r.paired?"Paired Δ · "+number(r.paired.median)+" "+r.unit:"Variation "+(r.n>1?"shown in the table":"unknown")}</p>
      </div>`
    }).join("")
    return `<div class="mem-figure">${Footprint.graphic(s)}
      <div class="mem-mobile-figure"><div class="eyebrow">${e(Footprint.origin(s))}</div>${compact}<p>Medians · Each metric has its own scale.</p></div></div>`
  }
  export function observations(s:Footprint.Study){
    return `<div class="mem-table-wrap" tabindex="0" role="region" aria-label="Observations"><table class="mem-table"><thead><tr>
      <th>Metric</th><th>Per side</th><th>Baseline</th><th>Candidate</th></tr></thead>
      <tbody>${Footprint.statistics(s).map(r=>`<tr><th scope="row">${e(r.label)}</th><td>${r.n} · ${r.design}</td><td>${Footprint.span(r.base)}</td><td>${Footprint.span(r.change)}</td></tr>
        ${r.paired?`<tr><td colspan="4">Paired change · ${Footprint.difference(r)}</td></tr>`:""}`).join("")}</tbody></table></div>`
  }
  function controlPairs(c:Context,id:Brief["id"]):Pair[]{
    const midpoint=(rows:Pair[],index:1|2)=>Footprint.median(rows.map(row=>row[index]))
    return id==="pgx"?[["Idle",c.controls.idle],["Narrow overwrite",c.controls.narrow],["Full overwrite",c.controls.full]].map(([name,rows])=>
      [name as string,midpoint(rows as Pair[],1),midpoint(rows as Pair[],2)]):c.controls.trace
  }
  function controlViz(p:Pair,pg:boolean){
    const [,a,b]=p,top=Math.max(1,a,b)
    return `<div class="mem-control-rows">${[a,b].map((n,i)=>`<div><span>${i?"Candidate":"Baseline"}</span><b>${number(n)}${pg?"":" B"}</b><div><i style="width:${100*n/top}%"></i></div></div>`).join("")}</div>
      <p>${pg?(a===b?"With a full overwrite, neither side retained a net large object.":"The count falls in this case. These are distinct large objects, measured in a separate series."):
        a===b?"The recorded live request totals agree. Check the command shape and fallback before generalizing.":"The requested live heap changed by "+number(b-a)+" B. Stack use is a separate observation."}</p>`
  }
  function controlPanel(c:Context,id:Brief["id"]){
    const pg=id==="pgx",pairs=controlPairs(c,id),def=pg?0:pairs.findIndex(p=>p[0]==="set16")
    return `<div class="mem-subtest" data-controls="${id}">
      <div class="mem-line"><h3>${pg?"What if you overwrite every slot?":"What if the command changes?"}</h3>
        <label class="needs-js">${pg?"Overwrite":"Call"} <select aria-label="${pg?"Overwrite":"Call"} control">${pairs.map(([name],i)=>`<option value="${i}"${i===def?" selected":""}>${e(name)}</option>`).join("")}</select></label></div>
      <p>${pg?"Median net live objects of at least 32,769 B. Ten trials per side in a separate automatic-GC study.":"Peak requested live bytes per formatter call. One recorded observation on each build. Compare set16, nine and argv_set."}</p>
      <div role="status">${controlViz(pairs[def],pg)}</div>
      <details><summary>All control values</summary>
        <table class="mem-table"><thead><tr><th>Case</th><th>Baseline</th><th>Candidate</th></tr></thead><tbody>${pairs.map(([label,a,b])=>`<tr><th>${e(label)}</th><td>${number(a)}</td><td>${number(b)}</td></tr>`).join("")}</tbody></table>
      </details>${data("controls-"+id,pairs)}
    </div>`
  }
  export function studyAgent(c:Context,id:Brief["id"]){
    const b=c.briefs[id]
    const evidence=b.repo+" at "+b.base+" · "+b.title+"\n"+b.focus+"\n\n"+Footprint.markdown(c.studies[id]).trim()
    return AgentStart.panel(b,evidence,c.origin,`<a href="../downloads/${e(b.file)}" download>Download the ZIP</a>`)
  }
  export function memoryResult(c:Context,id:Brief["id"]){
    const metric=Footprint.statistics(c.studies[id])[0]
    if(id==="pgx"){
      // Paired heap deltas can cross zero. Present their difference in bytes, never a ratio.
      if(!metric.paired||metric.paired.median>=0)throw new Error("Review the pgx retained heap result")
      const saved=-metric.paired.median/(1024*1024)
      return `<span class="patch-result count"><span class="result-tag">${number(saved)} MiB less heap</span> <span class="result-unit">at idle across eight connections</span></span>`
    }
    const reduction=100*(1-metric.change.median/metric.base.median)
    return `<span class="patch-result count"><span class="result-pair">${number(metric.base.median)} <i>→</i> <strong>${number(metric.change.median)}</strong></span> <span class="result-unit">B requested at peak</span> <span class="result-tag">−${reduction.toFixed(1)}%</span></span>`
  }
  function study(c:Context,id:Brief["id"]){
    const b=c.briefs[id],s=c.studies[id],pg=id==="pgx",ll=pg?"slots":"stacks"
    return `<article class="mem-study" id="${id}">
      <div class="mem-line"><div class="eyebrow"><i></i> ${e(b.repo)} &nbsp; / &nbsp; ${e(b.date)}</div><span class="tag">${e(b.route_label)}</span></div>
      <h2>${e(b.title)}</h2>${memoryResult(c,id)}<p class="lede">${pg?"A short result can leave old references in a reused row. The patch clears expired slots at a protocol boundary after the reader has grown.":"A common formatter path moves temporary argument metadata into a bounded stack array. Longer or more complex commands can fall back."}</p>
      ${studyAgent(c,id)}
      ${figure(s)}
      <div class="mem-review"><h3>${pg?"A delta can be negative":"Two different memory budgets"}</h3>
      <p>${pg?"The heap comparison used eight pooled connections, each returning a large field followed by a narrow query. The candidate ended 128 B below the warm reference. A 1,024 B control produced the same median change of −128 B on both versions.":"The instrumentation counted requests still live at the same instant. It excludes allocator bookkeeping and transient storage internal to realloc. The compiler’s stack report describes one frame. Subtracting these two observations would give a misleading total."}</p>
      <p>${e(s.competing)}</p></div>
      ${controlPanel(c,id)}
      <details class="mem-fold"><summary>Inspect samples, machine and method</summary>
        <p>Medians [minimum, maximum]. ${e(Footprint.interpretation(s))}</p>
        ${observations(s)}
        <dl>${(["builds","host","scope","instrument","phase","workload","order","correctness","limits"] as const).map(k=>`<dt>${e(Footprint.fields[k])}</dt><dd>${e(s[k])}</dd>`).join("")}</dl>
        <pre>${e(Footprint.toCsv(s))}</pre>
        <a href="../downloads/memory_${id}.json" download>Download these observations ↓</a>
      </details>
      <div class="mem-handoff"><span class="eyebrow">Continue locally</span><h3>${e(b.route_label)}</h3>
        <p>${e(b.next)}</p>
        <div class="buttons">${btn("../index.html#pickup/"+id,"Review the diff →",true)}
          ${btn("runs.html?study="+id,"Inspect or export chart")}</div>
        ${hash(b.sha256)}
        <a href="patches/${id}.md" download>Save contribution brief ↓</a>
        <div class="mem-tail">${goLesson(c,ll)}<a href="../patches/${id}.html">Original evidence ↗</a></div>
      </div>
    </article>`
  }
  export function patches(c:Context){
    return Page("Memory patch studies","Trace the evidence and counterexamples for pgx and hiredis.",
      `<div class="mem-reader">${title("Archived evidence","Memory patch studies","Inspect the competing cost before picking up a patch. Both studies come from one Mac with unverified background load. Neither establishes a production saving.")}
        <p>For a patch to try, <a href="../index.html#pickups?track=memory">browse ${c.kits.length} memory kits →</a> Each memory lesson has a working example. The two studies below include earlier measurements.</p>
        <div class="mem-jump patch-jump"><a href="#pgx">01 &nbsp; pgx · Retained heap ↓${memoryResult(c,"pgx")}</a>
          <a href="#hiredis">02 &nbsp; hiredis · Heap and stack ↓${memoryResult(c,"hiredis")}</a></div>
        ${study(c,"pgx")}${study(c,"hiredis")}
        <div class="mem-offer"><div><h3>Have a different workload?</h3><p>Start from the source, choose your observation point and keep the controls with the result.</p></div>${btn("toolkit.html","Design a test →",true)}</div>
      </div>`)
  }
  export function bindPatches(){
    const speed=get<HTMLAnchorElement>(".track-switch a")
    function counterpart(){
      const study=all(".mem-study").find(item=>"#"+item.id===location.hash)
      speed.href="../index.html#"+(study?"pickup/"+study.id:"pickups")
    }
    window.addEventListener("hashchange",counterpart)
    counterpart()
    for(const panel of all("[data-controls]")){
      const id=panel.dataset.controls!,input=get<HTMLSelectElement>("select",panel),pairs=embedded<Pair[]>("controls-"+id)
      const update=()=>{get("[role=status]",panel).innerHTML=controlViz(pairs[Number(input.value)],id==="pgx")}
      input.onchange=update;update()
    }
  }
}
