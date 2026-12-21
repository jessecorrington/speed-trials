namespace Memory {
  type Study=Footprint.Study
  type Label=keyof typeof Footprint.fields
  const hints:Record<Label,string>={
    title:"Name the exact workload and endpoint",
    scope:"Owners, process boundary, exclusions",
    phase:"After which event? When did collection or release occur?",
    host:"CPU or GPU, RAM, OS, runtime, allocator",
    builds:"Base, candidate, compiler and options",
    instrument:"Counter, units, cadence and any instrumentation cost",
    workload:"Corpus, sizes, distribution, concurrency",
    order:"Pairing, warm-up, repetitions, host activity and interruptions",
    correctness:"Checks, failures and what still needs testing",
    control:"Counterexample and what happened there",
    competing:"How it was observed or why it remains unknown",
    limits:"What the evidence cannot establish"
  }
  export function runs(c:Context){
    const input=(k:Label)=>`<label>${e(Footprint.fields[k])}<input type="text" name="${k}" placeholder="${e(hints[k])}" maxlength="${k==="title"?110:640}" required></label>`
    const designs=options([["paired","Matched pairs"],["separate","Independent series"],["count","Single observation"]])
    const dropdown=(o:Record<string,string>)=>options(Object.keys(o).map(k=>[k,Footprint.name(k as keyof typeof Footprint.costs)]))
    return Page("Memory run log","Review byte observations, controls and competing costs locally. Export Markdown and charts.",
      `${title("Run log / Private","Compare memory observations.","Bring a fresh study or explore an archive. Keep each workload, build and machine separate. Files stay in this tab unless you choose to save a record in this browser.")}
      <div class="mem-jump"><a href="?study=example">Illustration · Keys</a><a href="?study=pgx">Archive · pgx</a><a href="?study=hiredis">Archive · hiredis</a></div>
      <section class="mem-import needs-js">
        <label>Open study or template<input type="file" id="log-file" accept=".json,application/json"></label>
        <p>Use a complete study or a blank template from <a href="../project.html?goal=memory">My project</a> up to 1 MiB. For scanner output use <a href="toolkit.html#scan">Toolkit</a>.</p>
        <button class="button primary" id="enter-study">Enter data</button>
      </section>
      <div id="study-status" role="status"></div>
      <div id="log-history" class="needs-js"></div>
      <details id="new-record" class="mem-fold needs-js">
        <summary>Build a local study from samples</summary>
        <p>Only use fresh observations from an authorized session. If the machine is busy, <a href="toolkit.html">prepare a plan</a> and wait. Include a competing metric or explain what remains unmeasured.</p>
        <form id="log-form" autocomplete="off">
          <div class="mem-grid">${input("title")}
            <label>Host status<select name="load">${options(Footprint.loads.map(x=>[x,x]))}</select></label>
            <label>Primary endpoint<select name="endpoint">${dropdown(Footprint.endpoints)}</select></label>
            <label>Primary design<select name="design">${designs}</select></label>
            <label>Competing cost<select name="cost"><option value="">Missing · explain below</option>${dropdown(Footprint.costs)}</select></label>
            <label>Cost design<select name="costDesign" disabled>${designs}</select></label>
            ${(Object.keys(hints) as Label[]).slice(1).map(input).join("")}
          </div>
          <label>Samples in CSV format<textarea name="observations" rows="6" required spellcheck="false">${Footprint.header}
</textarea></label>
          <p class="small">One row per observation on each build. Use <code>primary</code> or <code>competing_cost</code>, a positive sample ID and both values. Plain integer bytes or counts. Time accepts three decimals. Only warm heap deltas can be negative. Maximum 4,096 rows.</p>
          <div class="buttons"><button type="submit" class="button primary">Preview study →</button><button type="reset" class="text">Clear entry</button></div>
          <p id="form-message" role="status"></p>
        </form>
      </details>
      <section id="report" tabindex="-1" aria-label="Memory report">${reportBody(c.example)}</section>
      <noscript><p>Use the <a href="../downloads/memory.zip" download>toolkit</a> for offline comparisons or read both studies under <a href="patches.html">Patches</a>.</p></noscript>
      ${data("records",{example:c.example,...c.studies})}`)
  }
  function reportBody(s:Study){
    return `<div class="mem-rail"><div class="mem-line"><span class="eyebrow">${e(Footprint.origin(s))}</span>
       <button class="text needs-js" id="remember"${s.kind==="local"?"":" hidden"}>Save in this browser</button></div>
      <h2>${e(s.title)}</h2>
      <p class="mem-summary">${e(s.scope)} · ${e(s.phase)}</p>
      ${figure(s)}
      <div class="buttons needs-js"><button class="button primary" data-format="md">Markdown ↓</button><button class="button" data-format="png">PNG ↓</button>
       <button class="button" data-format="svg">SVG ↓</button><button class="button" data-format="json">Study JSON ↓</button><button class="button" data-format="csv">Samples CSV ↓</button></div>
      <p class="mem-dim">Charts show each endpoint on its own scale. Send the method and raw observations with the chart. CSV contains numbers and roles only.</p>
      <p id="export-status" role="status"></p></div>
      <div class="mem-review"><h3>Read the comparison</h3>
        <p>Median [minimum, maximum] for each side. ${e(Footprint.interpretation(s))}</p>
        ${observations(s)}
        <p>${e(s.competing)}</p><p>${e(s.limits)}</p>
      </div>
      <details class="mem-fold"><summary>Machine, method and raw data</summary>
        <dl>${(Object.keys(Footprint.fields) as Label[]).slice(1).map(k=>`<dt>${e(Footprint.fields[k])}</dt><dd>${e(s[k])}</dd>`).join("")}</dl><pre>${e(Footprint.toCsv(s))}</pre>
      </details>
      <details class="mem-fold"><summary>GitHub Markdown preview</summary>
        <p>Review host identifiers, paths, and data rights before sharing. Keep the evidence type and limitations visible. Nothing is submitted automatically.</p>
        <textarea id="markdown" spellcheck="false" aria-label="Markdown for review" readonly rows="15">${e(Footprint.markdown(s))}</textarea>
        <button class="button needs-js" id="copy-md">Copy Markdown</button> <span role="status" id="copy-status"></span>
      </details>
      <div class="mem-tail"><a href="methods.html">Choose a measurement →</a><a href="patches.html">Review original patches →</a>
      <a href="../downloads/memory.zip" download>Get the offline reporter ↓</a></div>`
  }
  async function chartPNG(s:Study){
    const img=new Image()
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(Footprint.graphic(s))
    await img.decode()
    const canvas=document.createElement("canvas")
    canvas.width=img.naturalWidth*2;canvas.height=img.naturalHeight*2
    canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height)
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"))
    if(!blob)throw Error("Failed to create the PNG.")
    return blob
  }
  export function bindRuns(){
    const records=embedded<Record<string,Study>>("records")
    const root=get("#report"),status=get("#study-status"),history=get("#log-history"),create=get<HTMLDetailsElement>("#new-record")
    const input=get<HTMLInputElement>("#log-file"),form=get<HTMLFormElement>("#log-form")
    const local=()=>{for(const a of all(".mem-jump a"))a.removeAttribute("aria-current")}
    let generation=0,editing=false
    let baselineOnly=""
    const saved=localRead<unknown>("history.v1",[])
    const studies:Study[]=[]
    if(Array.isArray(saved))for(const record of saved.slice(0,12)){
      try{const valid=Footprint.validate(record);if(valid.kind==="local")studies.push(valid)}catch{/* Ignore malformed browser storage. */}
    }
    function list(){
      history.hidden=!studies.length
      history.innerHTML=`<h3>Saved on this browser</h3>${studies.map((s,i)=>`<div><button class="text" data-open="${i}">${e(s.title)}</button><button class="text" aria-label="Forget ${e(s.title)}" data-forget="${i}">Forget</button></div>`).join("")}`
      all("[data-open]",history).forEach((btn,i)=>btn.onclick=()=>{
        generation++;local();status.textContent="";create.open=false;show(studies[i],true)
      })
      all("[data-forget]",history).forEach((btn,i)=>btn.onclick=()=>{
        const next=studies.filter((_,j)=>i!==j)
        if(localWrite("history.v1",next)){studies.splice(i,1);list();status.textContent="Removed the saved copy. A displayed report stays in this tab."}
        else status.textContent="Storage unavailable. Could not remove the saved copy."
      })
    }
    function show(study:Study,move=false){
      const s=Footprint.validate(study)
      root.innerHTML=reportBody(s);root.hidden=false
      const msg=get("#export-status")
      get("#copy-md").onclick=()=>copy(get("#markdown"),get("#copy-status"))
      get("#remember").onclick=()=>{
        if(s.kind!=="local")return
        if(studies.some(row=>JSON.stringify(row)===JSON.stringify(s))){msg.textContent="This exact record is already saved.";return}
        if(studies.length>=12){msg.textContent="12 records saved. Export one as JSON and forget it to make room.";return}
        if(!localWrite("history.v1",[s,...studies])){msg.textContent="Browser storage unavailable or full. Download Study JSON instead.";return}
        studies.unshift(s);list();msg.textContent="Saved locally on this browser. Use Study JSON for a portable copy."
      }
      for(const btn of all("[data-format]",root))btn.onclick=async()=>{
        const format=btn.dataset.format!,name="memory_"+s.kind+"_"+s.endpoint+"."+format
        try{
          if(format==="md")save(name,Footprint.markdown(s),"text/markdown")
          if(format==="png")save(name,await chartPNG(s))
          if(format==="svg")save(name,Footprint.graphic(s),"image/svg+xml")
          if(format==="json")save(name,JSON.stringify(s,null,2)+"\n","application/json")
          if(format==="csv")save(name,Footprint.toCsv(s),"text/csv")
          msg.textContent="Download requested · "+name
        }catch{msg.textContent="Could not export this format in this browser. Try SVG or Study JSON."}
      }
      if(move){root.focus({preventScroll:true});root.scrollIntoView()}
    }
    const query=new URLSearchParams(location.search).get("study")||""
    const selected=Footprint.own(records,query)?query:"example"
    for(const a of all<HTMLAnchorElement>(".mem-jump a"))if(a.search==="?study="+selected)a.setAttribute("aria-current","true")
    list();show(records[selected])
    input.onchange=async()=>{
      const token=++generation,f=input.files?.[0]
      input.value=""
      status.textContent=""
      if(!f)return
      local();root.hidden=true
      try{
        if(f.size>1024*1024)throw Error("This file exceeds 1 MiB.")
        const raw=JSON.parse((await f.text()).replace(/^\uFEFF/,""))
        if(token!==generation)return
        if(Array.isArray(raw?.samples)&&!raw.samples.length){
          const template=Footprint.readTemplate(raw)
          if(editing)throw Error("Your current entry is unchanged. Use Clear entry before loading another template.")
          for(const key of [...Object.keys(Footprint.fields),"endpoint","design","cost","costDesign","load"]){
            const el=form.elements.namedItem(key) as HTMLInputElement|HTMLSelectElement
            el.value=key==="costDesign"&&!template.cost?"paired":String(template[key as keyof Study])
          }
          baselineOnly=template.builds.startsWith("Baseline · ")?template.builds:""
          get<HTMLTextAreaElement>("[name=observations]",form).value=Footprint.header+"\n"
          sync();create.open=true;editing=true;message.textContent=""
          status.textContent="Template only. Complete both builds, the control outcome, conditions and samples. No result has been recorded."
          return
        }
        const s=Footprint.readStudy(raw,Object.values(records))
        create.open=false
        show(s,true);status.textContent="Opened in this tab only."
      }catch(err){
        if(token===generation)status.textContent=err instanceof SyntaxError?"Invalid JSON. Choose a complete study file.":err instanceof Error?err.message:"Failed to open this file."
      }
    }
    get("#enter-study").onclick=()=>{generation++;create.open=true;get<HTMLInputElement>("[name=title]",form).focus()}
    const cost=get<HTMLSelectElement>("[name=cost]",form),costDesign=get<HTMLSelectElement>("[name=costDesign]",form)
    const sync=()=>{costDesign.disabled=!cost.value}
    cost.onchange=sync;sync()
    const message=get("#form-message")
    form.oninput=()=>{generation++;editing=true}
    form.onreset=()=>{generation++;editing=false;baselineOnly="";message.textContent=status.textContent="";setTimeout(sync,0)}
    form.onsubmit=ev=>{
      ev.preventDefault();generation++
      const values=Object.fromEntries(new FormData(form))
      message.textContent="";status.textContent=""
      try{
        const {observations,...fields}=values
        if(baselineOnly&&String(fields.builds).trim()===baselineOnly)throw Error("Add the candidate version and build settings alongside the baseline.")
        const study=Footprint.validate({...fields,format:Footprint.format,kind:"local",costDesign:cost.value?costDesign.value:"",samples:Footprint.parseCsv(String(observations))})
        local();create.open=false;show(study,true)
      }catch(error){root.hidden=true;message.textContent=error instanceof Error?error.message:"Invalid input."}
    }
  }
}
