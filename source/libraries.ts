type Impact={total:number,reach:number,breadth:number,repetition:number,data_only:number}
type IndexedLibrary={
  id:string,name:string,area:string,languages:string[],platforms:string[],upstream:string,checked:string,notes:string[],
  evidence:{technique:string,detail:string,url:string},
  test:{technique:string,goal:string,contract:string,primary:string,guard:string,tier:number,why:string},
  proxy:{kind:"runtime"|"build"|"unmapped",name:string|null,limit:string},
  go:null|{path:string,modules:number,date:string,url:string},
  observed:null|{kind:string,package:string,source:string|null,version:string|null,reports:number|null,
    consumers:number|null,examples:string[],aliases:string[]},score:Impact|null
}
type LibraryIndex={
  model:{version:string,reach:number,breadth:number,cap:number,step:number,units:string[],meaning:string,formula:string,coverage:string,weights:string},
  libraries:IndexedLibrary[], sources:Record<string,string>,
  snapshot:{date:string,release_date:string,retrieved:string,submissions:number,debian:string,scope:string,survey_version:string,binary_records:number}
}
type DeviceResult={session:string,seed:number,width:number,batch:number,cpu:number,device:number,
  wall:number,copy:number,saving:number,wins:number,noise:number}
const queueKey="speed-trials.library-queue.v1"
const savedLibraries=new Set<string>()
try{
  const ids=JSON.parse(localStorage.getItem(queueKey)||"[]")
  if(Array.isArray(ids))for(const item of DATA.directory.libraries)if(ids.includes(item.id))savedLibraries.add(item.id)
}catch{}
const libraryById=(id:string)=>DATA.directory.libraries.find(l=>l.id===id)
const az=(a:string,b:string)=>a.localeCompare(b,"en")
function referenceLink(url:string,name:string){
  return `<a class="outside" href="${e(url)}" target="_blank" rel="noopener noreferrer">${e(name)} <span aria-hidden="true">↗</span></a>`
}
function directoryHash(params:URLSearchParams){
  return "libraries"+(params.toString()?"?"+params:"")
}
function directoryOrEntry(id:string|undefined,params:URLSearchParams){
  const l=id&&libraryById(id)
  if(l)libraryDetail(l,params)
  else libraryList(params)
}
function entryLink(l:IndexedLibrary,params:URLSearchParams){
  return "#library/"+l.id+(params.toString()?"?"+e(params.toString()):"")
}
function options(values:[string,string][],selected:string){
  return values.map(([v,name])=>`<option value="${e(v)}" ${v===selected?"selected":""}>${e(name)}</option>`).join("")
}
function selector(key:string,label:string,values:[string,string][],selected=""){
  return `<label class="chooser">${e(label)}<select id="${key}">${options(values,selected)}</select></label>`
}
function queueButton(l:IndexedLibrary,compact=false){
  const on=savedLibraries.has(l.id)
  const title=(on?"Remove ":"Add ")+l.name+(on?" from":" to")+" scan queue"
  return `<button type="button" data-queue="${e(l.id)}" title="${e(title)}" aria-label="${e(title)}" aria-pressed="${on}" class="${compact?"saveplace":"button keep"}">
    <svg viewBox="0 0 20 22" width="18" height="20" aria-hidden="true"><path d="M4 3 Q4 2 5 2 H15 Q16 2 16 3 V19 L10 15 L4 19Z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" fill="${on?"currentColor":"none"}"/></svg>
    ${compact?"":on?"Queued":"Add to queue"}</button>`
}
function changeQueue(l:IndexedLibrary){
  const add=!savedLibraries.has(l.id)
  if(add)savedLibraries.add(l.id)
  else savedLibraries.delete(l.id)
  saveQueue(l.name+(add?" added to":" removed from")+" your scan queue.")
}
function saveQueue(message:string){
  try{localStorage.setItem(queueKey,JSON.stringify([...savedLibraries]))}catch{message+=" This tab only. Export to keep it."}
  say(message)
}
function scoreBar(s:Impact,dataOnly=false){
  const factor=dataOnly?100/80:1
  return `<div class="pointsbar" aria-hidden="true"><i style="width:${s.reach*factor}%"></i><i style="width:${s.breadth*factor}%"></i>${dataOnly?"":`<i style="width:${s.repetition}%"></i>`}</div>`
}
function keyLegend(compact=false){
  return `<div class="scorekey"><span>Survey${compact?"":" · 50"}</span><span>Dependents${compact?"":" · 30"}</span><span>Repetition${compact?"":" · 20"}</span></div>`
}
function libraryList(initial:URLSearchParams){
  const {libraries:all,snapshot:s}=DATA.directory
  const distinct=(f:(l:IndexedLibrary)=>string[])=>[...new Set(all.flatMap(f))].sort(az).map(k=>[k,k] as [string,string])
  const types=(use:boolean):[string,string][]=>catalog.filter(t=>all.some(l=>(use?l.evidence:l.test).technique===t[0]))
    .sort((a,b)=>az(a[2],b[2])).map(t=>[t[0],t[2]])
  const controls:[string,string,[string,string][]][]=[
    ["language","Language",[["","All languages"],...distinct(l=>l.languages)]],
    ["platform","Test platform",[["","All platforms"],...distinct(l=>l.platforms)]],
    ["uses","Already uses",[["","All techniques"],...types(true)]],
    ["try","Try next",[["","All techniques"],...types(false)]],
    ["sort","Sort by",[["","Impact score"],["observations","Data only · /80"],["presence","Survey reports"],["spread","Direct dependents"],["go","Go importers"],["name","Library name"]]]
  ]
  const scope=[["","All"],["rated","Scored"],["open","Unrated"],["notes","With findings"],["patch","With patch"],["queue","My queue"]]
  let tab=scope.find(([k])=>k===initial.get("tab"))?.[0]||""
  main.innerHTML=`<section class="indexhead">
    <div><p class="eyebrow">Scan candidates &nbsp; / &nbsp; ${number(all.length,0)} libraries</p>
    <h1>Library index</h1><p>See what each project already optimizes and choose a path to test.</p></div>
    <div class="whyindex"><strong>What does impact mean?</strong><p>Prioritize scans using Debian package reach, dependents and likely repetition. No speedup is assumed.</p>
    <div class="whyactions"><a href="#impact">Scoring method →</a><a href="#estimate">Model CPU savings →</a></div></div>
   </section>
   <section class="indexsearch" aria-label="Library filters">
   <label class="query"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6"/></svg>
    <input id="lib-search" type="search" maxlength="120" aria-label="Search libraries" placeholder="Search libraries or techniques" value="${e((initial.get("q")||"").slice(0,120))}"></label>
   <div class="indextabs" id="choices"></div>
   <button id="refine" aria-expanded="${controls.some(([k])=>initial.has(k))}" aria-controls="lib-choices">Filters &amp; sorting</button>
   <div class="selectgrid" id="lib-choices">${controls.map(([key,name,values])=>selector("lib-"+key,name,values,initial.get(key)||"")).join("")}</div>
   </section>
   <div id="go-signal"></div>
   <div class="listbar"><span id="lib-count" role="status"></span><button class="text" id="lib-clear">Clear filters</button>
    <span id="bar-legend"></span><input type="file" id="queue-file" accept=".json,application/json" hidden>
    <button class="text" id="import-queue" hidden>Restore queue ↑</button><button class="text" id="export-queue" hidden>Export queue ↓</button>
    <button class="text" data-get="library_index.json">Index JSON ↓</button></div>
   <div id="directory"></div>
   <div class="indexfoot"><p>Survey dated ${shortDate(s.date)} · ${number(s.submissions,0)} voluntary stable reports · Debian ${e(s.debian)}. Unrated libraries lack comparable evidence. Save a project to build a private scan queue in this browser.</p>
    <div class="buttons">${go("impact","See the formula") }${go("estimate","Model CPU savings") }${get("toolkit.zip","Get offline tools")}</div></div>
    ${suggestionBox()}`
  const search=el<HTMLInputElement>("lib-search")
  const refine=el("refine")
  refine.onclick=()=>refine.setAttribute("aria-expanded",String(refine.getAttribute("aria-expanded")!=="true"))
  const control=(key:string)=>el<HTMLSelectElement>("lib-"+key)
  const count=(t:string,l:IndexedLibrary)=>!t||t==="rated"&&!!l.score||t==="open"&&!l.score||
      t==="notes"&&l.notes.length>0||t==="patch"&&!!kitFor(l.id)||t==="queue"&&savedLibraries.has(l.id)
  function show(){
    const params=new URLSearchParams()
    const q=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    if(search.value.trim())params.set("q",search.value.trim())
    if(tab)params.set("tab",tab)
    for(const [k] of controls)if(control(k).value)params.set(k,control(k).value)
    const hash="#"+directoryHash(params)
    if(location.hash.startsWith("#libraries")&&location.hash!==hash){
      try{history.replaceState(null,"",hash)}catch{}
    }
    const key=control("sort").value
    const filtered=all.filter(l=>{
      const text=[l.name,l.id,l.area,...l.languages,...l.platforms,topic(l.test.technique)[2],
        topic(l.evidence.technique)[2],l.proxy.name||"",l.evidence.detail,l.test.goal,l.test.primary,kitFor(l.id)?.title].join(" ").toLowerCase()
      return q.every(k=>text.includes(k)) &&
        (!params.has("language")||l.languages.includes(control("language").value))&&
        (!params.has("platform")||l.platforms.includes(control("platform").value))&&
        (!params.has("uses")||l.evidence.technique===control("uses").value)&&
        (!params.has("try")||l.test.technique===control("try").value)
    })
    el("choices").innerHTML=scope.map(([k,name])=>`<button class="tabbtn" data-scope="${k}" aria-pressed="${k===tab}">${e(name)} <span>${filtered.filter(l=>count(k,l)).length}</span></button>`).join("")
    const goOrder=key==="go"
    const weight=(l:IndexedLibrary)=>key==="name"?0:goOrder?l.go?.modules??-1:key==="spread"?(l.proxy.kind==="runtime"?l.observed?.consumers??-1:-1):
      key==="presence"?l.observed?.reports??-1:key==="observations"?l.score?.data_only??-1:l.score?.total??-1
    const selected=filtered.filter(l=>count(tab,l)).sort((a,b)=>weight(b)-weight(a)||az(a.name,b.name))
    const hasFilters=params.size>0
    el("lib-clear").hidden=!hasFilters
    el("import-queue").hidden=tab!=="queue"
    el("export-queue").hidden=tab!=="queue"||savedLibraries.size===0
    el("lib-count").textContent=selected.length+" of "+all.length+" libraries"+(tab==="queue"?" · Local queue":"")
    const dataOnly=key==="observations"
    const active=controls.filter(([k])=>params.has(k)).length
    refine.textContent="Filters & sorting"+(active?" · "+active+" active":"")
    el("go-signal").innerHTML=goOrder?
      `<p class="go-hint">Known importing modules per public package path on pkg.go.dev. These counts are separate from the Debian score. <a href="#impact">See methodology →</a></p>`:
      params.get("language")==="Go"?`<p class="go-hint">No comparable system installation counts for Go. <button class="text" id="go-order">Sort by importing modules →</button></p>`:""
    if(el("go-order"))el("go-order").onclick=()=>{control("sort").value="go";show()}
    el("bar-legend").innerHTML=key==="presence"||key==="spread"||goOrder?"":keyLegend(true)
    el("bar-legend").classList.toggle("no-tier",dataOnly)
    el("directory").innerHTML=selected.length?
    `<div class="directoryhead"><span>Library / Language</span><span>Already uses</span><span>Try next</span><span>${goOrder?"Go importers":key==="presence"?"Survey reports":key==="spread"?"Dependents":dataOnly?"Data only / 80":"Impact / 100"}</span><span>Save</span></div>`+
    selected.map(l=>{
      const raw=key==="spread"||key==="presence"||goOrder
      const available=raw?weight(l)>=0:!!l.score
      const points=raw?number(weight(l),0):dataOnly?number(l.score?.data_only??0,1):l.score?.total
      const detail=l.proxy.kind==="build"?"Build references only":"Insufficient coverage"
      return `<div class="dirrow"><a href="${entryLink(l,params)}" class="liblink">
       <div class="libname"><strong>${e(l.name)}</strong><small>${e(l.languages.join(" · "))}${kitFor(l.id)?" · Patch available":""}</small></div>
       <span class="usescol"><small>Uses</small>${e(topic(l.evidence.technique)[2])}</span>
       <span class="trycol"><small>Try</small>${e(topic(l.test.technique)[2])}</span>
       <div class="libscore">${available?`<b>${points}${raw?"":`<span class="pointlimit"> / ${dataOnly?80:100}</span>`}</b>${raw?`<small>${goOrder?"modules":key==="spread"?"projects":"reports"}</small>`:scoreBar(l.score!,dataOnly)}`:`<span title="${e(detail)}">${raw?"Unavailable":"Unrated"}</span>`}</div>
       </a>${queueButton(l,true)}</div>`
    }).join(""):`<div class="nolist"><h3>${tab==="queue"&&!savedLibraries.size?"Your scan queue is empty":"No matching libraries"}</h3>
      <p>${tab==="queue"&&!savedLibraries.size?"Use the bookmark beside any library. Your selections stay in this browser.":"Clear a filter or search for a different workload."}</p><button class="button" id="show-all">View all libraries →</button></div>`
    if(el("show-all"))el("show-all").onclick=reset
    main.querySelectorAll<HTMLButtonElement>("[data-scope]").forEach(b=>b.onclick=()=>{
      tab=b.dataset.scope||"";show();main.querySelector<HTMLButtonElement>(`[data-scope="${tab}"]`)?.focus({preventScroll:true})
    })
    main.querySelectorAll<HTMLButtonElement>("[data-queue]").forEach(b=>b.onclick=()=>{
      const id=b.dataset.queue!
      changeQueue(libraryById(id)!)
      show()
      const next=main.querySelector<HTMLButtonElement>(`[data-queue="${id}"]`)||main.querySelector<HTMLButtonElement>('[data-scope="queue"]')
      next?.focus({preventScroll:true})
    })
  }
  function reset(){
    for(const [k] of controls)control(k).value=""
    search.value="";tab="";show();search.focus({preventScroll:true})
  }
  search.oninput=show
  for(const [key] of controls)control(key).onchange=show
  el("lib-clear").onclick=reset
  const picker=el<HTMLInputElement>("queue-file")
  el("import-queue").onclick=()=>picker.click()
  picker.onchange=async()=>{
    const file=picker.files?.[0]
    picker.value=""
    if(!file)return
    try{
      requireThat(file.size>0&&file.size<=512*1024,"Choose a scan queue of at most 512 KiB.")
      const data=JSON.parse(await file.text())
      requireThat(data?.format==="speed-trials/queue-1"&&Array.isArray(data.libraries)&&data.libraries.every((r:unknown)=>
        !!r&&typeof r==="object"&&"id" in r&&typeof r.id==="string"),"Choose a Speed Trials queue file.")
      // Resolve saved IDs locally. Imported names, URLs and proposals are never displayed or run.
      const keys=new Set<string>(data.libraries.map((r:{id:string})=>r.id))
      const before=savedLibraries.size
      let missing=0
      for(const key of keys){
        if(libraryById(key))savedLibraries.add(key)
        else missing++
      }
      saveQueue(`Restored ${savedLibraries.size-before} new entries. ${missing} unknown IDs skipped.`)
      if(el("queue-file")===picker)show()
    }catch(error){
      say(error instanceof SyntaxError?"Invalid queue JSON.":String((error as Error).message))
    }
  }
  el("export-queue").onclick=()=>jsonFile("scan_queue.json",{format:"speed-trials/queue-1",model:DATA.directory.model.version,
    survey:DATA.directory.snapshot.date,libraries:all.filter(l=>savedLibraries.has(l.id)).map(l=>({id:l.id,name:l.name,upstream:l.upstream,reviewed:l.checked,test:l.test,evidence:l.evidence}))})
  show()
}
function scoreSteps(l:IndexedLibrary,dataOnly=false){
  const s=l.score,raw=l.observed, m=DATA.directory.model, snap=DATA.directory.snapshot
  if(!s||!raw){
    return `<div class="unscored"><div class="eyebrow">Impact</div><h2>Unrated</h2>
      ${l.go?`<div class="go-figure"><strong>${number(l.go.modules,0)}</strong> known importing modules<p><code>${e(l.go.path)}</code></p>${referenceLink(l.go.url,"Go source data")} · ${shortDate(l.go.date)}<p><a href="#libraries?language=Go&amp;sort=go">Compare Go package paths →</a></p></div>`:""}
      <p>${e(l.proxy.limit)}</p>${raw&&raw.kind==="build"?`<p><b>${number(raw.consumers!,0)} build references</b> in this Debian source graph. Build metadata cannot measure package presence.</p>`:""}
      <p class="small">Missing coverage carries no numerical penalty. Use evidence from the actual deployment.</p></div>`
  }
  return `<div class="basishead"><strong>${dataOnly?number(s.data_only,1):s.total}<small> / ${dataOnly?80:100}</small></strong>
       <span>${dataOnly?"Data only":"Impact score"}</span></div>
   ${scoreBar(s,dataOnly)}
   <div class="basissteps">
    <div><b>Survey presence</b><strong>${number(s.reach,2)} / ${m.reach}</strong>
     <small>${number(raw.reports!,0)} of ${number(snap.submissions,0)} reports · ${number(100*raw.reports!/snap.submissions,2)}%</small></div>
    <div><b>Direct dependents</b><strong>${number(s.breadth,2)} / ${m.breadth}</strong>
     <small>${number(raw.consumers!,0)} distinct source packages · log scale</small></div>
    ${dataOnly?"":`<div><b>Repetition · estimate</b><strong>${s.repetition} / 20</strong>
     <small>${e(m.units[l.test.tier])}. ${e(l.test.why)}</small></div>`}
   </div>`
}
function designLibrary(l:IndexedLibrary){
  const t=l.test
  chosen=t.technique
  draft={...blank(),project:l.name,goal:t.goal,contract:t.contract,prior:l.evidence.url,topics:[t.technique],
    workloads:[{id:"normal",label:t.primary,role:"target"},{id:"edge",label:t.guard,role:"guard"}]}
  location.hash="tools/create"
}
function libraryDetail(l:IndexedLibrary,params:URLSearchParams){
  const d=DATA.directory, raw=l.observed, p=l.proxy, t=l.test
  const previous=directoryHash(params), proof=l.evidence
  const dataOnly=params.get("sort")==="observations"
  const method=topic(t.technique)
  const kit=kitFor(l.id)
  const gpu=[t.technique,proof.technique].some(id=>id.startsWith("gpu"))
  main.innerHTML=`<a class="backlink" href="#${e(previous)}">← Library index</a>
    <section class="libtop"><div><div class="eyebrow">${e(l.area)} &nbsp; / &nbsp; ${e(l.languages.join(" · "))}</div>
    <h1>${e(l.name)}</h1><p class="muted">Test platforms &nbsp; ${e(l.platforms.join(" · "))}</p></div>
    <div class="buttons">${queueButton(l)}<button class="button primary" id="make-plan">Design this test →</button></div></section>
    <div class="libbody"><div class="libcontent">
    ${kit?kitReference(kit):""}
    <section><div class="eyebrow">In the implementation</div>
    <h2>${e(topic(proof.technique)[2])}</h2><p>${e(proof.detail)}</p>
    <div class="references">${referenceLink(proof.url,"Implementation evidence")} ${referenceLink(l.upstream,"Project")}<small>Reviewed ${shortDate(l.checked)}</small></div></section>
    <section><div class="eyebrow">${kit?"New scan · verify on your build":"Proposed experiment · unmeasured"}</div>
     <h2>${e(method[2])}</h2><p>${e(t.goal)}</p>
     <dl class="brief">${[["Primary case",t.primary],["Counterexample",t.guard],["Keep fixed",t.contract]].map(([a,b])=>`<dt>${a}</dt><dd>${e(b)}</dd>`).join("")}</dl>
     <p class="small">Pin the revision and confirm the path in your build. Check the caller before making a performance claim.</p>
     <div class="buttons">${go("technique/"+t.technique,"Review the technique") }${get("toolkit.zip","Get the toolkit")}</div>
    </section>
    ${scanSection(l)}
    ${l.languages.includes("Go")?`<section><h3>Scan a local Go checkout</h3><p>From the toolkit folder, replace the example path. The scanner reads Go files without running them. It covers nine patterns. A match may be unrelated to the proposal above.</p><pre><code>go run scanner/scan.go -json ./path/to/checkout</code></pre></section>`:""}
    ${(l.notes.length||gpu)?`<section><h3>Related work</h3><p class="small">Separate exploratory tests. The index score uses no timings.</p>
    ${l.notes.map(id=>`<a class="related" href="#read/${e(id)}">${e(side(id)!.title)} →</a>`).join("")}
    ${gpu?`<a class="related" href="#gpu">GPU copy experiment · synthetic search on a busy Mac →</a>`:""}</section>`:""}
   </div><aside class="scoreaside">
   <section class="scorecard">${scoreSteps(l,dataOnly)}
   <p class="small">${l.score?"Points prioritize investigation. They do not predict speedup.":""}</p>
   <a href="#impact/${l.id}">How the score works →</a></section>
   <section class="srcbox"><h3>Coverage</h3>
    ${raw?`<p>${p.kind==="runtime"?"Debian binary":"Debian build source"}<br><code>${e(p.name)}</code></p>`:""}
    ${raw?.version?`<p>Version ${e(raw.version)}</p>`:""}
    ${raw?.aliases.length?`<p>Unique aliases · ${e(raw.aliases.join(", "))}</p>`:""}
    ${l.score?`<p>${e(p.limit)}</p>`:""}
    ${p.kind==="runtime"&&!l.score?`<p>Survey or package evidence is missing in this release.</p>`:""}
    ${raw?.examples.length?`<p>${p.kind==="runtime"?"Example dependents":"Example build references"} · ${e(raw.examples.join(", "))}</p>`:""}
    <p>Debian ${e(d.snapshot.debian)} · ${e(d.snapshot.scope)}<br>Survey ${shortDate(d.snapshot.date)}</p>
    <a href="#estimate/${l.id}">Model CPU time for your workload →</a>
   </section></aside></div>`
  el("make-plan").onclick=()=>designLibrary(l)
  const bind=()=>{
    const b=main.querySelector<HTMLButtonElement>("[data-queue]")!
    b.onclick=()=>{
      changeQueue(l)
      b.outerHTML=queueButton(l)
      bind()
      main.querySelector<HTMLButtonElement>("[data-queue]")!.focus({preventScroll:true})
    }
  }
  bind()
}
function impactMethod(id?:string){
  const {snapshot:s,model:m,sources:urls,libraries}=DATA.directory
  const selected=libraryById(id||"")||libraryById("zlib")||libraries[0]
  const example=(l:IndexedLibrary)=>scoreSteps(l)+`<div class="buttons">${go("library/"+l.id,"See "+e(l.name))}</div>`
  main.innerHTML=`<a class="backlink" href="#${id&&libraryById(id)?"library/"+id:"libraries"}">← ${id&&libraryById(id)?e(selected.name):"Library index"}</a>
    <header class="methodhead"><div class="eyebrow">Impact &nbsp; / &nbsp; ${e(m.version)}</div>
     <h1>What the score means</h1><p class="lede">Where would you look first if a small change could reach many callers? We combine package presence, downstream projects and a judgment about the work a single call repeats.</p></header>
    <div class="libbody"><div class="libcontent">
     <section><h2>100 possible points</h2><p>We chose the weights to favor observed reach. The shape of a proposed workload can contribute at most one fifth. These choices have no statistical calibration.</p>
     ${keyLegend()}<div class="equation">Impact = round(50 × I/N + 30 × min(1, ln(1+D)/ln(10001)) + 5 × T)</div>
     <h3>Survey presence · 50</h3><p><b>I</b> counts submissions listing the selected runtime package. <b>N</b> is the ${number(s.submissions,0)} submissions in the voluntary stable cohort. Presence scales linearly. Common packages can sit idle.</p>
     <h3>Direct dependents · 30</h3><p><b>D</b> counts distinct external Debian source packages that declare a direct dependency through a binary package. The logarithm gives diminishing credit to additional relationships, capped at ${number(m.cap,0)}. These two reach signals overlap.</p>
     <h3>Repeated work · up to 20</h3><p><b>T</b> is our estimate of how often work repeats within a proposed workload, conditional on using the path. This term makes no claim about production hot spots.</p>
     <div class="tiers">${m.units.map((unit,i)=>`<div><b>${i}</b><span>${e(unit)}</span><span>${m.step*i} pts</span></div>`).join("")}</div>
     <p>We add full-precision components, round once with halves up and break ties alphabetically. Try the data-only order to remove the judgment component. It uses an 80-point scale.</p>
     <div class="buttons">${go("libraries?sort=observations","Sort without the estimate")}${go("estimate","Model CPU time")}</div></section>
     <section><h2>Where the data stops</h2>
     <p>Debian’s system packages omit many private deployments, language registries, bundled builds, containers and GPU environments. Each rated entry uses one runtime package. We show static build references separately. Missing installation evidence is left unrated.</p>
     <p>Neither a high score nor a large installation count establishes CPU share, remaining headroom, probability of adoption or savings. We never add package counts across libraries. No stars, download totals, benchmark timings or energy assumptions enter the score.</p>
     <h3>Go has a separate comparison</h3><p>The <a href="#libraries?language=Go&amp;sort=go">Go importer view</a> shows the number of known modules importing one package path, from the ${referenceLink("https://pkg.go.dev/v1/api","Go package API")}. Private modules and usage frequency are missing. These counts are never used as installation evidence or points.</p>
     <h3>Sources and dates</h3>
     <p>${referenceLink(urls.survey,"Popularity Contest")} · ${referenceLink(urls.installs,"Installation records")} · ${referenceLink(urls.limitations,"Survey FAQ")}. Snapshot ${shortDate(s.date)}, client ${e(s.survey_version)}. The cohort spans architectures and is identified by survey client version.</p>
     <p>${referenceLink(urls.release,"Debian "+s.debian+" release")} · ${referenceLink(urls.packages,"Binary package list")}. ${number(s.binary_records,0)} records in ${e(s.scope)}, release dated ${shortDate(s.release_date)}. Inputs retrieved ${shortDate(s.retrieved)}. Live links may change.</p>
     <details><summary>Dependency counting rules</summary><p>Use Depends and Pre-Depends, drop whole groups with alternatives, count each external source once and ignore recommendations, self-links and transitive paths. We resolve virtual names with one provider in the graph. We count declared names without solving version constraints. Built-Using and Static-Built-Using go into a separate list of build references.</p>
     <p>${referenceLink(urls.dependencies,"Dependency policy")} · ${referenceLink(urls.fields,"Control fields")}</p></details>
     <p>The toolkit includes the registry, captured counts, an example dependency record for each source, digests and a manual refresh script.</p>
     <div class="buttons">${get("toolkit.zip","Get index tools",true)}${get("library_index.json","Get index JSON")}</div></section>
   </div><aside><div class="scorecard fixedexample">
    ${selector("example-lib","Inspect a library",[...libraries].sort((a,b)=>az(a.name,b.name)).map(l=>[l.id,l.name]),selected.id)}
    <div id="worked">${example(selected)}</div></div></aside></div>`
  el<HTMLSelectElement>("example-lib").onchange=ev=>{
    el("worked").innerHTML=example(libraryById((ev.target as HTMLSelectElement).value)!)
  }
}
function topicLinks(id:string){
  const all=DATA.directory.libraries
  const options=[]
  if(all.some(l=>l.test.technique===id))options.push(go("libraries?try="+id,"Candidates"))
  if(all.some(l=>l.evidence.technique===id))options.push(go("libraries?uses="+id,"Existing uses"))
  if(id.startsWith("gpu"))options.push(go("gpu","GPU example"))
  if(id==="cpu_copy"||id==="copies")options.push(go("technique/cpu_copy","CPU checklist"))
  return options.join("")
}
function showTechnique(id:string){
  const t=topic(id), matching=DATA.directory.libraries.filter(l=>l.test.technique===id)
  main.innerHTML=`<article class="reader"><a class="back" href="#tools">← Experiment catalog</a>
   <div class="eyebrow">${e(t[1])} / Technique</div><h1>${e(t[2])}</h1>
   <p class="lede">${e(t[3])}</p><h3>What might reverse the result?</h3><p>${e(t[4])}</p>
   ${id==="cpu_copy"?`<h3>Zero allocations can still mean a copy</h3><p>A loop in the inspected version of chi ranged over a fixed array of four slice headers. Each header was three 8-byte words on the inspected 64-bit build. Assembly showed a 96-byte stack copy on entry. A slice view removed that copy. The code relied on the route tree staying stable during each lookup.</p>
    <p>${referenceLink(libraryById("chi")!.evidence.url,"Inspect the loop")} · <a href="copy.html">Predict a counterexample</a> · <a href="#library/chi">Review the test →</a></p>
    <pre><code>for i, group := range node.children { … }
for i, group := range node.children[:] { … }</code></pre>
    <p>A snapshot and a live view can observe different values. Review mutation and lifetime before changing either. Assembly can establish a move in that build. Cache misses, DRAM traffic and service-time savings each require separate evidence.</p>
    <h3>Four Go checks for data movement</h3>
    <ul><li><code>array-range</code> flags value iteration over a fixed array that the file-local type check can resolve.</li>
    <li><code>copy-loop</code> checks explicit built-in copies in loops. Count elements actually copied times their width.</li>
    <li><code>append-bulk</code> looks for bulk appends. Also track any copies on capacity growth.</li>
    <li><code>clone-loop</code> looks for a standard clone in a loop. Retained inputs may justify it.</li></ul>
    <p>The scanner does not observe bytes moved. Inspect optimized code and make a separate counting pass. Measure heap allocation, logical payload copies, bytes retained and hardware traffic separately.</p>`:""}
    ${matching.length?`<h3>Where to try it</h3>${matching.slice(0,5).map(l=>`<a class="related" href="#library/${l.id}">${e(l.name)} · ${e(l.test.goal)} →</a>`).join("")}`:""}
    <div class="buttons"><button class="button primary" id="new-tech">Design this test →</button>
    ${id==="cpu_copy"?go("libraries?try=cpu_copy","All CPU copy candidates"):topicLinks(id)}</div></article>`
  el("new-tech").onclick=()=>{chosen=id;draft=blank();location.hash="tools/create"}
}
function estimate(id?:string){
  const l=libraryById(id||"")
  const field=(key:string,name:string,hint:string,percent=false)=>`<label class="chooser">${e(name)}
    <input id="est-${key}" type="number" min="0" max="${percent?100:1e15}" step="any" required inputmode="decimal" placeholder="${hint}"></label>`
  main.innerHTML=`<a class="backlink" href="#${l?"library/"+l.id:"libraries"}">← ${l?e(l.name):"Library index"}</a>
    <div class="methodhead"><div class="eyebrow">Scenario only${l?" &nbsp; / &nbsp; "+e(l.name):""}</div>
    <h1>What could it save?</h1><p class="lede">Use the workload you actually operate. The library score doesn't enter this calculation. Nothing you enter is saved.</p></div>
    <section class="duo estimate"><div class="guess"><h3>Your assumptions</h3>
     ${field("rate","Eligible calls per second, across the fleet","Calls/s")}
     ${field("cpu","Baseline CPU time in the path per call","Microseconds")}
     ${field("cut","Net reduction in path CPU time (%)","0–100",true)}
     ${field("adopt","Share of eligible calls receiving the change (%)","0–100",true)}
     <div class="buttons"><button id="est-example" class="text">Load a hypothetical example</button><button id="est-clear" class="text">Clear</button></div></div>
    <div class="dark"><div class="eyebrow">Modeled impact</div><div id="est-value" role="status"></div>
     <p>Use CPU time attributed to this work. Include added overhead. Exclude waiting and count each call only once.</p></div>
    </section><article class="reader"><h3>How it is calculated</h3><p>CPU core-hours per day = eligible calls per second × path CPU microseconds per call × 24 ÷ 1,000,000 × fractional reduction × rollout fraction.</p>
    <p>This assumes steady volume. Try both low and high estimates. It predicts neither response time nor freed servers. GPU time, total machine energy and cost require additional observations.</p>${go("impact","Review the impact model")}</article>`
  const inputs=["rate","cpu","cut","adopt"].map(k=>el<HTMLInputElement>("est-"+k))
  const fmt=(x:number)=>x!==0&&(Math.abs(x)<.001||Math.abs(x)>1e10)?x.toExponential(3):number(x,4)
  function recalc(){
    const out=el("est-value")
    if(inputs.some(n=>!n.validity.valid)){
      out.innerHTML=inputs.some(n=>n.validity.badInput||n.validity.rangeOverflow||n.validity.rangeUnderflow)?
      "<h2>Check the inputs</h2><p>Use nonnegative values and percentages up to 100.</p>":
      "<h2>Enter four values</h2><p>Start with observed call volume and CPU time, or load an illustrative scenario.</p>"
      return
    }
    const [rate,cpu,cut,adopt]=inputs.map(n=>n.valueAsNumber)
    const hours=rate*cpu/1e6*24,saved=hours*(cut/100)*(adopt/100)
    out.innerHTML=`<h2 id="est-number">${fmt(saved)}</h2><p>CPU core-hours saved per day</p>
     <div class="estcompare"><span>Baseline <b>${fmt(hours)} h</b></span><span>Scenario <b>${fmt(hours-saved)} h</b></span></div>`
  }
  inputs.forEach(n=>n.oninput=recalc)
  el("est-example").onclick=()=>{inputs.forEach((n,i)=>n.value=["20000","50","10","50"][i]);recalc()}
  el("est-clear").onclick=()=>{inputs.forEach(n=>n.value="");recalc()}
  recalc()
}
function gpuLab(){
  main.innerHTML=`<a class="backlink" href="#tools">← Toolkit</a>
  <header class="methodhead"><div class="eyebrow">GPU experiment &nbsp; / &nbsp; Vector search</div>
  <h1>What does the copy cost?</h1><p class="lede">When should a search stay on the CPU? Compare reusing a table on the GPU with copying it into another shared buffer on every batch.</p></header>
  <p class="disclose"><b>Exploratory only · busy Mac.</b> Other work was running on this machine. These historical timings demonstrate the method. Wait for a free machine and repeat before drawing a performance conclusion.</p>
  <div class="labcontrols">${selector("gpu-width","Vector dimensions",[["128","128 · 16 MiB"],["768","768 · 96 MiB"]],"768")}
   ${selector("gpu-batch","Queries ready together",[1,8,32,64,128,256].map(n=>[String(n),String(n)]),"128")}
   ${selector("gpu-run","Session and input",DATA.gpu.filter(x=>x.batch===1&&x.width===128).map(x=>[x.session+x.seed,x.session+" · "+x.seed]))}</div>
  <div id="gpu-view"></div>
  <article class="reader"><h3>What did the timer include?</h3>
   <p>A CPU-readable score and a maximizing row ID for every query. Accelerate used BLAS and parallel selection for batches of at least eight. Metal used matrix multiplication and top-1 selection. Total GPU path time includes query staging, submission, synchronization and result retrieval. The copy case adds a full table copy on each call.</p>
   <p>The host was a 48 GiB Apple M4 Pro with unified memory, macOS 27.0.1 and Apple clang 21. This tests an additional shared-memory copy. A discrete GPU, different API or deployment needs its own comparison.</p>
   <h3>What did it leave out?</h3>
   <p>Every batch was ready before timing. The test excludes time to gather requests, initial loading, one-time setup and warm-up. The 32,768 rows and 1,024 queries per seed are generated, integral-valued FP32 data. This is an exact search demonstration and uses no production traffic. Changing from 128 to 768 dimensions was an exploratory follow-up.</p>
   <p>For evenly spaced requests at 10,000 per second, filling an empty batch of 128 with no timeout would add an average of 6.35 ms of waiting. That is an illustrative calculation, (128 − 1) / (2 × 10,000) seconds, separate from these timings.</p>
   <p>Each time is the median of 16 half-block means. Positive-block counts below use paired ratios against the parallel CPU path. A repeat on the same machine did not isolate the cause of the variation. The full pack includes serial selection, controls, raw CSVs and offline verification with <code>python3 -B replay.py --verify</code>.</p>
   <div class="buttons">${get("gpu_offload.zip","Get the GPU experiment",true)}${go("libraries?try=gpu_transfer","Transfer candidates")}${go("methods","Measurement policy")}</div></article>`
  function refresh(){
    const key=el<HTMLSelectElement>("gpu-run").value
    const [width,batch]=["gpu-width","gpu-batch"].map(k=>Number(el<HTMLSelectElement>(k).value))
    const set=DATA.gpu.filter(x=>x.width===width&&x.batch===batch)
    const r=set.find(x=>x.session+x.seed===key)!
    const max=Math.max(r.cpu,r.wall,r.copy)
    el("gpu-view").innerHTML=`<section class="deviceplot"><div class="eyebrow">Microseconds per batch · ${r.session} · ${r.seed}</div>
      ${([["CPU",r.cpu],["GPU · reuse",r.wall],["GPU · copy",r.copy]] as [string,number][]).map(([name,value])=>`<div class="series"><span>${name}</span><div class="bar"><div style="width:${100*value/max}%"></div></div><strong>${number(value)} µs</strong></div>`).join("")}
      <p class="small">The device reported ${number(r.device)} µs for the reuse command. The caller waited ${number(r.wall)} µs for its results.</p></section>
      <h3>Both sessions · ${width} dimensions · ${batch} ${batch===1?"query":"queries"}</h3>
      <div class="tablewrap" tabindex="0"><table><thead><tr><th>Session</th><th>Seed</th><th>CPU µs</th><th>Reuse µs</th><th>Copy µs</th><th>Reuse ahead</th></tr></thead><tbody>
       ${set.map(x=>`<tr ${x===r?'class="picked"':""}><td>${x.session}</td><td>${x.seed}</td><td>${number(x.cpu)}</td><td>${number(x.wall)}</td><td>${number(x.copy)}</td><td>${x.wins} / 8 blocks</td></tr>`).join("")}
      </tbody></table></div>`
  }
  for(const k of ["gpu-width","gpu-batch","gpu-run"])el(k).onchange=refresh
  refresh()
}
