namespace Memory {
  // A deliberately schematic isometric grid. Account for the actual owners below it.
  function memoryMap(){
    function tile(x:number,y:number,top:string,left:string,right:string,part:string){
      return `<g class="${part}" transform="translate(${x} ${y})">
        <path fill="${left}" d="M-30 0 0 14V29L-30 15Z"/>
        <path fill="${right}" d="M0 14 30 0V15L0 29Z"/>
        <path fill="${top}" d="M-30 0 0 -14 30 0 0 14Z"/>
        <path fill="none" stroke="#fff" stroke-opacity=".27" d="M-30 0 0 -14 30 0"/></g>`
    }
    const slab=Guide.seq(25,i=>[i%5,Math.floor(i/5)]).sort((a,b)=>a[0]+a[1]-b[0]-b[1]).map(([a,b])=>{
      const key=a===3&&b===0
      return tile(189+33*(a-b),104+16*(a+b),key?"#ffdd94":"#cdbeff",key?"#f9844b":"#8671c8",key?"#c65937":"#56468d","mem-part")
    }).join("")
    return `<svg viewBox="0 0 536 351" width="536" height="351" aria-hidden="true">
      <defs><pattern id="mem-grid" width="66" height="32" patternUnits="userSpaceOnUse">
        <path d="M0 0 66 32M0 32 66 0" fill="none" stroke="#537180" stroke-opacity=".23" stroke-width=".8"/></pattern></defs>
      <rect width="536" height="351" fill="url(#mem-grid)"/>
      <g class="mem-slab">${slab}</g>
      <g class="mem-key">${tile(441,220,"#adf5d1","#4caf93","#2b796b","mem-part")}</g>
      <path d="M298 142l28 -14 115 56v24" fill="none" stroke="#c4f7db" stroke-dasharray="5 6" stroke-width="2.3"/>
      <path d="M435 202l6 7 6 -7" fill="none" stroke="#c4f7db" stroke-width="2.5"/>
      <g class="mem-owner"><path d="M70 69l0 35 53 26" stroke="#cbaeff" stroke-width="2" fill="none"/><circle cx="123" cy="130" r="4" fill="#fff"/></g>
      ${Guide.text(26,42,"RESPONSE",Guide.dim,14)}${Guide.text(26,67,"8 MiB",Guide.white,22)}
      ${Guide.end(504,42,"WANTED KEY",Guide.dim,14)}${Guide.end(504,67,"32 B",Guide.sand,22)}
      ${Guide.center(441,281,"Owned copy",Guide.mint,16)}
      <g class="mem-mark">${Guide.center(189,319,"Can be released",Guide.mint,16)}</g>
      <g class="mem-owner">${Guide.center(189,319,"Still held by a cache",Guide.plum,16)}</g>
    </svg>`
  }
  export function home(c:Context){
    const picks=["views","padding","cow"]
    const lab=(id:string,i:number)=>{
      const l=Guide.lessons[id]
      return `<a class="plate" href="${id}.html"><div class="plate-art">${Guide.picture(l.draw(Guide.values(l),[3,5,3][i]))}</div>
        <div class="plate-title"><span class="eyebrow">${e(lesson(c,id).chapter)}</span><h3>${e(l.title)} <span>→</span></h3></div></a>`
    }
    return Page("Memory footprint","Find the owner of a large allocation, follow a patch or test a smaller design.",
      `<div class="strip start-strip"><span class="eyebrow"><i></i> Memory footprint</span><a class="scan-start" href="../scan.html?goal=memory">Scan a repo <span>→</span></a><a class="scan-reports" href="../scan.html#report">Reports</a><a class="my-project" href="../project.html?goal=memory">My project →</a><a class="watch" href="methods.html">What counts?</a></div>
      <section class="agent-lead">
        <div class="agent-story">
          <div class="eyebrow"><i></i> First experiment / pgx · Go</div>
          <h1>Try a memory patch with your agent.</h1>
          <p class="lede">A database connection can hold on to a large result long after the query ends. Can pgx let it go without breaking a reader?</p>
        </div>
        ${studyAgent(c,"pgx")}
        <div class="agent-facts">
          <p class="agent-caption">In six archived pairs, less data stayed on the heap at idle. Each reader grew from 48 to 56 bytes on that build.</p>
          <div class="agent-links"><a href="patches.html#pgx">See the evidence</a><a href="patches.html">Both studies →</a></div>
        </div>
      </section>
      <section class="feature mem-hero">
        <div class="intro"><div class="eyebrow">Interactive model &nbsp; / &nbsp; Ownership</div>
          <h2>When does a copy save memory?</h2>
          <p class="lede">You need a 32-byte key from an 8 MiB response. A borrowed view keeps the whole response alive. Try copying just the key.</p>
          <div class="mem-mini"><span>Payload held after return</span>
           <div><div>Borrow<b>8,388,608 B</b></div><span>→</span><div>Copy<b id="key-total">32 B</b></div></div>
           <label class="needs-js"><input type="checkbox" id="second-owner"> A cache also keeps the response</label>
           <p id="key-caption" role="status">The copy can outlive its source. Only the key remains.</p>
          </div>
          <div class="buttons">${btn("views.html?inputs=8,32,0&step=3","Trace owners →",true)}${btn("../project.html?goal=memory","My project →")}</div>
        </div>
        <div class="art mem-illustration">${memoryMap()}<span>SCHEMATIC &nbsp; · &nbsp; PAYLOAD ONLY</span></div>
      </section>
      <section class="mem-section"><div class="mem-heading"><div><div class="eyebrow">Archived evidence</div><h2>What did the patches change?</h2></div><a href="patches.html">Compare the studies →</a></div>
        <p class="mem-summary">Two local experiments on one Mac. Background load was unverified. Each result describes a specific counter and a specific workload.</p>
        <div class="mem-cases">${(["pgx","hiredis"] as const).map(id=>{
          const a=c.studies[id],m=Footprint.statistics(a),first=m[0],cost=m[1]
          return `<a href="patches.html#${id}" class="mem-case"><div class="mem-line"><b>${e(c.briefs[id].name)}</b><span class="eyebrow">${id==="pgx"?"6 pairs":"1 per build"}</span></div>
           <h3>${id==="pgx"?"Heap change after the connection goes idle":"Peak heap requests during a binary SET"}</h3>
           <strong>${number(first.base.median)} B <span>→</span> ${number(first.change.median)} B</strong>
           <p>${id==="pgx"?"Relative to warm heap, across eight connections. A negative delta is possible.":"One 16-byte value. These are live requests to the allocator during formatting."}</p>
           <div class="mem-cost">${id==="pgx"?"Reader":"Stack frame"} &nbsp; ${cost.base.median} B → ${cost.change.median} B <span>Review ↗</span></div></a>`
        }).join("")}</div>
      </section>
      <section class="book mem-section">
        <div class="mem-heading"><div><div class="eyebrow">${c.chapters.length} chapters &nbsp; / &nbsp; ${c.topics.length} techniques</div><h2>The memory handbook</h2></div><a href="learn.html">Browse all lessons →</a></div>
        <div class="plates">${picks.map(lab).join("")}</div>
      </section>
      <div class="mem-offer"><div><span class="eyebrow">Investigate a library</span><h3>Where would you look first?</h3>
        <p>Choose one of ${c.projects.length} proposed tests or bring a checkout of your own. Take a brief to your agent, then put the idea to the test.</p></div>
        <div>${btn("libraries.html","Explore libraries →",true)}<a href="runs.html">Compare observations →</a></div></div>`)
  }
  export function bindHome(){
    const other=get<HTMLInputElement>("#second-owner")
    const update=()=>{
      get(".mem-hero").classList.toggle("has-owner",other.checked)
      get("#key-total").textContent=other.checked?"8,388,640 B":"32 B"
      get("#key-caption").textContent=other.checked?"The cache keeps the response. The copy adds 32 bytes.":"The copy can outlive its source. Only the key remains."
      get<HTMLAnchorElement>(".mem-hero .primary").href="views.html?inputs=8,32,"+(other.checked?1:0)+"&step=3"
    }
    other.onchange=update;update()
  }
}
