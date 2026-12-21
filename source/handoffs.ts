// Static, local-first paths from a finding to a reproducible patch or a new scan.
type ResultSeries={
  case:string,unit:string,method:"count"|"paired"|"separate",n:number,base:number,change:number,
  base_span:[number,number],change_span:[number,number],median_difference?:number,lower?:number
}
type ResearchKit={
  id:string,name:string,repo:string,branch:string,base:string,tip:string,date:string,route_label:string,
  title:string,path:"patch"|"discuss"|"coordinate",label:string,pitch:string,point:string,first:string,
  hit:string,miss:string,cost:string,guard:string,invariant:string,primary:string,machine:string,dataset:string,
  verified:string,next:string,agent:string,contribute:string,chart:string,draft:string,sha256:string,file:string,samples:string,topic:string,report_example:boolean,
  diff:Record<string,string>,paths:string[],summary:ResultSeries[],evidence_html:string,bench_path?:string,related:[string,string][],
  pinned:string,upstream:string,work:string,pulls:string,tracker:string,guide_url:string
}
type PickupDirectory={
  kits:ResearchKit[],scans:Record<string,string>,own:string,start:string,current:string,disclosure:string,toolkit_sha256:string
}
function kitFor(id:string){
  return DATA.pickups.kits.find(k=>k.id===id)
}
function kitLabel(k:ResearchKit){
  return `<span class="routebadge ${k.path}">${e(k.route_label)}</span>`
}
function outToAgent(file:string,checksum:string,brief:string){
  const link=/^https?:$/.test(location.protocol)?new URL("downloads/"+file,location.href).href:null
  const locationHint=link?`[Download ${file}](${link})`:`Use the attached ${file}. If unavailable, continue with a text-only review.`
  return brief+"\n"+locationHint+"\n\nSHA-256 · `"+checksum+"`\n"
}
function starterPrompt(){
  const guide=/^https?:$/.test(location.protocol)?new URL("llms.txt",location.href).href:
    "docs/llms.txt in the local Speed Trials checkout (llms.txt in the static site folder)"
  return `Start at ${guide} and read the hiredis brief. If you cannot access it, ask me to attach the hiredis Markdown brief. Explain the change, quantify the benefit and competing cost, and pick one test that could change your conclusion. Distinguish archived observations from your own checks. Use only the supplied text. Do not run code, change files or post anything.`
}
function briefControls(body:string,filename:string,label:string,primary=false,title="Read the brief"){
  return `<div class="agenttools">
    <div class="buttons"><button type="button" class="button${primary?" primary":""}" data-brief>${e(label)} <span aria-hidden="true">⧉</span></button>
    <button type="button" class="text" data-brief-file="${e(filename)}">Save Markdown ↓</button></div>
    <details><summary>${e(title)}</summary><textarea aria-label="${e(title)}" readonly spellcheck="false" rows="9">${e(body)}</textarea></details>
  </div>`
}
async function copyBrief(button:HTMLButtonElement){
  const area=button.closest(".agenttools")!.querySelector("textarea")!
  try{
    await navigator.clipboard.writeText(area.value)
    say(button.id==="copy-start"?"Starter prompt copied.":/^https?:$/.test(location.protocol)?"Brief copied with download link and checksum.":"Brief copied. Give your agent the matching local files.")
  }catch{
    area.closest("details")!.open=true
    area.focus()
    area.select()
    say("Text selected. Use your browser’s Copy command.")
  }
}
document.addEventListener("click",event=>{
  const button=(event.target as Element).closest<HTMLButtonElement>("button")
  if(!button)return
  if(button.hasAttribute("data-brief"))void copyBrief(button)
  if(button.dataset.briefFile){
    const contents=button.closest(".agenttools")!.querySelector("textarea")!.value
    save(button.dataset.briefFile,contents,"text/markdown;charset=utf-8")
  }
  if(button.hasAttribute("data-suggest"))save("suggestion.md",DATA.suggestion,"text/markdown;charset=utf-8")
})
function suggestionBox(){
  return `<div class="invite publicdraft"><div><h3>Suggest a library</h3>
   <p>Share a source link, a caller and a case that might get worse. The template stays on your device.
    ${DATA.repo?referenceLink(DATA.repo+"/issues","Review existing suggestions"):"Use the project’s issue tracker when available."}</p></div>
    <button class="button" type="button" data-suggest>Get the template <span>↓</span></button></div>`
}
function scanSection(l?:IndexedLibrary){
  const brief=l?DATA.pickups.scans[l.id]:DATA.pickups.own
  return `<section class="scanagent">
    <h3>${l?"Ask an agent to investigate":"Scan a project with your agent"}</h3>
    <p>${l?"This brief covers the proposed experiment above. ":""}Give the agent a local checkout, the toolkit and this brief. It starts with a read-only review. Automatic checks cover Go. For other languages, start with the technique guide.</p>
    ${briefControls(outToAgent("toolkit.zip",DATA.pickups.toolkit_sha256,brief),"scan_"+(l?.id||"project")+".md","Copy scan brief")}
  </section>`
}
function kitReference(k:ResearchKit){
  return `<section class="kitreference"><div class="eyebrow">Existing work &nbsp; / &nbsp; ${e(k.route_label)}</div>
    <h2>${e(k.title)}</h2><p>${e(k.point)}</p>
    <a href="#pickup/${k.id}">Inspect the patch and evidence →</a></section>`
}
function board(){
  const kits=DATA.pickups.kits
  main.innerHTML=`<section class="indexhead kithead"><div>
    <p class="eyebrow">Patch library &nbsp; / &nbsp; ${kits.length} investigations</p>
    <h1>Pick up an experiment</h1>
    <p>Inspect a real diff, check the evidence and decide whether to take it upstream. You can start without a fork.</p></div>
    <div class="whyindex agenttools"><strong>Working with an agent?</strong>
    <p>Try a read-only review of <a href="patches/hiredis.md">hiredis</a>. See what improves, what costs more and what still needs testing.</p>
    <div class="whyactions"><button class="text" id="copy-start" data-brief>Copy starter prompt</button><a href="llms.txt">All briefs →</a><button class="text" data-get="pickups.json">JSON ↓</button></div>
    <details><summary>Read the prompt</summary><textarea aria-label="Starter prompt" readonly rows="7">${e(starterPrompt())}</textarea></details></div></section>
    <div class="kitlist">${kits.map((k,i)=>`<a class="kitrow" href="#pickup/${k.id}">
      <div class="kitproject"><span>${fill(i+1)}</span><strong>${e(k.name)}</strong></div>
      <div><h2>${e(k.title)}</h2><p>${e(k.point)}</p></div>
      ${kitLabel(k)}<span class="arrow" aria-hidden="true">→</span></a>`).join("")}</div>
    <p class="small kitcaption">Each ZIP includes a pinned patch, checks, observations and a local draft. Historical Mac timings are exploratory. Inclusion does not imply endorsement.</p>
    <div class="invite"><div><h3>Start with a different question</h3><p>Pick one of ${DATA.directory.libraries.length} libraries or run the toolkit on your own code.</p></div><div class="buttons">${go("libraries","Browse libraries")}<a class="button" href="project.html">My project →</a></div></div>
    ${suggestionBox()}`
}
function displayValue(n:number){
  return n.toLocaleString("en-US",{maximumFractionDigits:3})
}
function kitCard(k:ResearchKit){
  const two=[k.hit,k.miss].map(key=>k.summary.find(s=>s.case===key)!)
  return `<aside class="twocases"><div class="eyebrow">Archived evidence</div>
   ${two.map(s=>`<section><h3>${e(s.case)}</h3><div class="pairnumbers">${displayValue(s.base)} <i>→</i> ${displayValue(s.change)}</div><p>${e(s.unit)} · ${s.method==="count"?"single observation":"medians, "+s.n+" per side"}</p></section>`).join("")}
   <p>Baseline → candidate. Timings are exploratory.</p></aside>`
}
function patchReader(k:ResearchKit){
  return Object.entries(k.diff).map(([file,patch],i)=>{
    const lines=patch.trimEnd().split("\n")
    const count=(sign:string)=>lines.filter(s=>s.startsWith(sign)&&!s.startsWith(sign.repeat(3)+" ")).length
    const styled=lines.map(s=>{
      const key=s.startsWith("+")?"addition":s.startsWith("-")?"removal":s.startsWith("@@")?"hunk":""
      return key?`<span class="${key}">${e(s)}</span>`:e(s)
    }).join("\n")
    return `<details class="patchread" ${lines.length<20?"open":""}>
       <summary>${fill(i+1)} &nbsp; ${e(file)} <small>+${count("+")} &nbsp; −${count("-")}</small></summary>
       <pre tabindex="0"><code>${styled}</code></pre>
       <button type="button" class="text" data-patch="${e(file)}">Save ${e(file)} ↓</button></details>`
  }).join("")
}

function comparison(k:ResearchKit){
  const ready=k.path==="patch"?"I reviewed and tested my own fork against the current base.":k.path==="coordinate"?
    "I checked ownership, coordinated with the project and tested my fork.":"The project invited code after discussion and I tested my fork."
  return `<details class="comparebox"><summary>Open a GitHub comparison after review</summary>
    <p>Only continue if the project welcomes a patch. In a fresh checkout, review the current diff and commit only intended files.
    ${k.bench_path?`Keep <code>${e(k.bench_path)}</code> in a separate first commit. See the included README.`:""}
    Follow the project’s fork and CI rules. Push the reviewed branch to your own fork.</p>
    <p>${referenceLink(k.upstream,"Upstream project")} · ${referenceLink("https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork","Fork instructions")}</p>
    <p class="small">For a same-name fork of <code>${e(k.repo)}</code>, enter the owner and branch you already pushed. The base is <code>${e(k.branch)}</code>. The ZIP’s README includes the Git steps. For renamed forks, use GitHub’s branch selectors.</p>
    <div class="comparefields"><label>Fork owner<input id="fork-owner" autocomplete="off" placeholder="your-login" maxlength="39"></label>
     <label>Branch on your fork<input id="fork-branch" autocomplete="off" placeholder="trial-${e(k.id)}" maxlength="180"></label></div>
    <label class="confirmdiff"><input type="checkbox" id="fork-ready">${ready}</label>
    <div id="compare-link" aria-live="polite"></div>
    <p class="small">Only the comparison and suggested title go into the link. Check the diff, paste your edited text and choose a draft on GitHub. Nothing here creates a fork, issue or pull request.</p></details>`
}
function bindComparison(k:ResearchKit){
  const login=el<HTMLInputElement>("fork-owner"),branch=el<HTMLInputElement>("fork-branch")
  const ready=el<HTMLInputElement>("fork-ready"),target=el("compare-link")
  function update(){
    const owner=login.value.trim(),ref=branch.value.trim()
    target.textContent=""
    if(!owner||!ref)return
    if(!/^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(owner)||owner.includes("--")||
       owner.toLowerCase()===k.repo.split("/")[0].toLowerCase()){
      target.textContent="Enter the GitHub username or organization that owns your fork."
      return
    }
    if(ref.length>180||ref.includes("..")||ref==="HEAD"||ref.split("/").some(s=>
        !/^[a-z0-9_][a-z0-9._-]*$/i.test(s)||s.endsWith(".")||s.endsWith(".lock"))){
      target.textContent="Use a short branch such as trial-"+k.id+". For other names, use GitHub directly."
      return
    }
    if(ready.checked){
      const query=new URLSearchParams({quick_pull:"1",title:k.title})
      const url=k.upstream+"/compare/"+k.branch+"..."+owner+":"+ref+"?"+query
      target.innerHTML=referenceLink(url,"Review the comparison on GitHub")
    }
  }
  for(const field of [login,branch,ready])field.oninput=update
  update()
}
function pickupPage(k:ResearchKit){
  const d=DATA.pickups
  const label=k.path==="patch"?"PR":k.path==="discuss"?"discussion":"coordination"
  const sources=[[ "Project guidance",k.guide_url ],["Search issues",k.work],["Search PRs",k.pulls],...k.related]
  const changed=k.tip!==k.base
  const checked=referenceLink(k.upstream+"/tree/"+k.tip,k.tip.slice(0,10))
  main.innerHTML=`<a class="backlink" href="#pickups">← All patches</a>
    <header class="kitintro"><div><div class="metas"><span class="eyebrow">${e(k.name)}</span>${kitLabel(k)}</div>
     <h1>${e(k.title)}</h1><p class="lede">${e(k.pitch)}</p>
     <div class="buttons"><button type="button" class="button primary" id="kit-continue">Copy contribution prompt <span aria-hidden="true">⧉</span></button>
       ${get(k.file,"Download ZIP")}<button type="button" class="text" id="kit-copy">Copy review only</button></div>
     <p class="context">${/^https?:$/.test(location.protocol)?"Paste the prompt into your coding agent. It includes the ZIP link and checksum.":"Paste the prompt into your coding agent and attach the ZIP."} Work stays local until you approve sharing.</p></div>
     ${kitCard(k)}</header>
    <section class="handoff-path" aria-label="Contribution workflow">
      <div><span>01</span><div><b>Start from upstream</b><p>One revision, two checkouts. The patch is staged for review.</p></div></div>
      <div><span>02</span><div><b>Edit and verify</b><p>Review the diff, run approved tests and record both benefit and cost.</p></div></div>
      <div><span>03</span><div><b>${k.path==="patch"?"Review a PR draft":k.path==="discuss"?"Prepare a discussion":"Check ownership"}</b><p>${k.path==="patch"?"Inspect the draft, chart and samples. Decide whether to submit.":"Keep the research local until the project welcomes a change."}</p></div></div>
    </section>
    <div class="kitcontent"><div class="kitmain">
    <section><div class="eyebrow">01 &nbsp; / &nbsp; Review the change</div>
    <h2>What has to stay true?</h2><p>${e(k.invariant)}</p>
    <p class="small">Recorded source · ${referenceLink(k.pinned,k.repo+" @ "+k.base.slice(0,10))} &nbsp; · &nbsp; <a href="patches/${k.id}.html">Shareable page →</a></p>
    ${patchReader(k)}
    <h3>Try it locally</h3>
    <p>Check the ZIP digest before unpacking into a fresh directory. Read the README, patches and scripts. From the kit folder, use Python 3.10+ and Git 2.23+ to fetch the recorded revision and stage the patch in a separate checkout. This setup runs no project code.</p>
    <pre><code>${e(d.start)}</code></pre>
    <p class="small">For an offline start, append <code>--source /path/to/clone</code> to the start command. Work in <code>../work/trial</code>. Leave <code>../work/baseline</code> untouched. Review <code>../work/CHECKS.md</code> for this project’s tests.</p>
    <p><strong>Previous checks.</strong> ${e(k.verified)}</p>
    <details><summary>Try the current ${e(k.branch)} branch</summary>
      <p>The patch applied to ${checked} on ${shortDate(k.date)}. ${changed?"That revision was newer than the study base. ":""}Use fresh folders and pin both builds to the same revision. Stop if any hunk conflicts. Recheck behavior before using new numbers.</p>
      <pre><code>${e(d.current)}</code></pre></details>
    </section>
    <section><div class="eyebrow">02 &nbsp; / &nbsp; Inspect the evidence</div><h2>What did the test miss?</h2>
     <p>${e(k.cost)}</p>
     <div class="disclose">${e(d.disclosure)} ${e(k.machine)}</div>
     <p>${e(k.dataset)}</p>${k.evidence_html}
     <div class="buttons"><button type="button" class="button" id="kit-csv">Download observations <span>↓</span></button>
       <button type="button" class="button" id="kit-png">Save chart PNG ↓</button>
       <button type="button" class="text" id="kit-svg">SVG ↓</button></div>
     <details class="kit-history"><summary>View the archived chart and reproduce it</summary>
       <img id="kit-plot" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(k.chart)}" alt="Archived observations from the preceding table. Each panel has its own scale.">
       <p>To rebuild this chart, table and Markdown from the packaged samples, run the following offline from the reviewed kit. Open <code>../history/preview.html</code>.</p>
       <pre><code>python3 -B take.py archive ../history</code></pre></details>
     <h3>What to measure next</h3>
     <dl class="brief"><dt>Primary</dt><dd>${e(k.primary)}</dd><dt>Guard</dt><dd>${e(k.guard)}</dd></dl>
     <p>Stage only your intended changes. Check the comparison before collecting evidence. If the candidate changed, create a fresh form and repeat the checks. Use the workspace you chose throughout.</p>
     <pre><code>python3 -B take.py check ../work
# After editing and staging a revised candidate
python3 -B take.py form ../work ../work/revised.json</code></pre>
     <p>Fill <code>../work/mine.json</code> for the original candidate or the new form for your revision. Record the inputs, host, build, checks, limitations and competing cost. Keep old samples separate. Wait for a confirmed free window before timing.</p>
     <pre><code>python3 -B take.py finish ../work
python3 -B take.py check ../work --review ../work/review</code></pre>
     <p class="small">For a revision, add <code>--evidence ../work/revised.json</code> to finish. See <code>CONTRIBUTE.md</code> for CSV input and additional reviewed paths. Open <code>../work/review/preview.html</code> to copy Markdown or save the chart. The folder includes raw samples, statistics, the complete diff and <code>next.md</code>. To pick up in a fresh session, use <strong>Copy follow-up prompt</strong> in the review and give your agent the kit, workspace and review folder.</p>
     ${k.report_example?`<p>Try the included report on allocation calls and stack space. It reads existing counters without running a benchmark.</p><pre><code>python3 -B take.py report checks/example.json</code></pre>`:""}
    </section>
    <section><div class="eyebrow">03 &nbsp; / &nbsp; ${e(k.route_label)}</div><h2>${e(k.first)}</h2>
     <p>${e(k.next)}</p>
     <div class="references">${sources.map(([name,url])=>referenceLink(url,name)).join("")}</div>
     <div class="buttons"><button type="button" class="button" id="kit-draft">Save ${label} draft <span>↓</span></button>
       ${k.path==="patch"?"":referenceLink(k.tracker,"View issue tracker")}</div>
     <p class="small">Use the project’s current template. Include your own checks, identify earlier work and state how an agent helped. A smaller reproducer or a counterexample is a useful contribution too.</p>
     ${comparison(k)}
    </section></div>
    <aside class="kitside"><div class="agentpanel"><div class="eyebrow">Work with an agent</div><h3>Continue locally</h3>
      <p>Prepare both trees, check the change and return a ${label} draft with your own evidence. Confirm public actions separately.</p>
      <div class="continue-brief">${briefControls(outToAgent(k.file,k.sha256,k.contribute),"contribute_"+k.id+".md","Copy contribution prompt",true,"Read the contribution prompt")}</div>
      <h3>Start with a review</h3><p>Understand the existing findings and open questions before making changes.</p>
      <div class="review-brief">${briefControls(outToAgent(k.file,k.sha256,k.agent),"review_"+k.id+".md","Copy review only",false,"Read the review brief")}</div>
      <details><summary>Check the ZIP</summary><p>Compare the SHA-256 digest before extraction. Matching bytes alone cannot establish trust.</p>
       <code>${e(k.sha256)}</code></details>
      </div>
      <div class="nextlinks"><h3>Explore further</h3><a href="#library/${k.id}">${e(k.name)} scan idea →</a>
      <a href="#technique/${k.topic}">${e(topic(k.topic)[2])} →</a><a href="#pickups">All patches →</a></div>
    </aside></div>`
  el("kit-copy").onclick=()=>void copyBrief(main.querySelector<HTMLButtonElement>(".review-brief [data-brief]")!)
  el("kit-continue").onclick=()=>void copyBrief(main.querySelector<HTMLButtonElement>(".continue-brief [data-brief]")!)
  el("kit-svg").onclick=()=>save(k.id+"_archive.svg",k.chart,"image/svg+xml")
  el("kit-png").onclick=async()=>{
    try{
      const plot=el<HTMLImageElement>("kit-plot")
      await plot.decode()
      const canvas=document.createElement("canvas")
      canvas.width=plot.naturalWidth
      canvas.height=plot.naturalHeight
      canvas.getContext("2d")!.drawImage(plot,0,0)
      const png=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/png"))
      if(!png)throw Error("PNG unavailable")
      save(k.id+"_archive.png",png,"image/png")
      say("Archived chart prepared. Check your downloads.")
    }catch{say("Could not create a PNG here. Use the SVG download.")}
  }
  el("kit-csv").onclick=()=>save(k.id+"_samples.csv",k.samples,"text/csv;charset=utf-8")
  el("kit-draft").onclick=()=>save(k.id+"_proposal.md",k.draft,"text/markdown;charset=utf-8")
  for(const item of main.querySelectorAll<HTMLButtonElement>("[data-patch]")){
    const filename=item.dataset.patch!
    item.onclick=()=>save(filename,k.diff[filename],"text/plain;charset=utf-8")
  }
  bindComparison(k)
}
