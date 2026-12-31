namespace Scan {
  const detailKeys=["evidence","hypothesis","preserve","cost","counterexample","test"] as const
  const detailNames={evidence:"Observed",hypothesis:"Hypothesis",preserve:"Keep true",cost:"Competing cost",
    counterexample:"When it could fail",test:"First test"}
  const basis={syntax:"Syntax match",source:"Source review",profile:"Supplied profile"}
  type Difference=ReturnType<typeof compare>
  function differences(d:Difference,row:Entry){
    const key=identity(row),fields=d.edits.get(key)
    if(!fields)return ""
    if(fields.length===1&&fields[0]==="line"){
      return "Only the reported line changed · "+d.old.get(key)!.finding.line+" → "+row.finding.line
    }
    const names:Partial<Record<keyof Finding,string>>={basis:"evidence source",preserve:"required behavior",cost:"competing cost"}
    return "Updated fields · "+fields.map(k=>names[k]||k).join(", ")
  }
  const esc=escape
  const bullets=(strings:string[])=>"<ul>"+strings.map(t=>"<li>"+esc(t)+"</li>").join("")+"</ul>"
  function details(f:Finding){
    return `<dl class="r-notes">${detailKeys.map(key=>`<div><dt>${detailNames[key]}</dt><dd>${esc(f[key])}</dd></div>`).join("")}</dl>`
  }
  function md(v:string){
    return v.replace(/\s+/g," ").replace(/([\\`*_[\]<>#|!~])/g,"\\$1")
  }
  export function markdown(report:Report,demo:boolean,diff?:Difference){
    const lines=["# Speed Trials · "+(demo?"Fictional example":"Source review"),"",
      report.goals.map(titleCase).join(" + ")+" · "+titleCase(report.depth)+" · "+count(report.projects.length,"project"),
      "","Priority indicates investigation order. No measured saving is established by this report.",""]
    if(diff){
      lines.push("## Comparison","",diff.added+" new to this report, "+diff.changed+" updated, "+diff.again+" repeated, "+diff.missing.length+" absent. An absent lead may remain unresolved.","")
      if(diff.scopeChanged)lines.push("Coverage differs between these reports.","")
      for(const {row,reason} of diff.missing)lines.push("- "+md(row.project.id)+" / "+md(row.finding.id)+" · "+md(row.finding.file)+":"+row.finding.line+" · "+md(row.finding.title)+" · "+reason)
      lines.push("")
    }
    if(report.patterns.length)lines.push("## Common patterns","",...report.patterns.map(v=>"- "+md(v)),"")
    for(const p of report.projects){
      lines.push("## "+md(p.id)+" · "+p.status,"",md(p.revision),"",md(p.scope),"")
      const prior=diff?.was.get(p.id.toLowerCase())
      if(prior)lines.push("Earlier revision · "+md(prior.revision),"")
      for(const [label,list] of [["Languages",p.languages],["Techniques",p.examined],["Checks",p.checks],["Gaps",p.gaps],["Dismissed",p.dismissed]] as const){
        if(list.length)lines.push("**"+label+"**","",...list.map(v=>"- "+md(v)),"")
      }
      for(const f of p.findings){
        const delta=diff?.changes.get(identity({project:p,finding:f}))
        lines.push("### "+md(f.title)+(delta?" · "+delta:""),"",md(f.id)+" · "+md(f.technique)+" · "+basis[f.basis],
          "",md(f.file)+":"+f.line+" · "+titleCase(f.priority)+" priority · "+f.confidence+" confidence","")
        if(diff&&delta==="Updated")lines.push(differences(diff,{project:p,finding:f}),"")
        for(const key of detailKeys)lines.push("**"+detailNames[key]+"** "+md(f[key]),"")
      }
    }
    return lines.join("\n")
  }
  function summary(r:Report,rows:Entry[],demo:boolean){
    const progress=["reviewed","partial","blocked","pending"].map(status=>{
      const n=r.projects.filter(p=>p.status===status).length
      return n?n+" "+status:""
    }).filter(Boolean).join(", ")
    const techniques=new Set(r.projects.flatMap(p=>p.examined))
    const syntax=rows.filter(e=>e.finding.basis==="syntax").length
    return `<div class="r-summary">
      <div><div class="eyebrow">${demo?"Fictional example":titleCase(r.depth)+" review"} &nbsp;/&nbsp; ${r.goals.map(titleCase).join(" + ")}</div>
        <h2>${count(rows.length,"lead")} across ${count(r.projects.length,"project")}.</h2>
        <p>Projects · ${progress} &nbsp; / &nbsp; ${count(techniques.size,"technique")} examined</p>
        ${syntax?`<p>${syntax} syntax ${syntax===1?"match":"matches"} awaiting source review</p>`:""}
      </div>
      <div class="r-bars" aria-label="Leads by investigation priority">
        ${ranks.map(rank=>{
          const n=rows.filter(e=>e.finding.priority===rank).length
          return `<div><span>${titleCase(rank)}</span><span class="r-track"><i data-level="${rank}" style="width:${n/Math.max(1,rows.length)*100}%"></i></span><b>${n}</b></div>`
        }).join("")}
        <p>Priority guides investigation. Savings are unknown.</p>
      </div></div>`
  }
  function compareSummary(d:Difference){
    return `<section class="r-compare">
      <div class="s-between"><h3>Since the earlier scan</h3><button class="text" id="r-uncompare">Remove comparison</button></div>
      <div class="r-numbers">${[[d.added,"New to report"],[d.changed,"Updated"],[d.again,"Repeated"],[d.missing.length,"Absent"]].map(([n,t])=>
        `<button type="button" data-change="${t}" aria-pressed="false" ${n?"":"disabled"}><b>${n}</b> ${t}</button>`).join("")}</div>
      <p>Choose a count to inspect it. Matched by project and finding IDs. ${d.scopeChanged?"Scope or coverage changed. ":""}A missing lead does not prove a fix.</p>
      ${d.missing.length?`<details id="r-missing"><summary>What’s missing this time?</summary>${bullets(d.missing.map(({row,reason})=>
        row.project.id+" / "+row.finding.title+" · "+row.finding.file+":"+row.finding.line+" · "+reason))}</details>`:""}
    </section>`
  }
  function plan(groups:ReturnType<typeof nextPass>){
    const total=groups.reduce((n,g)=>n+g.topics.length,0)
    const leads=groups.find(g=>g.id==="lead")!.topics.length
    return `<details id="next-pass">
      <summary>Plan the next pass <span>${leads} of ${total} techniques have a source or profile lead</span></summary>
      <p>${leads===total?"Challenge the strongest leads before trying a change.":"Trace a syntax match, or try a different workload for a gap that matters."} These counts cover the tracks in this report. A technique may have been outside your scope.</p>
      <div class="s-between"><button type="button" class="button" id="plan-pass">Build follow-up prompt</button>
      <a href="scan.html#strategy" target="_blank" rel="noopener noreferrer">How to scan across projects ↗</a></div>
      <div id="pass-panel"></div>
      <p>Choose a technique for a fresh Deep scan in a new tab. You choose the projects.</p>
      ${groups.map(g=>`<details data-stage="${g.id}" class="r-stage"${g.topics.length?"":" hidden"}>
        <summary><b>${g.topics.length}</b> ${g.label}</summary><div>${g.topics.map(t=>
          `<a href="scan.html?tech=${encodeURIComponent(t.key)}&amp;depth=deep" target="_blank" rel="noopener noreferrer"><small>${titleCase(t.key.split("/")[0])}</small> ${esc(t.name)} ↗</a>`).join("")}</div>
      </details>`).join("")}
    </details>`
  }
  function coverage(report:Report,groups:ReturnType<typeof nextPass>,diff?:Difference){
    return `<section class="r-coverage">
      <div class="s-between"><h2><button id="show-coverage" aria-expanded="false" aria-controls="coverage-list">Coverage &amp; patterns</button></h2><button id="repeat-scan" class="text">Rescan projects</button>
        ${report.projects.some(p=>p.status!=="reviewed")?'<button class="text" id="resume-scan">Resume incomplete work</button>':""}</div>
      ${plan(groups)}
      <div id="coverage-list" hidden>
      ${report.projects.map(p=>{
        const last=diff?.was.get(p.id.toLowerCase())
        return `<details class="r-project">
          <summary><b>${esc(p.id)}</b><span>${esc(p.status)} · ${count(p.findings.length,"lead")}</span></summary>
          <div><p>${esc(p.scope)}</p><p class="r-ref">${last?esc(last.revision)+" → ":""}${esc(p.revision)}</p>
          <p>${esc(p.languages.join(", "))}${p.languages.length?" · ":""}${count(p.examined.length,"technique")} examined</p>
          ${p.examined.length?`<p class="r-ref">${esc(p.examined.join(", "))}</p>`:""}
          <b>Checks run</b>${p.checks.length?bullets(p.checks):"<p>None reported.</p>"}
          ${p.gaps.length?"<b>Gaps</b>"+bullets(p.gaps):""}
          ${p.dismissed.length?"<b>Dismissed</b>"+bullets(p.dismissed):""}</div>
        </details>`
      }).join("")}
      ${report.patterns.length?`<div class="r-pattern"><h3>Common patterns</h3>${bullets(report.patterns)}</div>`:""}
      </div><div id="repeat-panel"></div></section>`
  }
  function card(row:Entry,index:number,c:Config,delta:Difference|undefined){
    const {project:p,finding:f}=row
    const t=c.topics.find(t=>t.key===f.technique)!
    const key=identity(row),prev=delta?.old.get(key),change=delta?.changes.get(key)
    return `<details class="r-finding" data-row="${index}">
      <summary><span class="r-rank" data-level="${f.priority}">${titleCase(f.priority)}</span>
       <span class="r-desc"><b>${esc(f.title)}</b><small>${esc(p.id)} · ${esc(f.file)}:${f.line}</small></span>
       <span class="r-kind">${change?`<b>${change}</b>`:basis[f.basis]}<small>${titleCase(f.confidence)} confidence</small></span>
      </summary><div class="r-detail">
        <div class="s-between"><span>${basis[f.basis]} · ${esc(p.revision)}</span><a href="${esc(t.page)}" target="_blank" rel="noopener noreferrer">${esc(t.name)} ↗</a></div>
        ${delta&&change==="Updated"?`<p class="r-edits">${esc(differences(delta,row))}</p>`:""}
        ${details(f)}
        ${prev&&change==="Updated"?`<details class="r-old"><summary>Earlier evidence · ${esc(prev.project.revision)}</summary><p>${esc(prev.finding.title)} · ${esc(prev.finding.file)}:${prev.finding.line} · ${prev.finding.priority} priority · ${prev.finding.confidence} confidence</p>${details(prev.finding)}</details>`:""}
        <div class="r-steps" aria-label="Follow-up prompt">${Object.entries(tasks).map(([id,text])=>
          `<button data-action="${id}" aria-pressed="false" class="button">${text}</button>`).join("")}</div>
        <div class="r-prompt"></div>
      </div></details>`
  }
  function follow(box:HTMLElement,prompt:string,demo:boolean,help:string,id:string){
    box.innerHTML=`<div class="s-dark"><h3>${demo?"Example prompt":"Continue with your agent"}</h3>
      <p>${esc(demo?"This example asks for a walkthrough on paper only.":help)}</p>
      <button class="s-copy">Copy follow-up prompt</button><p role="status" class="s-status"></p>
      <div class="s-between s-controls"><button aria-expanded="false" aria-controls="${id}">Read the prompt</button>
        <button class="r-save">Save Markdown ↓</button></div>
      <textarea aria-label="Follow-up prompt" id="${id}" hidden readonly spellcheck="false" rows="9"></textarea></div>`
    const btn=box.querySelector<HTMLButtonElement>(".s-copy")!
    const control=copyControl(btn,box.querySelector("textarea")!,box.querySelector<HTMLElement>("[role=status]")!,
      box.querySelector<HTMLButtonElement>("[aria-expanded]")!)
    control(prompt,"Copy follow-up prompt","Review the text before sending.","Copied. Paste into your agent.")
    box.querySelector<HTMLButtonElement>(".r-save")!.onclick=()=>save("follow_up.md",prompt)
    btn.focus({preventScroll:true})
    box.scrollIntoView({block:"nearest"})
  }
  function dashboard(root:HTMLElement,c:Config,r:Report,demo:boolean,old?:Report){
    const rows=entries(r),diff=old?compare(r,old):undefined
    const groups=nextPass(r,c)
    root.innerHTML=summary(r,rows,demo)+(diff?compareSummary(diff):"")+coverage(r,groups,diff)+
      `<div class="r-toolbar"><h2 id="r-count" aria-live="polite">Findings</h2>
       ${diff?'<button type="button" class="text" id="clear-change" hidden></button>':""}
       <select id="filter-project" aria-label="Filter project"><option value="">All projects</option>
         ${r.projects.map(p=>`<option value="${esc(p.id)}">${esc(p.id)}</option>`).join("")}</select>
       <select id="filter-priority" aria-label="Filter priority"><option value="">All priorities</option>
         ${ranks.map(rank=>`<option value="${rank}">${titleCase(rank)}</option>`).join("")}</select>
       <select id="filter-track" aria-label="Filter track"><option value="">All tracks</option><option value="speed">Speed</option><option value="memory">Memory</option></select>
       <input type="search" id="find-lead" placeholder="Search findings" aria-label="Search findings">
      </div><div id="r-cards"></div><button hidden id="r-more" class="button">Show more findings</button>`
    get("plan-pass").onclick=()=>follow(get("pass-panel"),nextPassPrompt(groups,demo),demo,
      "Only technique names and their status are included. Share a sanitized report separately for project-specific advice.","pass-text")
    get("show-coverage").onclick=()=>{
      const list=get("coverage-list")
      list.hidden=!list.hidden
      get("show-coverage").setAttribute("aria-expanded",String(!list.hidden))
    }
    get("repeat-scan").onclick=()=>follow(get("repeat-panel"),repeatPrompt(r,c,false,demo),demo,
      "Attach this report in the same session as your local projects. Give your agent the new checkout locations separately.","repeat-text")
    const resume=get("resume-scan")
    if(resume)resume.onclick=()=>follow(get("repeat-panel"),repeatPrompt(r,c,true,demo),demo,
      "Attach this report. Resume only the unfinished projects using local checkouts you identify.","repeat-text")
    const cards=get("r-cards"),more=get("r-more")
    let max=24,change=""
    function filter(){
      const id=field("filter-project").value,priority=field("filter-priority").value,goal=field("filter-track").value
      const query=field("find-lead").value.toLowerCase().trim()
      const visible=rows.filter(({project:p,finding:f})=>(!change||diff?.changes.get(identity({project:p,finding:f}))===change)&&
        (!id||id===p.id)&&(!priority||priority===f.priority)&&
        (!goal||f.technique.startsWith(goal+"/"))&&(!query||[p.id,...Object.values(f),c.topics.find(t=>t.key===f.technique)?.name].join(" ").toLowerCase().includes(query)))
      get("r-count").textContent="Findings · "+visible.length
      more.hidden=visible.length<=max
      cards.innerHTML=visible.length?visible.slice(0,max).map(item=>card(item,rows.indexOf(item),c,diff)).join(""):
        '<p class="r-none">'+(rows.length?"No findings match. Check your filters or the project’s coverage.":"No leads reported. Check coverage and unresolved gaps before drawing a conclusion.")+'</p>'
    }
    for(const id of ["filter-project","filter-priority","filter-track","find-lead"])get(id).oninput=()=>{max=24;filter()}
    if(diff){
      const missing=get<HTMLDetailsElement>("r-missing")
      const clear=get("clear-change")
      const choices=root.querySelectorAll<HTMLButtonElement>("[data-change]")
      function choose(v:string){
        change=v
        if(v)for(const id of ["filter-project","filter-priority","filter-track","find-lead"])field(id).value=""
        for(const b of choices)if(b.dataset.change!=="Absent")b.setAttribute("aria-pressed",String(b.dataset.change===change))
        clear.hidden=!v
        clear.textContent=v+" ×"
        clear.setAttribute("aria-label","Clear "+v+" filter")
        max=24
        filter()
        const focus=v?clear:get("filter-project")
        focus.focus({preventScroll:true})
        get("r-count").scrollIntoView({block:"nearest"})
      }
      clear.onclick=()=>choose("")
      for(const b of choices){
        if(b.dataset.change==="Absent"){
          if(missing){
            b.onclick=()=>{missing.open=!missing.open}
            missing.ontoggle=()=>b.setAttribute("aria-pressed",String(missing.open))
          }
        }else b.onclick=()=>choose(change===b.dataset.change?"":b.dataset.change!)
      }
    }
    more.onclick=()=>{max+=24;filter();cards.querySelector<HTMLElement>("details:nth-child("+(max-23)+") summary")?.focus()}
    cards.onclick=event=>{
      const btn=(event.target as Element).closest<HTMLButtonElement>("button[data-action]")
      if(!btn)return
      const article=btn.closest<HTMLElement>("[data-row]")!
      const idx=Number(article.dataset.row),action=btn.dataset.action as Action
      for(const b of article.querySelectorAll("[data-action]"))b.setAttribute("aria-pressed",String(b===btn))
      const help={explain:"Paste into any chat. No project files are needed.",review:"Use the same agent session or open the matching checkout. The agent rechecks the lead read-only.",
        plan:"Use the earlier snapshot or your checkout. The agent designs a test without running it.",patch:"Use the same agent session or your checkout. The agent proposes a change first. Edits and execution need your separate approval."}[action]
      follow(article.querySelector<HTMLElement>(".r-prompt")!,nextPrompt(rows[idx],action,c,demo),demo,help,"lead-prompt-"+idx)
    }
    filter()
  }

  export function viewer(c:Config){
    let live:Report|undefined,prior:Report|undefined,demo=false,showPrior=false
    let operation:"current"|"previous"|null=null
    let version=0
    const error=get("import-error"),drop=get("r-drop"),file=field("report-file")
    const pasted=get<HTMLTextAreaElement>("pasted-report")
    const current=()=>demo?c.demo:live
    const previous=()=>demo?(showPrior?c.prior:undefined):prior
    // A downloaded copy of the bundled example still represents fictional code.
    const illustrative=(r:Report)=>demo||r.projects.some(p=>p.revision.startsWith("fictional-v")&&p.id.startsWith("demo/"))
    const repair=get<HTMLDetailsElement>("repair")
    const format=copyControl(get("repair-copy"),get("repair-text"),get("repair-status"),get("repair-read"))
    function fail(reason:string,offerFix=false){
      error.textContent=reason
      error.hidden=!reason
      repair.hidden=!offerFix
      repair.open=false
      if(offerFix)format(repairPrompt(c),"Copy format request","","Copied. Return to the same conversation.")
      if(reason)error.scrollIntoView({block:"nearest"})
    }
    function ask(target:"current"|"previous"|null){
      version++
      operation=target
      fail("")
      pasted.value=""
      file.value=""
      get("r-import").hidden=!target
      get("r-demo").hidden=!!current()
      get("r-cancel").hidden=!current()
      get("r-import-title").textContent=target==="previous"?"Drop the earlier scan here":"Drop your report here"
      get("r-help").textContent=target==="previous"?"Use the same project and finding IDs across scans. Up to 4 MiB.":"Use a JSON file or the code block returned by your agent. Up to 4 MiB."
      get("paste-panel").hidden=true
      get("paste").textContent="Paste JSON"
      get("load-paste").textContent=target==="previous"?"Compare reports →":"Review JSON →"
    }
    function render(){
      const r=current()
      ask(r?null:"current")
      get("r-open").hidden=!r
      get("r-view").hidden=!r
      get("r-empty").hidden=!!r
      get("r-view").replaceChildren()
      get("report-title").textContent=r&&illustrative(r)?"Sample scan report.":r?"Your scan report.":"Open a scan report."
      get("report-lede").textContent=demo?"Three fictional Go projects. Explore the lead, compare revisions and read the next prompt.":r&&illustrative(r)?
        "This file contains a fictional example. The follow-up prompts walk through it on paper.":r?
        "Review coverage first. Open a finding to see its evidence and next test. Save before reloading this tab.":
        "Review your agent’s findings and decide which idea deserves a test. Files stay in this tab."
      if(!r)return
      get("compare").hidden=demo&&showPrior
      get("compare").textContent=demo?"Compare sample revisions":prior?"Replace earlier scan":"Compare earlier scan"
      get("replace-report").hidden=demo
      get("r-clear").textContent=demo?(live?"Back to my report":"Exit example"):"Clear report"
      dashboard(get("r-view"),c,r,illustrative(r),previous())
      const remove=get("r-uncompare")
      if(remove)remove.onclick=()=>{
        if(demo)showPrior=false
        else prior=undefined
        render()
        get("compare").focus()
      }
    }
    function load(text:string){
      if(!operation)return
      let r:Report
      try{r=parse(text,c)}catch(e){fail(problem(e),true);return}
      if(operation==="previous"&&live){
        expect(illustrative(r)===illustrative(live),"Choose a report of the same kind. Fictional examples stay separate from project results.")
        expect(compare(live,r).overlap>0,"No project IDs match this report. Choose an earlier scan of the same project.")
        prior=r
      }else{
        live=r
        prior=undefined
      }
      render()
      get("report-title").tabIndex=-1
      get("report-title").focus()
    }
    async function read(files:FileList|null){
      if(!files?.length||!operation)return
      const token=++version
      const f=files[0]
      try{
        expect(files.length===1,"Choose one scan at a time. Open the current report first.")
        expect(f.size>0&&f.size<=maxBytes,"Choose a nonempty report up to 4 MiB.")
        const body=await f.text()
        if(token===version)load(body)
      }catch(e){if(token===version)fail(problem(e))}
    }
    get("compare").onclick=()=>{
      if(demo){showPrior=true;render()}
      else {ask("previous");get("pick-report").focus()}
    }
    get("r-json").onclick=()=>{
      const r=current()!
      const pretty=JSON.stringify(r,null,2)
      save(illustrative(r)?"scan_example.json":"speed-trials.json",new TextEncoder().encode(pretty).length<=maxBytes?pretty:JSON.stringify(r))
    }
    get("r-md").onclick=()=>{
      const r=current()!,before=previous()
      save(illustrative(r)?"scan_example.md":"speed_trials_review.md",markdown(r,illustrative(r),before?compare(r,before):undefined))
    }
    get("r-clear").onclick=()=>{
      if(demo){location.hash="report";return}
      live=prior=undefined
      render()
      get("pick-report").focus()
    }
    get("replace-report").onclick=()=>{ask("current");get("pick-report").focus()}
    get("r-cancel").onclick=()=>{ask(null);get("replace-report").focus()}
    get("pick-report").onclick=()=>file.click()
    file.onchange=()=>{void read(file.files);file.value=""}
    get("paste").onclick=()=>{
      const panel=get("paste-panel")
      panel.hidden=!panel.hidden
      get("paste").textContent=panel.hidden?"Paste JSON":"Hide text box"
      if(!panel.hidden)pasted.focus()
    }
    get("load-paste").onclick=()=>{
      try{++version;load(pasted.value)}catch(e){fail(problem(e))}
    }
    // A missed drop must not navigate away with private state still in this tab.
    for(const type of ["dragover","drop"]){
      window.addEventListener(type,event=>{
        if((event as DragEvent).dataTransfer?.types.includes("Files"))event.preventDefault()
      })
    }
    drop.ondragover=e=>{e.preventDefault();drop.classList.add("drag")}
    drop.ondragleave=()=>drop.classList.remove("drag")
    drop.ondrop=e=>{e.preventDefault();drop.classList.remove("drag");void read(e.dataTransfer?.files||null)}
    return (example:boolean)=>{
      demo=example
      if(demo){
        validate(c.demo,c);validate(c.prior,c)
        showPrior=false
      }
      render()
    }
  }
}
