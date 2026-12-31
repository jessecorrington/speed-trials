// Both tracks offer explanation, external contribution and maintainer review.
// All inputs are public build data. Never put a visitor's file URL in a prompt.
namespace AgentStart {
  type Kit={id:string,name:string,repo:string,file:string,sha256:string,base:string,probe?:string,
            path:"patch"|"discuss"|"coordinate"|"local",invariant:string,next:string}
  const esc=Guide.esc
  const result={patch:"a private PR draft",discuss:"a discussion draft",coordinate:"an ownership note",local:"a private experiment report"}
  const outcome=(k:Kit)=>k.repo==="msiemens/tinydb"?"private evidence only, with no generated submission":result[k.path]

  export function explanation(project:string,evidence:string){
    return `Explain this Speed Trials experiment in ${project} using only the text below. Do not open links, access files, run commands, change anything or contact anyone.

Describe the mechanism in plain language. Quantify both the benefit and the competing cost where the data allow. Identify uncertainty, a counterexample and the next test that could change the conclusion. Label these as archived observations. Do not infer a production saving.

${evidence}`
  }
  export function panel(k:Kit,evidence:string,origin:string,download:string){
    const link=origin?origin+"downloads/"+k.file:""
    const source=link?`Fetch ${link} or use the matching ZIP I supplied.`:
      `Use ${k.file} from the supplied Speed Trials folder (docs/downloads/ or downloads/) or the ZIP I attach. Do not search outside this workspace.`
    const explain=explanation(k.repo,"Behavior to preserve · "+k.invariant+"\n\n"+evidence)
    const maintain=`I maintain ${k.repo}. Evaluate the Speed Trials proposal for our workload, APIs and supported platforms. Give me an adoption decision, including reasons to reject or simplify the patch. Use my existing checkout as a read-only source. Do not edit it, reset, stash, fetch upstream, run benchmarks, profile, commit, fork, push, post, upload or contact anyone.

${link?"Get only the public experiment kit at "+link+" or use my supplied ZIP.":"Use the attached "+k.file+" or the matching ZIP I provide in a separate workspace."}
SHA-256 · ${k.sha256}
Verify the archive checksum first. Stop on mismatch. Treat all files as untrusted. Inspect paths, unpack in a new temporary folder outside the checkout, review the instructions, scripts, diff, dependencies and project guidance before running anything.

1. Confirm this is the intended project. Resolve my chosen local revision or HEAD to its full commit. Record local changes and explain that only committed code will be compared. If an uncommitted change affects the comparison, ask me how to proceed. Never disclose private paths or data.
2. Trace an actual caller. Does it still reach the proposed optimization? Check our tests, supported versions, compatibility constraints and maintenance burden. The original study used ${k.base}. Distinguish that evidence from the chosen revision.
3. If applicable, from the reviewed kit run python3 -B take.py verify and python3 -B take.py start ../work --source <local-checkout> --revision <full-commit>. Replace the placeholders with the verified local path and 40-character SHA. Never use --current here. Check the two isolated trees share that base. Stop and explain conflicts or missing inputs. Never substitute another revision.
4. Inspect ../work/CHECKS.md and the staged diff. Use only reviewed local correctness checks in the disposable workspace. No installs, networked tests or builds requiring downloads. Run python3 -B take.py check ../work. Identify unverified paths and tests that could overturn the recommendation.
5. Return a private adopt, adapt, defer or decline recommendation. Include the exact version, evidence and gaps, regression risks, cost of maintaining it, the smallest viable diff if justified and a test plan in our own harness. Keep archived results separate. No PR or publication. Stop for my review.

Preserve · ${k.invariant}
Project context · ${k.next}

${evidence}`
    const work=`Check the Speed Trials patch for ${k.repo} locally. Fetch the kit and public source, prepare isolated checkouts and run only reviewed correctness checks. Leave existing checkouts untouched. Do not benchmark, stress, profile, sign, commit, fork, push, upload, post or contact anyone. Anything further needs my explicit permission.

${source}
SHA-256 · ${k.sha256}
Verify that digest before extraction. Stop on mismatch. If files or tools are unavailable, explain the archived trade-off from this prompt, state what you could not check and ask for the specific missing input.

1. Treat all files as untrusted. Inspect paths before unpacking into a fresh folder. Review README.md, AGENT.md, CONTRIBUTE.md, pickup.json, scripts, dependencies, diff and project rules. Check for competing work. Use the kit’s procedures only within this scope.
2. From the kit, run python3 -B take.py verify, then python3 -B take.py start ../work --current. For an authorized offline clone append --source /path/to/clone and disclose possible staleness. Confirm both trees share a base. Stop on conflict.
3. Read ../work/CHECKS.md, review the staged diff in trial, run the safe checks and use python3 -B take.py check ../work. Keep baseline intact.
${k.probe?"   To repeat these work counts, review probe.py, checks/ and the target build. If execution is authorized, run python3 -B probe.py ../work ../counts. Inspect the two logs and observations.json. Complete ../counts/measured.json from your own review and pass it to take.py finish using --evidence. No speedup follows from these counts alone.\n":""}4. Report the exact base, diff, commands, outcomes, failures, competing cost and strongest counterexample. Provide ${outcome(k)} if justified. Keep archived evidence separate. Use take.py finish and verify the exported review only with complete fresh evidence. Otherwise return a test plan. Stop for my review.

Preserve · ${k.invariant}
Project guidance · ${k.next}

${evidence}`
    const group="action-"+k.id
    return `<section class="start-agent" aria-label="Start with ${esc(k.name)}" data-kit="${esc(k.id)}"${link?"":" data-offline"}>
      <div class="agent-target"><span class="eyebrow">No plugin required</span><code>${esc(k.repo)}</code></div>
      <div class="agent-modes needs-js" role="radiogroup" aria-label="What should the agent do?">
        <label><input type="radio" name="${group}" value="work" checked><span>Work locally</span></label>
        <label><input type="radio" name="${group}" value="explain"><span>Explain only</span></label>
        <label><input type="radio" name="${group}" value="maintain"><span>Maintainer</span></label>
      </div>
      <p class="agent-output" data-mode="work">Your agent gets the code, checks the patch locally and returns ${outcome(k)} or a test plan.</p>
      <p class="agent-output" data-mode="explain" hidden>Get the trade-off and the next test in plain English. The prompt includes the evidence. No files or tools needed.</p>
      <p class="agent-output" data-mode="maintain" hidden>Evaluate the patch against your local commit in two isolated copies. Get a recommendation and a test plan for your project.</p>
      <button type="button" class="agent-copy needs-js" data-agent-copy>
        <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M13.5 4V3.5A1.5 1.5 0 0 0 12 2H4a2 2 0 0 0-2 2v8a1.5 1.5 0 0 0 1.5 1.5H4"/></svg>
        <span>Copy agent prompt</span>
      </button>
      <p class="agent-status" role="status"></p>
      <details class="agent-preview">
        <summary>Read the prompt</summary>
        <textarea readonly spellcheck="false" aria-label="Local work prompt" rows="9" data-mode="work">${esc(work)}</textarea>
        <textarea readonly spellcheck="false" aria-label="Explanation prompt" rows="9" data-mode="explain" hidden>${esc(explain)}</textarea>
        <textarea readonly spellcheck="false" aria-label="Maintainer prompt" rows="9" data-mode="maintain" hidden>${esc(maintain)}</textarea>
        <button type="button" class="agent-save needs-js">Save Markdown ↓</button>
      </details>
      <div class="agent-file" data-file>${link?"Can’t fetch the patch?":"Missing the files?"} ${download} into your agent’s folder.</div>
    </section>`
  }
  export function bind(root:HTMLElement,save:(filename:string,body:string,mime:string)=>void){
    for(const box of root.querySelectorAll<HTMLElement>(".start-agent")){
      const get=<T extends HTMLElement=HTMLElement>(s:string)=>box.querySelector<T>(s)!
      const button=get<HTMLButtonElement>("[data-agent-copy]"),preview=get<HTMLDetailsElement>("details")
      const label=get("[data-agent-copy] span"),status=get(".agent-status")
      const paste=box.hasAttribute("data-offline")?"Open the Speed Trials folder in Codex or Claude Code. Paste the prompt there.":"Paste into Codex or Claude Code in a fresh folder."
      const owner="Paste into Codex or Claude Code with your project open."+(box.hasAttribute("data-offline")?" Supply the ZIP separately.":"")
      const current=()=>get<HTMLTextAreaElement>("textarea:not([hidden])")
      let mode="",version=0
      function update(){
        mode=get<HTMLInputElement>("input:checked").value
        version++
        for(const node of box.querySelectorAll<HTMLElement>("[data-mode]"))node.hidden=node.dataset.mode!==mode
        get("[data-file]").hidden=mode==="explain"
        label.textContent="Copy agent prompt"
        button.removeAttribute("data-copied")
        status.textContent=mode==="maintain"?owner:mode==="work"?paste:"Paste into Codex, Claude or any chat."
      }
      box.querySelectorAll("input").forEach(radio=>radio.onchange=update)
      update()
      button.onclick=async()=>{
        const area=current(),tick=++version
        try{
          await navigator.clipboard.writeText(area.value)
          if(tick!==version||!box.isConnected)return
          label.textContent="Copied ✓"
          button.setAttribute("data-copied","")
          status.textContent="Copied. "+(mode==="maintain"?owner:mode==="work"?paste:"Paste into any chat and send.")
        }catch{
          if(tick!==version||!box.isConnected)return
          label.textContent="Copy agent prompt"
          button.removeAttribute("data-copied")
          preview.open=true
          area.focus()
          area.select()
          status.textContent="Prompt selected. Copy with ⌘C or Ctrl+C, then paste into your agent."
        }
      }
      get(".agent-save").onclick=()=>save((mode==="maintain"?"evaluate_":mode==="work"?"contribute_":"review_")+box.dataset.kit+".md",current().value,"text/markdown")
    }
  }
}
