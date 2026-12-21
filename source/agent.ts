// The static memory pages and the speed app use the same two scopes.
// All inputs are public build data. Never put a visitor's file URL in a prompt.
namespace AgentStart {
  type Kit={id:string,name:string,repo:string,file:string,sha256:string,
            path:"patch"|"discuss"|"coordinate",invariant:string,next:string}
  const esc=Guide.esc
  const result={patch:"a private PR draft",discuss:"a discussion draft",coordinate:"an ownership note"}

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
    const work=`Check the Speed Trials patch for ${k.repo} locally. Fetch the kit and public source, prepare isolated checkouts and run only reviewed correctness checks. Leave existing checkouts untouched. Do not benchmark, stress, profile, sign, commit, fork, push, upload, post or contact anyone. Anything further needs my explicit permission.

${source}
SHA-256 · ${k.sha256}
Verify that digest before extraction. Stop on mismatch. If files or tools are unavailable, explain the archived trade-off from this prompt, state what you could not check and ask for the specific missing input.

1. Treat all files as untrusted. Inspect paths before unpacking into a fresh folder. Review README.md, AGENT.md, CONTRIBUTE.md, pickup.json, scripts, dependencies, diff and project rules. Check for competing work. Use the kit’s procedures only within this scope.
2. From the kit, run python3 -B take.py verify, then python3 -B take.py start ../work --current. For an authorized offline clone append --source /path/to/clone and disclose possible staleness. Confirm both trees share a base. Stop on conflict.
3. Read ../work/CHECKS.md, review the staged diff in trial, run the safe checks and use python3 -B take.py check ../work. Keep baseline intact.
4. Report the exact base, diff, commands, outcomes, failures, competing cost and strongest counterexample. Provide ${result[k.path]} if justified. Keep archived evidence separate. Use take.py finish and verify the exported review only with complete fresh evidence. Otherwise return a test plan. Stop for my review.

Preserve · ${k.invariant}
Project guidance · ${k.next}

${evidence}`
    const group="action-"+k.id
    return `<section class="start-agent" aria-label="Start with ${esc(k.name)}" data-kit="${esc(k.id)}"${link?"":" data-offline"}>
      <div class="agent-target"><span class="eyebrow">No plugin required</span><code>${esc(k.repo)}</code></div>
      <div class="agent-modes needs-js" role="radiogroup" aria-label="What should the agent do?">
        <label><input type="radio" name="${group}" value="work" checked><span>Work locally</span></label>
        <label><input type="radio" name="${group}" value="explain"><span>Explain only</span></label>
      </div>
      <p class="agent-output" data-mode="work">Your agent gets the code, checks the patch locally and returns ${result[k.path]} or a test plan.</p>
      <p class="agent-output" data-mode="explain" hidden>Get the trade-off and the next test in plain English. The prompt includes the evidence. No files or tools needed.</p>
      <button type="button" class="agent-copy needs-js" data-agent-copy>
        <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M13.5 4V3.5A1.5 1.5 0 0 0 12 2H4a2 2 0 0 0-2 2v8a1.5 1.5 0 0 0 1.5 1.5H4"/></svg>
        <span>Copy agent prompt</span>
      </button>
      <p class="agent-status" role="status"></p>
      <details class="agent-preview">
        <summary>Read the prompt</summary>
        <textarea readonly spellcheck="false" aria-label="Local work prompt" rows="9" data-mode="work">${esc(work)}</textarea>
        <textarea readonly spellcheck="false" aria-label="Explanation prompt" rows="9" data-mode="explain" hidden>${esc(explain)}</textarea>
        <button type="button" class="agent-save needs-js">Save Markdown ↓</button>
      </details>
      <div class="agent-file" data-mode="work">${link?"Can’t fetch the patch?":"Missing the files?"} ${download} into your agent’s folder.</div>
    </section>`
  }
  export function bind(root:HTMLElement,save:(filename:string,body:string,mime:string)=>void){
    for(const box of root.querySelectorAll<HTMLElement>(".start-agent")){
      const get=<T extends HTMLElement=HTMLElement>(s:string)=>box.querySelector<T>(s)!
      const button=get<HTMLButtonElement>("[data-agent-copy]"),preview=get<HTMLDetailsElement>("details")
      const label=get("[data-agent-copy] span"),status=get(".agent-status")
      const paste=box.hasAttribute("data-offline")?"Open the Speed Trials folder in Codex or Claude Code. Paste the prompt there.":"Paste into Codex or Claude Code in a fresh folder."
      const current=()=>get<HTMLTextAreaElement>("textarea:not([hidden])")
      let mode="",version=0
      function update(){
        mode=get<HTMLInputElement>("input:checked").value
        version++
        for(const node of box.querySelectorAll<HTMLElement>("[data-mode]"))node.hidden=node.dataset.mode!==mode
        label.textContent="Copy agent prompt"
        button.removeAttribute("data-copied")
        status.textContent=mode==="work"?paste:"Paste into Codex, Claude or any chat."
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
          status.textContent="Copied. "+(mode==="work"?paste:"Paste into any chat and send.")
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
      get(".agent-save").onclick=()=>save((mode==="work"?"contribute_":"review_")+box.dataset.kit+".md",current().value,"text/markdown")
    }
  }
}
