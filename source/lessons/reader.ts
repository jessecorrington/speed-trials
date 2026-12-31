namespace Guide {
  type Topic=[string,string,string,string,string]
  type Project={id:string,name:string,test:{technique:string,goal:string},evidence:{technique:string,url:string}}
  export type PatchResult={html:string,note:string}
  export type LessonKit={id:string,name:string,title:string,route_label:string,lessons:string[],primary_lesson:string|null,result:PatchResult}
  export type Context={catalog:Topic[],libraries:Project[],notes:{id:string,title:string,topic:string}[],kits:LessonKit[]}
  type Chapter=[string,string,string]
  type Featured=[string,string,number]
  let chapters:Chapter[]=[
    ["Allocation & lifetime","Follow an object from its first byte to its last user.","allocation lifetime allocator runtime"],
    ["Memory layout","Track the bytes the CPU fetches to read a single value.","pointers hot_cold soa packing tiles prefetch pages sparse"],
    ["Moving bytes","Count each read, write and temporary along a path.","copies cpu_copy stream scatter mapping"],
    ["Computation","Do less work, then examine the instructions that remain.","algorithm fastpath compiler simd native dispatch specialize pgo"],
    ["Shared state","Watch workers take turns, collide and share results.","sharing locks atomics queues cache shard"],
    ["Requests & storage","Follow a request across a system call, a link or a database.","io database pushdown batching codec"],
    ["Hardware & GPUs","Include placement, transfer, waiting and numerical error.","hardware gpu_transfer gpu gpu_fusion precision"]
  ]
  export let memoryBook=false
  let memoryPractice:((id:string)=>string)|undefined
  export function useMemoryBook(groups:Chapter[],practice?:(id:string)=>string){
    memoryBook=true
    chapters=groups
    memoryPractice=practice
  }
  const order=()=>chapters.flatMap(row=>row[2].split(" ")).filter(k=>lessons[k])
  const num=(n:number)=>String(n).padStart(2,"0")
  const position=(id:string)=>num(order().indexOf(id)+1)
  export const values=(l:Lesson,key:"value"|"edge"="value")=>l.knobs.map(q=>q[key])
  const target=(id:string,standalone:boolean)=>standalone?(id||(memoryBook?"learn":"index"))+".html":id?"#technique/"+id:"#learn"
  export const picture=(r:Frame)=>`<svg viewBox="0 0 660 300" role="img" aria-label="${esc(r.caption)}" width="660" height="300" xmlns="http://www.w3.org/2000/svg"><title>${esc(r.caption)}</title>${r.art}</svg>`
  const byID=(data:Context,id:string)=>data.catalog.find(t=>t[0]===id)!
  const progress=()=>`<span class="learn-progress" data-completed>${order().length} interactive lessons</span>`
  const control=(q:Input,i:number)=>`<label class="device-input" for="knob-${i}"><span>${esc(q.title)}${q.options?"":`<output for="knob-${i}">${esc(inputValue(q,q.value))}</output>`}</span>${q.options?
    `<select id="knob-${i}" data-input>${q.options.map((s,j)=>`<option value="${j}"${q.value===j?" selected":""}>${esc(s)}</option>`).join("")}</select>`:
    `<input id="knob-${i}" data-input type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${q.value}">`}</label>`
  export const stats=(r:Frame)=>[r.first,r.second].map(([label,val])=>`<div><span>${esc(label)}</span><b>${esc(val)}</b></div>`).join("")
  export const glyph=(direction:"back"|"step"|"play"|"pause")=>`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="${{
    play:"M3 1.8v12.4L14 8Z",pause:"M3 2v12h3V2Zm7 0v12h3V2Z",back:"M3 2v12h2V2Zm10 0v12L5 8Z",step:"M11 2v12h2V2ZM3 2v12l8-6Z"
  }[direction]}"/></svg>`

  export function index(data:Context,standalone=false){
    const link=(id:string)=>target(id,standalone)
    const picks:Featured[]=memoryBook?[
      ["views","Trace a tiny slice",3],["padding","Reorder a record",4],["cow","Dirty a shared page",3]
    ]:[
      ["gpu_transfer","Follow a GPU upload",5],["pointers","Trace a cache miss",6],["allocation","Move a temporary",3]
    ]
    return `<article class="book shelf">
      <div class="book-bar"><span class="eyebrow"><i></i> Learn &nbsp; / &nbsp; ${chapters.length} chapters</span>${progress()}</div>
      <h1>${memoryBook?"The memory handbook":"The optimization handbook"}</h1>
      <p class="lede">${memoryBook?"Follow the bytes from allocation to release. Change who owns them, how they fit together or how long they stay resident. These models illustrate a mechanism. Test the result on your workload.":"Step through a small program. Change one assumption and see when the optimization stops helping. Each illustration is a model. A real performance claim needs a measurement."}</p>
      <div class="plates">${picks.map(([id,title,step])=>{
        const l=lessons[id],r=l.draw(values(l),step)
        return `<a class="plate" href="${link(id)}"><div class="plate-art">${picture(r)}</div><div class="plate-title"><span class="eyebrow">Lesson ${position(id)}</span><h3>${title} <span>→</span></h3></div></a>`
      }).join("")}</div>
      <section class="book-find"><h2>All lessons</h2><label>Find a lesson<input type="search" data-search placeholder="${memoryBook?"Try padding or heap":"Try cache lines or SIMD"}" autocomplete="off"></label></section>
      <p class="learn-count" role="status" data-count></p>
      ${chapters.map(([name,lead,list],i)=>`<section class="book-part" data-chapter>
        <div><div class="eyebrow">Chapter ${num(i+1)}</div><h2>${esc(name)}</h2><p>${esc(lead)}</p></div>
        <div>${list.split(" ").filter(id=>lessons[id]).map(id=>`<a href="${link(id)}" data-lesson="${id}"><span class="book-nr">${position(id)}</span><div><h3>${esc(byID(data,id)[2])}</h3><p>${esc(lessons[id].title)}</p></div><span class="book-more">→</span></a>`).join("")}</div>
      </section>`).join("")}
      <p class="book-local">Correct answers mark lessons complete in this browser when storage is available. <button type="button" data-clear class="text">Clear progress</button></p>
    </article>`
  }
  export function patchLink(k:LessonKit,base:string){
    return `<a class="patch-link" href="${base}#pickup/${esc(k.id)}">Review the ${esc(k.name)} patch →${k.result.html}</a>`
  }
  function practice(data:Context,id:string,base:string){
    if(memoryPractice)return memoryPractice(id)
    const t=byID(data,id),one=data.libraries.find(l=>l.id==="chi")
    const jobs=data.libraries.filter(l=>l.test.technique===id),uses=data.libraries.filter(l=>l.evidence.technique===id)
    const a=(dest:string,title:string)=>`<a href="${base?"../index.html":""}#${dest}">${esc(title)} →</a>`
    const kits=data.kits.filter(k=>k.lessons.includes("speed/"+id))
    const memory=Object.entries(tradeoffs).filter(([,row])=>row[0]===id)
    return `<section class="book-try">
      <div class="book-project" data-topic-name="${esc(t[2])}"><div class="eyebrow">In a real project</div><h2>Design a test</h2>
        <p>${esc(t[3])}</p><p><b>What could reverse the result?</b> ${esc(t[4])}</p>
        <div class="buttons"><a class="button primary" id="new-tech" href="${base?"../index.html":""}#tools/create?lesson=${id}">Design this test →</a>
          <button class="button" data-prompt hidden>Copy investigation prompt</button>
          <a class="button" href="${base}scan.html?tech=speed/${id}">Find this in my code →</a></div>
        <details class="learn-brief" hidden><summary>Review the agent prompt</summary>
          <textarea readonly rows="8" aria-label="Investigation prompt" spellcheck="false"></textarea></details>
        <span class="learn-message" role="status"></span></div>
      <div class="book-links"><h3>Explore the evidence</h3>
        ${kits.map(k=>patchLink(k,base?"../index.html":"")).join("")}
        ${data.notes.filter(n=>n.topic===id).slice(0,2).map(n=>a("read/"+n.id,n.title)).join("")}
        ${id.startsWith("gpu")?a("gpu","GPU transfer experiment"):""}
        ${id==="cpu_copy"||id==="copies"?`<a href="${base}copy.html">Predict a different result in Go →</a>`:""}
        ${jobs.length?a("libraries?try="+id,plural(jobs.length,"proposed investigation")):""}
        ${uses.length?a("libraries?uses="+id,plural(uses.length,"indexed use")):""}
        ${a("tools","Scanner toolkit")}${a("methods","How to assess a claim")}
        ${memory.length?`<h3 class="cross-book">Consider memory</h3>${memory.map(([key,row])=>`<a href="${base}memory/${key}.html">${esc(row[2])} →</a>`).join("")}`:""}
      </div>
    </section>${id==="cpu_copy"&&one?`<section class="go-checks"><h3>Zero allocations can still mean a copy</h3>
      <p>The inspected version of chi ranged over four slice headers. Each was three 8-byte words on the tested 64-bit build. Assembly showed a 96-byte stack copy on entry. A slice view removed that copy. The route tree had to stay stable during each lookup.</p>
      <p><a href="${esc(one.evidence.url)}">Inspect the source</a> · ${a("library/chi","Review the test")}</p>
      <h3>Four Go checks for data movement</h3>
      <ul><li><code>array-range</code> finds value iteration over a fixed array resolvable within one file.</li>
      <li><code>copy-loop</code> finds explicit copies in loops. Count elements actually copied times their width.</li>
      <li><code>append-bulk</code> flags bulk appends. Track extra copies on capacity growth.</li>
      <li><code>clone-loop</code> spots standard clones in loops. Retained inputs may justify them.</li></ul>
      <p>A scanner cannot see the final machine instructions. Check the optimized build, then measure logical payload copies, retained bytes, heap allocations and hardware traffic separately.</p></section>`:""}`
  }
  export function article(data:Context,id:string,standalone=false){
    const l=lessons[id],t=byID(data,id),r=l.draw(values(l),1),link=(k:string)=>target(k,standalone)
    const keys=order(),at=keys.indexOf(id),prev=keys[at-1],next=keys[at+1]
    const chapter=chapters.find(row=>row[2].split(" ").includes(id))!
    const kit=data.kits.find(k=>k.primary_lesson===(memoryBook?"memory/":"speed/")+id)
    const answers=[1,2]
    if([...id].reduce((v,c)=>v+c.charCodeAt(0),0)%2)answers.reverse()
    return `<article class="book lab" data-model="${id}">
      <div class="book-bar"><div><a href="${link("")}">← All lessons</a><span class="book-chapter"> &nbsp; / &nbsp; ${esc(chapter[0])}</span></div><span class="eyebrow">${position(id)} / ${keys.length}</span></div>
      <div class="eyebrow lesson-name">${esc(t[2])}</div><h1>${esc(l.title)}</h1><p class="lede">${esc(l.lead)}</p>
      ${kit?`<a class="lesson-patch" data-kit="${esc(kit.id)}" href="${standalone?"../patches/"+kit.id+".html":"#pickup/"+kit.id}">
        <span>Try the patch · ${esc(kit.name)}</span><b>${esc(kit.title)} →</b><small>${esc(kit.route_label)}</small>
        ${kit.result.html}</a>`:""}
      <section class="workbench" aria-label="Interactive illustration">
        <div class="instrument">
          <div class="instrument-top"><span class="eyebrow"><i></i> Illustrative model</span><button class="lab-zoom" type="button" aria-pressed="false">Enlarge</button><span data-step>Step 1 / ${r.total}</span></div>
          <div class="lab-art">${picture(r)}</div>
          <div class="lab-controls">
            <button data-play aria-label="Play steps">${glyph("play")}Play</button>
            <button data-prev aria-label="Previous step" disabled>${glyph("back")}</button>
            <input aria-label="Step through diagram" type="range" min="1" max="${r.total}" value="1" data-seek>
            <button data-next aria-label="Next step">${glyph("step")}</button>
          </div>
          <p class="lab-caption" aria-live="polite" aria-atomic="true">${esc(r.caption)}</p>
        </div>
        <div class="console">
          <div class="knob-title"><h3>Change the inputs</h3><button data-reset class="text">Reset</button></div>
          ${l.knobs.map(control).join("")}
          <div class="knob-preset"><span class="eyebrow">Try this case</span><button data-edge>${esc(l.edge)} <span>↗</span></button></div>
        </div>
      </section>
      <section class="model-result" aria-label="Model results"><div class="lab-stats">${stats(r)}</div>
        <div class="lab-math"><span class="eyebrow">How it adds up</span><p>${esc(r.math)}</p></div></section>
      <div class="lab-share"><span>Illustration only · No benchmarks run</span>
        <div><button data-pin class="text" aria-pressed="false" aria-controls="pinboard">Pin for comparison</button>
          <a data-state href="${link(id)}">Link to this setup</a><button data-save class="text">Save diagram ↓</button></div></div>
      <section class="pinboard" id="pinboard" aria-label="Compare two setups" hidden>
        <div class="pin-title"><div><span class="eyebrow">Model comparison</span><h3 data-difference></h3></div>
          <button class="button" data-swap>Swap inputs</button></div>
        <div class="pin-pair"></div>
        <p>Both diagrams follow the step control above. A shorter example stops on its last step. The totals cover each complete example.</p>
      </section>
      <section class="lesson-details">
        <div><span class="eyebrow">The mechanism</span><h2>What changes?</h2><p>${esc(l.idea)}</p></div>
        <div class="pseudo"><span class="eyebrow">Pseudocode</span><pre><code>${esc(l.code)}</code></pre></div>
        <div><h3>What the model leaves out</h3><p>${esc(l.limit)}</p></div>
        <div class="book-links"><h3>Further reading</h3>${l.refs.map(k=>`<a href="${esc(references[k][1])}" rel="noreferrer">${esc(references[k][0])} ↗</a>`).join("")}</div>
      </section>
      <section class="self-test"><span class="eyebrow">Check your understanding</span><h3>${esc(l.quiz[0])}</h3>
        <div class="choices">${answers.map((i,j)=>`<button data-choice="${i}" aria-pressed="false"><b>${j?"B":"A"}</b><span>${esc(l.quiz[i])}</span></button>`).join("")}</div>
        <p data-answer role="status"></p><noscript><details><summary>Reveal the answer</summary><p>${esc(l.quiz[1])} — ${esc(l.quiz[3])}</p></details></noscript></section>
      ${practice(data,id,standalone?"../":"")}
      <div class="book-ends"><a href="${link(prev||"")}">← ${prev?esc(byID(data,prev)[2]):"All lessons"}</a>
        <a href="${link(next||"")}">${next?esc(byID(data,next)[2]):"All lessons"} →</a></div>
    </article>`
  }
  export function pages(data:Context){
    const results:Record<string,{body:string,title:string,description:string}>={}
    const ids=order()
    if(new Set(ids).size!==ids.length||ids.length!==Object.keys(lessons).length)throw Error("Chapter and lesson lists disagree")
    for(const id of ids){
      const l=lessons[id]
      if(l.refs.some(k=>!references[k]))throw Error("Missing reading for "+id)
      results[id]={body:article(data,id,true),title:byID(data,id)[2]+" · "+l.title,description:l.lead}
    }
    results.index={body:index(data,true),title:"The optimization handbook",description:"Explore optimization techniques through interactive examples, counterexamples, questions and experiment plans."}
    return results
  }
}
