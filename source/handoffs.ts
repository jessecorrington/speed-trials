// Static, local-first paths from a finding to a reproducible patch or a new scan.
type ResultSeries={
  case:string,unit:string,method:"count"|"paired"|"separate",n:number,base:number,change:number,
  base_span:[number,number],change_span:[number,number],median_difference?:number,lower?:number
}
type ResearchKit={
  id:string,name:string,repo:string,branch:string,base:string,tip:string,date:string,route_label:string,
  language:string,probe?:string,lessons:string[],primary_lesson:string|null,extras:string,disclosure:string,checked:string,checked_date:string,
  result:Guide.PatchResult,title:string,path:"patch"|"discuss"|"coordinate"|"local",label:string,pitch:string,point:string,first:string,
  hit:string,miss:string,cost:string,guard:string,invariant:string,primary:string,machine:string,dataset:string,
  verified:string,next:string,archive:string,chart:string,draft:string,sha256:string,file:string,samples:string,topic:string,report_example:boolean,
  diff:Record<string,string>,paths:string[],summary:ResultSeries[],evidence_html:string,bench_path?:string,related:[string,string][],
  pinned:string,upstream:string,work:string,pulls:string,tracker:string,guide_url:string
}
type PickupDirectory={
  lesson_titles:Record<string,string>,collection:{url:string,sha256:string,count:number},kits:ResearchKit[],scans:Record<string,string>,own:string,start:string,current:string,disclosure:string,toolkit_sha256:string
}
function kitFor(id:string){
  return DATA.pickups.kits.find(k=>k.id===id)
}
function kitLabel(k:ResearchKit){
  return `<span class="routebadge ${k.path}">${e(k.route_label)}</span>`
}
function outToAgent(file:string,checksum:string,brief:string){
  const link=/^https?:$/.test(location.protocol)?new URL("downloads/"+file,location.origin+location.pathname).href:null
  const locationHint=link?`[Optional toolkit · ${file}](${link})`:`Use ${file} only if supplied. Otherwise inspect the available source manually.`
  return brief+"\n"+locationHint+"\n\nSHA-256 · `"+checksum+"`\n"
}
function patchAgent(k:ResearchKit){
  const origin=/^https?:$/.test(location.protocol)?new URL(".",location.origin+location.pathname).href:""
  return AgentStart.panel(k,k.archive,origin,`<button type="button" data-get="${e(k.file)}">Download the ZIP</button>`)
}
function startHere(){
  const k=kitFor("hiredis")!
  const [calls,frame]=[k.hit,k.miss].map(key=>k.summary.find(s=>s.case===key)!)
  return `<section class="agent-lead">
    <div class="agent-story">
      <div class="eyebrow"><i></i> Patch review / hiredis · C</div>
      <h2>Ten fewer allocator calls. A bigger stack frame.</h2>
      <p class="lede">Take the hiredis patch for a spin. Compare the output, measure the stack cost and prepare a draft for the maintainers.</p>
    </div>
    ${patchAgent(k)}
    <div class="agent-facts">
      <div class="agent-metrics">
        <div><small>Allocator calls · SET</small><b>${calls.base} <i>→</i> ${calls.change}</b></div>
        <div><small>Stack frame</small><b>${frame.base} <i>→</i> ${frame.change} B</b></div>
      </div>
      <p class="agent-caption">Archive · One observation per build on one Mac</p>
      <div class="agent-links"><a href="#pickup/hiredis">See the patch</a><a href="#pickups">All ${DATA.pickups.kits.length} patches →</a></div>
    </div>
  </section>`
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
    say(button.closest(".note-agent")?"Copied. Paste into any chat for an explanation.":"Copied. Paste into Codex or Claude Code with the project open.")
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
    <p>Open ${l?e(l.name):"your project"} in Codex or Claude Code. Copy this prompt and paste it there for a read-only inspection. The toolkit adds optional Go checks and a guide for other languages.</p>
    ${briefControls(outToAgent("toolkit.zip",DATA.pickups.toolkit_sha256,brief),"scan_"+(l?.id||"project")+".md","Copy scan brief")}
  </section>`
}
function kitReference(k:ResearchKit){
  return `<section class="kitreference"><div class="eyebrow">Existing work &nbsp; / &nbsp; ${e(k.route_label)}</div>
    <h2>${e(k.title)}</h2>${k.result.html}<p>${e(k.result.note)}</p>
    <a href="#pickup/${k.id}">Open the patch and copy its agent prompt →</a></section>`
}
function noteAgent(n:Note){
  const archive=[n.title+" · "+n.date,DATA.disclosure,n.summary,n.details,n.source].filter(Boolean).join("\n\n")
  return `<section class="note-agent"><div><b>Curious about the result?</b>
    <p>Paste the prompt into any chat. It includes the evidence and asks for an explanation only.</p>
    ${n.id==="command"?'<a href="#pickup/hiredis">Try the hiredis patch →</a>':n.id==="decode"?'<a href="#pickup/protobufgo">Explore a separate Protobuf patch →</a>':n.linux_case?`<a href="linux.html#results">Test change ${n.linux_case} in the Linux starter →</a>`:""}</div>
    ${briefControls(AgentStart.explanation(n.project,archive),"explain_"+n.id+".md","Copy explanation prompt",true,"Read the prompt")}</section>`
}
function board(){
  const kits=DATA.pickups.kits
  const languages=new Set(kits.map(k=>k.language)),projects=new Set(kits.map(k=>k.repo))
  main.innerHTML=`<section class="indexhead kithead"><div>
    <p class="eyebrow">Patch library &nbsp; / &nbsp; ${kits.length} kits · ${projects.size} projects · ${languages.size} languages</p>
    <h1>Pick a patch to take upstream.</h1>
    <p>Each result compares the original code with the patch on one input. A lower count can still take longer. Try your workload before taking a change upstream.</p></div>
    <div class="whyindex"><strong>First time here?</strong>
    <p><a href="#pickup/hiredis">Start with hiredis →</a> Try the small Redis SET example or <a href="patches/techniques.html">browse one patch per lesson →</a></p>
    </div></section>
    <div class="kitcontrols"><a href="downloads/patch_kits.zip" download>Download all ${kits.length} kits ↓</a></div>
    <p class="kitempty" hidden>No kits match. Clear a filter or try another project.</p>
    <div class="kitlist">${KitDirectory.rows(kits,DATA.pickups.lesson_titles)}</div>
    <p class="small kitcaption">Each ZIP includes a pinned patch, checks, observations and a local draft. A lower count alone cannot show a speedup. Historical Mac timings are exploratory.</p>
    <details class="kit-digest"><summary>Verify the combined download</summary><p>Compare the ZIP’s SHA-256 before opening a project’s <code>kit/README.md</code>.</p><code>${e(DATA.pickups.collection.sha256)}</code></details>
    <div class="agent-links"><a href="walkthrough.html#steps">From patch to proposal →</a><a href="llms.txt">Agent guide →</a><button class="text" data-get="pickups.json">Download JSON ↓</button></div>
    <div class="invite"><div><h3>Start with a different question</h3><p>Pick one of ${DATA.directory.libraries.length} libraries or run the toolkit on your own code.</p></div><div class="buttons"><a class="button primary" href="scan.html">Scan a repo →</a>${go("libraries","Browse libraries")}</div></div>
    ${suggestionBox()}`
  KitDirectory.bind(main)
}
function displayValue(n:number){
  return n.toLocaleString("en-US",{maximumFractionDigits:3})
}
function kitCard(k:ResearchKit){
  const two=[k.hit,k.miss].map(key=>k.summary.find(s=>s.case===key)!)
  return `<div class="twocases"><div class="eyebrow">Archived evidence</div>
   ${two.map(s=>`<section><h3>${e(s.case)}</h3><div class="pairnumbers">${displayValue(s.base)} <i>→</i> ${displayValue(s.change)}</div><p>${e(s.unit)} · ${s.method==="count"?"single observation":"medians, "+s.n+" per side"}</p></section>`).join("")}
   <p>Baseline → candidate. ${k.probe?"Counts only. No elapsed time measured.":"Timings are exploratory."}</p></div>`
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
  if(k.id==="dns")return `<details class="comparebox"><summary>Discuss DNS v2 on Codeberg</summary>
    <p>${referenceLink(k.tracker,"Check the DNS v2 issues on Codeberg")}. Compare the proposal with issue #1256.
    Confirm how the project wants to handle startup and reloads before submitting code. GitHub hosts the v1 line.</p></details>`
  if(k.path!=="patch")return ""
  const ready="I reviewed and tested my own fork against the current base."
  return `<details class="comparebox"><summary>Open a GitHub comparison after review</summary>
    <p>Only continue if the project welcomes a patch. Maintainers can use their own project’s branch workflow. As an outside contributor, review the current diff and commit only intended files.
    ${k.bench_path?`Keep <code>${e(k.bench_path)}</code> in a separate first commit. See the included README.`:""}
    Follow the project’s fork and CI rules. Push the reviewed branch to your own fork only when you decide to share.</p>
    <p>${referenceLink(k.upstream+"/fork","Open GitHub’s fork form ↗")} · Optional. GitHub asks you to choose the destination. The experiment patch stays local until you push it.</p>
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
  const privateNotes=k.path==="local"||k.repo==="msiemens/tinydb"
  const label=privateNotes?"local notes":k.path==="patch"?"PR draft":k.path==="discuss"?"discussion draft":"coordination draft"
  const lessonLinks=k.lessons.map(key=>{
    const [track,id]=key.split("/")
    const url=track==="memory"?"memory/"+id+".html":"#technique/"+id
    return `<a href="${url}">${track==="memory"?"Memory":"Speed"} · ${e(d.lesson_titles[key])} →</a>`
  }).join("")
  const scan=libraryById(k.id)?`<a href="#library/${k.id}">${k.id==="dns"?"DNS v1":e(k.name)} scan idea →</a>`:""
  const sources=[[ "Project guidance",k.guide_url ],["Search issues",k.work],["Search PRs",k.pulls],...k.related]
  const changed=k.tip!==k.base
  const checked=referenceLink(k.checked,k.tip.slice(0,10))
  main.innerHTML=`<a class="backlink" href="#pickups">← All patches</a>
    <header class="kitintro"><div><div class="metas"><span class="eyebrow">${e(k.name)}</span>${kitLabel(k)}</div>
     <h1>${e(k.title)}</h1>${k.result.html}<p class="outcome">${e(k.result.note)}</p></div>
     ${patchAgent(k)}
     <div><p class="lede">${e(k.pitch)}</p>
     <p data-path="work" class="context">Maintaining this project? Choose <strong>Maintainer</strong> for an adoption review using your local commit. You can also review the diff and checks below.</p>
     <p data-path="maintain" class="context" hidden>Open your checkout and name a local commit or use HEAD. Your working files stay untouched. No fork or PR required.</p>
     <p data-path="explain" class="context" hidden>The prompt contains the archived evidence. Paste it into any chat to explore the change without downloading or running anything.</p></div></header>
    <section class="handoff-path" data-path="work" aria-label="Contribution workflow">
      <div><span>01</span><div><b>Start from upstream</b><p>Check for existing work. Compare two copies of the same upstream commit.</p></div></div>
      <div><span>02</span><div><b>Edit and verify</b><p>Check correctness, test a realistic workload and look for a regression.</p></div></div>
      <div><span>03</span><div><b>${privateNotes?"Review the trade-off":k.path==="patch"?"Review a PR draft":k.path==="discuss"?"Prepare a discussion":"Check ownership"}</b><p>${privateNotes?"Keep your technical notes private. Do not submit generated text.":k.path==="patch"?"Bring the diff, tests and trade-offs to maintainers if the change holds up.":k.path==="discuss"?"Share a reproducer and ask about the design before proposing code.":"Check related work and offer tests to the person working on the issue."}</p></div></div>
    </section>
    <section class="handoff-path" data-path="maintain" aria-label="Maintainer evaluation" hidden>
      <div><span>01</span><div><b>Start from your revision</b><p>Check the caller and confirm the change still applies.</p></div></div>
      <div><span>02</span><div><b>Compare isolated copies</b><p>Review the diff and approved checks against your local commit.</p></div></div>
      <div><span>03</span><div><b>Decide what to keep</b><p>Weigh benefit, regressions and maintenance cost. Adopt, adapt, defer or decline.</p></div></div>
    </section>
    <section class="handoff-path" data-path="explain" aria-label="Understand the evidence" hidden>
      <div><span>01</span><div><b>Trace one example</b><p>Ask what moves or stays alive, and where the cost comes from.</p></div></div>
      <div><span>02</span><div><b>Question the evidence</b><p>Which workload was tested? Which costs remain unknown?</p></div></div>
      <div><span>03</span><div><b>Find a counterexample</b><p>Pick an input where the original code might win.</p></div></div>
    </section>
    <div class="kitcontent"><div class="kitmain">
    <section><div class="eyebrow">01 &nbsp; / &nbsp; Review the change</div>
    <h2>What has to stay true?</h2><p>${e(k.invariant)}</p>
    <p class="small">Recorded source · ${referenceLink(k.pinned,k.repo+" @ "+k.base.slice(0,10))} &nbsp; · &nbsp; <a href="patches/${k.id}.html">Shareable page →</a></p>
    ${patchReader(k)}
     <div data-path="work">
    <h3>Test against current upstream code</h3>
    <p>Check the project’s ${referenceLink(k.guide_url,"contribution rules")}, ${referenceLink(k.work,"issues")} and ${referenceLink(k.pulls,"pull requests")} first. Your agent can prepare the comparison, or you can use the ZIP above.</p>
    <p>Check the ZIP digest before unpacking into a fresh directory. Read the README, patches and scripts. From the kit folder, use Python 3.10+ and Git 2.23+ to fetch the current ${e(k.branch)} branch once. The kit stages the patch in one of two isolated checkouts. This setup runs no project code.</p>
    <pre class="contribution-start"><code>${e(d.current)}</code></pre>
    <p class="small">For an offline start, append <code>--source /path/to/clone</code> to the start command. Work in <code>../work/trial</code>. Leave <code>../work/baseline</code> untouched. Review <code>../work/CHECKS.md</code> for this project’s tests.</p>
    <p><strong>What you need.</strong> ${e(k.extras)}</p>
    <p><strong>Previous checks.</strong> ${e(k.verified)}</p>
    <details><summary>Reproduce the archived revision instead</summary>
      <p>Use the recorded base for a historical comparison. Start in a fresh folder. The patch applied to ${checked} on ${shortDate(k.checked_date)}. ${changed?"That revision was newer than the study base. ":""}Check current code again before proposing changes.</p>
      <pre><code>${e(d.start)}</code></pre></details></div>
     <div data-path="maintain" hidden>
       <h3>Rehearse against your local commit</h3>
       <p>Your agent can handle this. For a manual review, verify the ZIP digest and inspect the extracted kit in a fresh folder outside your checkout. Resolve your chosen local commit to its full SHA. Uncommitted edits are excluded. Stop if they affect the comparison.</p>
       <p>From the kit, replace the example path and <code>FULL_COMMIT_SHA</code> with your own values. Use an unused work directory. No upstream fetch is needed.</p>
       <pre><code>python3 -B take.py verify
python3 -B take.py start ../work --source "/path/to/checkout" --revision FULL_COMMIT_SHA
python3 -B take.py check ../work</code></pre>
       <p>Inspect <code>../work/CHECKS.md</code> and the staged diff before testing. If the change conflicts, is already present or has no relevant caller, stop and record why.</p>
     </div>
    </section>
    <section><div class="eyebrow">02 &nbsp; / &nbsp; Inspect the evidence</div><h2>What did the test miss?</h2>
     <p>${e(k.cost)}</p>
     <div class="disclose">${e(k.disclosure)} ${e(k.machine)}</div>
     <p>${e(k.dataset)}</p>${k.evidence_html}
     <div class="buttons"><button type="button" class="button" id="kit-csv">Download observations <span>↓</span></button>
       <button type="button" class="button" id="kit-png">Save chart PNG ↓</button>
       <button type="button" class="text" id="kit-svg">SVG ↓</button></div>
     <details class="kit-history"><summary>View the archived chart and reproduce it</summary>
       <img id="kit-plot" src="${e(k.chart)}" alt="Archived observations from the preceding table. Each panel has its own scale.">
       <p>To rebuild this chart, table and Markdown from the packaged samples, run the following offline from the reviewed kit. Open <code>../history/preview.html</code>.</p>
       <pre><code>python3 -B take.py archive ../history</code></pre></details>
     <h3>What to measure next</h3>
     <dl class="brief"><dt>Primary</dt><dd>${e(k.primary)}</dd><dt>Guard</dt><dd>${e(k.guard)}</dd></dl>
     <div data-path="work">
     ${k.probe?`<h3>Run the work count</h3>
     <p>Inspect <code>probe.py</code>, <code>${e(k.probe)}</code> and the target build first. This runs project code in two disposable copies. Use an isolated environment and an unused output directory.</p>
     <pre class="count-command"><code>python3 -B probe.py ../work ../counts</code></pre>
     <p>Inspect both logs and <code>observations.json</code> in <code>../counts</code>. Complete <code>measured.json</code> there with your build, checks and limitations. The guard may leave a cost unmeasured. Describe it before exporting.</p>
     <pre><code>python3 -B take.py finish ../work --evidence ../counts/measured.json
python3 -B take.py check ../work --review ../work/review</code></pre>
     <p>Open <code>../work/review/preview.html</code> to inspect the draft, chart and diff. If the patch changes, rerun the check in a fresh output directory.</p>
     <details><summary>Use a different test or a revised patch</summary>`:""}
     <p>Stage only your intended changes. Check the comparison before collecting evidence. If the candidate changed, create a fresh form and repeat the checks. Use the workspace you chose throughout.</p>
     <pre><code>python3 -B take.py check ../work
# After editing and staging a revised candidate
python3 -B take.py form ../work ../work/revised.json</code></pre>
     <p>Fill <code>../work/mine.json</code> for the original candidate or the new form for your revision. Record the inputs, host, build, checks, limitations and competing cost. Keep old samples separate. Wait for a confirmed free window before timing.</p>
     <pre><code>python3 -B take.py finish ../work
python3 -B take.py check ../work --review ../work/review</code></pre>
     <p class="small">For a revision, add <code>--evidence ../work/revised.json</code> to finish. See <code>CONTRIBUTE.md</code> for CSV input and additional reviewed paths. Open <code>../work/review/preview.html</code> to copy Markdown or save the chart. The folder includes raw samples, statistics, the complete diff and <code>next.md</code>. To pick up in a fresh session, use <strong>Copy follow-up prompt</strong> in the review and give your agent the kit, workspace and review folder.</p>
     ${k.probe?"</details>":""}
     ${k.report_example?`<p>Try the included report on allocation calls and stack space. It reads existing counters without running a benchmark.</p><pre><code>python3 -B take.py report checks/example.json</code></pre>`:""}
     </div>
    </section>
    <section data-path="maintain" hidden><div class="eyebrow">03 &nbsp; / &nbsp; Make a local decision</div><h2>Would you keep this change?</h2>
      <p>Trace a representative caller on the release you support. Identify which inputs see the benefit and which could regress. Include behavior checks, maintenance cost, missing evidence and a condition for rolling back.</p>
      <p>Keep the archived observations separate. If the trade-off still looks useful, design a local test for your own workload. Wait for approval and a confirmed quiet window before collecting timings.</p>
      <div class="buttons"><a href="project.html" class="button">Plan a local test →</a>
      <a href="scan.html" class="button">Scan for other leads →</a></div>
    </section>
    <section data-path="explain" hidden><div class="eyebrow">03 &nbsp; / &nbsp; Learn the technique</div><h2>Where else could it work?</h2>
      <p>Explore an illustrated example, change one assumption and look for the point where the trade-off flips.</p>
      <div class="buttons">${lessonLinks}</div>
    </section>
    <section data-path="work"><div class="eyebrow">03 &nbsp; / &nbsp; ${e(k.route_label)}</div><h2>${e(k.first)}</h2>
     <p>${e(k.next)}</p>
     <div class="references">${sources.map(([name,url])=>referenceLink(url,name)).join("")}</div>
     <div class="buttons"><button type="button" class="button" id="kit-draft">Save ${label} <span>↓</span></button>
       ${k.path==="patch"||privateNotes?"":referenceLink(k.tracker,"View issue tracker")}</div>
     ${privateNotes?`<p class="small">Keep these results for local review. Do not submit the generated notes.</p>`:
       `<p class="small">Follow the project’s current guidance. Include your own checks, credit earlier work and state how an agent helped. <a href="walkthrough.html#upstream">Follow up on review</a> and repeat the checks if the code changes.</p>`}
     ${comparison(k)}
    </section></div>
    <aside class="kitside">${kitCard(k)}
      <div class="nextlinks"><h3>Files and guidance</h3>
      <a href="patches/${k.id}.md">Read-only brief →</a>
      <a href="patches/${k.id}-contribute.md">Manual workflow →</a>
      <details><summary>Check the ZIP</summary><p>Compare the SHA-256 digest before extraction. Matching bytes alone cannot establish trust.</p>
       <code>${e(k.sha256)}</code></details>
      </div>
      <div class="nextlinks"><h3>Explore further</h3>${lessonLinks}${scan}<a href="#pickups">All patches →</a></div>
    </aside></div>`
  el("kit-svg").onclick=()=>saveLink(k.id+"_archive.svg",k.chart)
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
  if(k.path==="patch")bindComparison(k)
  const selector=main.querySelector<HTMLElement>(".kitintro .agent-modes")!
  function describeRoute(){
    const mode=selector.querySelector<HTMLInputElement>("input:checked")!.value
    for(const step of main.querySelectorAll<HTMLElement>("[data-path]"))step.hidden=step.dataset.path!==mode
  }
  selector.addEventListener("change",describeRoute)
  describeRoute()
}
