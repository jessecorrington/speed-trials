namespace Scan {
  export const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
  export const field=(id:string)=>get<HTMLInputElement>(id)
  export const escape=(value:unknown)=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!))
  export const problem=(error:unknown)=>error instanceof Error?error.message:"Could not read this file."
  export const titleCase=(text:string)=>text[0].toUpperCase()+text.slice(1)
  export const count=(n:number,label:string)=>n+" "+label+(n===1?"":"s")
  export function save(name:string,text:string|Blob){
    const file=typeof text==="string"?new Blob([text],{type:name.endsWith(".json")?"application/json":"text/markdown;charset=utf-8"}):text
    const a=document.createElement("a")
    a.href=URL.createObjectURL(file)
    a.download=name
    document.body.append(a)
    a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  export function copyControl(button:HTMLButtonElement,area:HTMLTextAreaElement,status:HTMLElement,read:HTMLButtonElement){
    let version=0
    read.onclick=()=>{
      area.hidden=!area.hidden
      read.setAttribute("aria-expanded",String(!area.hidden))
      read.textContent=area.hidden?"Read the prompt":"Hide prompt"
    }
    const refresh=(text:string,label:string,help:string,success:string)=>{
      const tick=++version
      area.value=text
      status.textContent=help
      button.textContent=label
      button.disabled=!text
      button.removeAttribute("data-done")
      button.onclick=async()=>{
        if(!text)return
        try{
          await navigator.clipboard.writeText(text)
          if(tick!==version||!button.isConnected)return
          button.textContent="Copied ✓"
          button.setAttribute("data-done","")
          status.textContent=success
        }catch{
          if(tick!==version||!button.isConnected)return
          if(area.hidden)read.click()
          area.focus()
          area.select()
          button.textContent=label
          button.removeAttribute("data-done")
          status.textContent="Prompt selected. Use ⌘C or Ctrl+C, then paste into your agent."
        }
      }
    }
    return refresh
  }
  const shapes:Record<Mode,string>={
    current:'<rect x="3" y="4" width="18" height="15" rx="2"/><path d="M3 9h18M7 13l2 2-2 2m5 0h4"/>',
    github:'<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><path d="M6 8v8m12-8c0 7-12 2-12 8"/>',
    folders:'<path d="M3 7h7l2 3h9v9H3zM6 4h6l2 3h6"/>',
    queue:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
    changes:'<path d="M6 8v9m6-11h4a3 3 0 013 3v8m-7-11 3-3m-3 3 3 3"/><circle cx="6" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/>'
  }
  function graphic(n:number,goals:Goal[]){
    const left=[0,1,2].map((i)=>{
      const on=n>i
      return `<g transform="translate(${i*7} ${17-i*7})"><path d="M0 12V4q0-4 4-4h19l7 7h25q4 0 4 4v33q0 4-4 4H4q-4 0-4-4z" fill="${on?"#295762":"#163643"}" stroke="${on?"#a0eaca":"#42626a"}"/><path d="m18 23-6 5 6 5m20-10 6 5-6 5m-7-13-5 16" stroke="#a4f1d2" stroke-width="2"/></g>`
    }).reverse().join("")
    return `<svg viewBox="0 0 324 82" fill="none" xmlns="http://www.w3.org/2000/svg">
      <g transform="translate(2 9)">${left}</g>
      <path d="M66 38H112l17-18h36M66 44H112l17 18h36M172 20h20l18 18h48M172 62h20l18-18h48" stroke="#6d969d" stroke-dasharray="3 3"/>
      <path d="M250 32l8 6-8 6" stroke="#9abbbd" stroke-width="2"/>
      <g stroke-width="1.5"><g stroke="${goals.includes("speed")?"#a4f1d2":"#597581"}"><circle cx="161" cy="20" r="17" fill="#183946"/><path d="M150 24a11 11 0 0 1 22 0m-11 0 5-9"/></g>
      <g stroke="${goals.includes("memory")?"#d3baff":"#597581"}"><circle cx="161" cy="62" r="17" fill="#183946"/><path d="m150 59 11-6 11 6-11 6zm0 4 11 6 11-6m-22 4 11 6 11-6"/></g></g>
      <g transform="translate(265 10)"><path d="M0 0h34l15 14v48H0z" fill="#1d404a" stroke="#fbfcf6"/><path d="M34 0v14h15" stroke="white"/>
      <path d="M10 22h19" stroke="#ff996b" stroke-width="4"/><path d="M10 32h29M10 40h23M10 48h12" stroke="#a4f1d2" stroke-width="3"/></g></svg>`
  }
  export function mount(c:Config){
    const builder=get("builder")
    // WebKit may navigate to local files instead of downloading them. Use
    // in-page data only for the double-click edition, preserving real links.
    if(c.kit){
      const kit=c.kit
      for(const link of document.querySelectorAll<HTMLAnchorElement>("a[download]")){
        const name=link.getAttribute("href")!.split("/").pop()!
        if(!["scan.zip","scan_example.json","scan.schema.json"].includes(name))continue
        link.onclick=event=>{
          event.preventDefault()
          if(name==="scan.zip")save(name,new Blob([Uint8Array.from(atob(kit),c=>c.charCodeAt(0))],{type:"application/zip"}))
          else save(name,JSON.stringify(name==="scan_example.json"?c.demo:c.schema,null,2)+"\n")
        }
      }
    }
    const params=new URLSearchParams(location.search)
    const byId=(id:string)=>c.libraries.find(p=>p.id===id)
    const topic=(key:string)=>c.topics.find(t=>t.key===key)
    const queue=new Set<string>()
    const picker=get<HTMLSelectElement>("catalog-list")
    const tracks:Goal[]=["speed","memory"]
    const fromStore=(goal:Goal)=>{
      try{
        const ids=JSON.parse(localStorage.getItem(goal==="speed"?"speed-trials.library-queue.v1":"speed-trials.memory.shortlist.v1")||"[]")
        return Array.isArray(ids)?c.libraries.filter(p=>ids.includes(p.id)).map(p=>p.id):[]
      }catch{return []}
    }
    const qmsg=get("queue-status")
    const status=get("copy-status")
    // Keep focus order aligned with the narrow layout, including the prompt preview.
    const media=matchMedia("(max-width:900px)")
    const action=get("handoff").querySelector<HTMLElement>(".s-dark")!
    function position(){
      if(media.matches)get("target").after(action)
      else get("handoff").prepend(action)
    }
    media.addEventListener("change",position)
    position()
    const read=get<HTMLButtonElement>("preview-scan")
    const area=get<HTMLTextAreaElement>("scan-preview")
    const copy=copyControl(get("copy-scan"),area,status,read)
    const chosen=(who:string)=>builder.querySelector<HTMLInputElement>('input[name="'+who+'"]:checked')!.value
    const pick=(who:string,v:string)=>{builder.querySelector<HTMLInputElement>('input[name="'+who+'"][value="'+v+'"]')!.checked=true}
    const set=(id:string,value:string)=>{field(id).value=value}
    const show=(id:string,value:boolean)=>{get(id).hidden=!value}
    const msg=(id:string,value:string)=>{get(id).textContent=value}
    const mark=(name:string,id:string,value:string,active:boolean,icon="")=>`<label><input type="radio" name="${name}" value="${id}" ${active?"checked":""}><span>${icon}${escape(value)}</span></label>`
    get("source-options").innerHTML=(Object.keys(modeName) as Mode[]).map(key=>
      mark("source",key,({current:"My project",github:"GitHub",folders:"Folders",queue:"Queue",changes:"PR / diff"})[key],key==="current",
        `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shapes[key]}</svg>`)).join("")
    picker.innerHTML=c.libraries.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${p.id}">${escape(p.name+" · "+p.repo)}</option>`).join("")
    const topicList=get("topic-list")
    topicList.innerHTML=tracks.map(goal=>`<div data-goal="${goal}"><b>${titleCase(goal)}</b>${c.topics.filter(t=>t.key.startsWith(goal+"/")).map(t=>
      `<label title="${escape(t.look)}"><input type="checkbox" value="${t.key}"><span>${escape(t.name)}</span></label>`).join("")}</div>`).join("")
    const boxes=[...topicList.querySelectorAll<HTMLInputElement>("input")]
    const selected=()=>boxes.filter(box=>box.checked).map(box=>box.value)
    const chips=get("topic-chips")
    chips.onclick=e=>{
      const button=(e.target as Element).closest<HTMLButtonElement>("button")
      if(!button)return
      boxes.find(b=>b.value===button.value)!.checked=false
      update()
      ;(chips.querySelector("button")||field("topic-search")).focus()
    }
    const subtitles=tracks.map(g=>field(g).closest("label")!.querySelector("small")!)
    const fullGoal=subtitles.map(e=>e.textContent)
    const search=()=>{
      const term=field("topic-search").value.trim().toLowerCase()
      let hits=0
      for(const div of topicList.querySelectorAll<HTMLElement>("[data-goal]")){
        const enabled=field(div.dataset.goal!).checked
        let some=false
        for(const box of div.querySelectorAll<HTMLInputElement>("input")){
          const t=topic(box.value)!
          const match=enabled&&(!term||[t.name,t.group,t.key,t.look].join(" ").toLowerCase().includes(term))
          box.parentElement!.hidden=!match
          if(!enabled)box.checked=false
          if(match){hits++;some=true}
        }
        div.hidden=!some
      }
      show("empty-topic",!hits)
    }
    function update(){
      const mode=chosen("source") as Mode
      const changePR=chosen("diff-type")==="public"
      const remote=mode==="github"||mode==="queue"||(mode==="changes"&&changePR)
      builder.querySelectorAll<HTMLElement>("[data-pane]").forEach(e=>e.hidden=e.dataset.pane!==mode)
      show("public-example",!field("public-list").value.trim())
      show("local-diff",!changePR);show("public-diff",changePR)
      show("known-targets",false)
      search()
      const filter=selected()
      const goals=tracks.filter(goal=>field(goal).checked&&(!filter.length||filter.some(t=>t.startsWith(goal+"/"))))
      tracks.forEach((goal,i)=>{
        const excluded=field(goal).checked&&!goals.includes(goal)
        field(goal).closest("label")!.toggleAttribute("data-excluded",excluded)
        subtitles[i].textContent=excluded?"Outside selected techniques":fullGoal[i]
      })
      chips.hidden=!filter.length
      chips.innerHTML=filter.map(key=>{
        const t=topic(key)!
        return `<button value="${key}" data-goal="${key.split("/")[0]}" aria-label="Remove ${escape(t.name)}">${escape(t.name)} ×</button>`
      }).join("")
      const depth=chosen("depth") as Depth
      msg("topic-title",filter.length?count(filter.length,"technique")+" selected · "+goals.map(titleCase).join(" + "):"Choose specific techniques")
      msg("depth-hint",depthText[depth])
      let targets:Target[]=[],body="",warning=""
      const base=field("base").value
      try{
        switch(mode){
          case "current": targets=[{id:"current",label:"Open project"}];break
          case "github":targets=gitTargets(field("public-list").value,c);break
          case "queue":targets=gitTargets([...queue].map(id=>byId(id)!.repo).join("\n"),c);break
          case "folders":targets=localTargets(field("local-list").value);break
          case "changes":targets=changePR?gitTargets(field("pr").value,c,true):[{id:"diff",label:validBase(base)?"Branch comparison":"Uncommitted changes"}];break
        }
        const indexed=targets.filter(t=>t.lib)
        if(indexed.length&&mode!=="changes"){
          show("known-targets",true)
          msg("known-targets",indexed.length+(indexed.length===1?" catalog match":" catalog matches")+
            " · "+(filter.length?"Using your technique selection.":"Includes project-specific questions and guard cases."))
        }
        body=buildPrompt({mode,targets,goals,depth,selected:filter,base:base.trim(),workload:field("workload").value,
          scope:field("boundary").value,profile:field("profile").checked},c)
      }catch(e){warning=mode==="queue"&&!queue.size?"Add a library or restore your saved queue.":problem(e)}
      const name=targets.length===1?targets[0].label:targets.length?count(targets.length,mode==="folders"?"folder":"project"):modeName[mode]
      msg("destination",name)
      action.dataset.source=mode
      msg("coverage",[goals.map(titleCase).join(" + "),titleCase(depth),filter.length?count(filter.length,"technique"):""].filter(Boolean).join(" · "))
      get("flow").innerHTML=graphic(targets.length,goals)
      const own="Paste into Codex or Claude Code with "+(mode==="folders"?"the parent folder":"your project")+" open."
      const next=remote?"Paste into Codex or Claude Code in a fresh folder with public GitHub access.":own
      msg("agent-note",remote?"Your agent may fetch the named public code. It checks the source without running it.":"Your agent reads local source and returns a prioritized report. No edits or benchmarks.")
      show("scan-error",!!warning)
      msg("scan-error",warning)
      show("preview-scan",!!body);show("save-scan",!!body)
      show("scan-preview",!!body&&read.getAttribute("aria-expanded")==="true")
      copy(body,"Copy scan prompt",body?(body.length>18000?"Large prompt. Save Markdown and attach it if your agent limits long messages.":next):"","Copied. "+next)
      get("save-scan").onclick=()=>{if(body)save("scan_prompt.md",body)}
    }
    function queueRows(){
      const rows=[...queue].map(id=>byId(id)!)
      get("queue-list").innerHTML=rows.map(l=>`<div><span>${escape(l.repo)}${l.note?`<small>${escape(l.note)}</small>`:""}</span>
        <button type="button" data-remove="${l.id}" aria-label="Remove ${escape(l.name)}">×</button></div>`).join("")
      for(const option of picker.options)option.disabled=queue.has(option.value)
      if(picker.selectedOptions[0]?.disabled)picker.value=[...picker.options].find(o=>!o.disabled)?.value||""
      get<HTMLButtonElement>("add-library").disabled=queue.size===c.libraries.length
      update()
    }
    function add(ids:string[],suffix=""){
      const before=queue.size
      for(const id of ids)if(byId(id))queue.add(id)
      qmsg.textContent=(ids.length?`Added ${queue.size-before}. ${count(queue.size,"project")} selected.`:
        "No saved projects found. Export a list from Libraries and import it here.")+suffix
      queueRows()
    }
    get("queue-list").onclick=e=>{
      const button=(e.target as Element).closest<HTMLButtonElement>("button[data-remove]")
      if(!button)return
      const i=[...queue].indexOf(button.dataset.remove!)
      queue.delete(button.dataset.remove!)
      qmsg.textContent=count(queue.size,"project")+" selected."
      queueRows()
      const actions=get("queue-list").querySelectorAll<HTMLButtonElement>("button")
      ;(actions[i]||actions[i-1]||picker).focus()
    }
    get("add-library").onclick=()=>add([picker.value])
    for(const g of tracks)get("read-"+g).onclick=()=>add(fromStore(g))
    get("clear-queue").onclick=()=>{queue.clear();qmsg.textContent="Selection cleared.";queueRows()}
    const file=field("queue-file")
    let importId=0
    file.onchange=async()=>{
      const f=file.files?.[0];file.value=""
      if(!f)return
      const token=++importId
      try{
        const {ids,missing}=await readQueue(f,id=>!!byId(id))
        if(token===importId)add(ids,missing?" Skipped "+missing+" unknown IDs.":"")
      }catch(e){if(token===importId)qmsg.textContent=problem(e)}
    }
    get("restore").onclick=()=>file.click()
    get("public-example").onclick=()=>{
      set("public-list","redis/hiredis\ngo-chi/chi\njackc/pgx");update()
    }
    get("all-topics").onclick=()=>{for(const box of boxes)box.checked=false;set("topic-search","");update()}
    builder.addEventListener("input",e=>{
      if(e.target===field("topic-search")){search();return}
      if(e.target!==area&&e.target!==file&&e.target!==picker)update()
    })
    get("reset-builder").onclick=()=>{
      ++importId
      pick("source","current");pick("depth","standard");pick("diff-type","local")
      for(const id of ["public-list","local-list","base","pr","workload","boundary","topic-search"])set(id,"")
      for(const g of tracks)field(g).checked=true
      field("profile").checked=false
      for(const box of boxes)box.checked=false
      queue.clear();qmsg.textContent=""
      for(const d of builder.querySelectorAll("details"))d.open=false
      if(!area.hidden)read.click()
      queueRows()
      builder.querySelector<HTMLInputElement>('input[name="source"]')!.focus()
    }
    const tech=topic(params.get("tech")||"")
    const goal=tech?tech.key.split("/")[0]:params.get("goal")
    if(goal==="speed"||goal==="memory")for(const g of tracks)field(g).checked=g===goal
    if(tech){
      boxes.find(b=>b.value===tech.key)!.checked=true
      if(params.get("depth")==="deep")pick("depth","deep")
    }
    const lib=byId(params.get("library")||"")
    if(lib){pick("source","github");set("public-list",lib.repo)}
    const saved=location.hash.match(/^#queue=([a-z0-9,-]+)$/)
    if(saved){
      pick("source","queue")
      add(saved[1].split(",").filter(id=>!!byId(id)))
      try{history.replaceState(null,"",location.pathname+location.search+"#scan")}catch{}
    }
    const view=viewer(c)
    function route(focus:boolean){
      const report=location.hash==="#report"||location.hash==="#example"
      show("builder",!report);show("reports",report)
      const active=report?"report-tab":"new-tab"
      for(const id of ["new-tab","report-tab"]){
        if(active===id)get(id).setAttribute("aria-current","page")
        else get(id).removeAttribute("aria-current")
      }
      if(report)view(location.hash==="#example")
      document.title=(report?"Scan reports":"Scan a repository")+" · Speed Trials"
      if(location.hash==="#strategy"){
        const strategy=get<HTMLDetailsElement>("strategy")
        strategy.open=true
        strategy.querySelector("summary")!.focus({preventScroll:true})
        strategy.scrollIntoView({block:"nearest"})
      }else if(focus){get("main").focus({preventScroll:true});window.scrollTo(0,0)}
    }
    window.addEventListener("hashchange",()=>route(true))
    queueRows();route(false)
  }
}
