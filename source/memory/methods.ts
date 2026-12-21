namespace Memory {
  const counters:[string,string,string,string][]=[
    ["Reachable payload","At a named checkpoint, trace from every relevant owner. Deduplicate backing objects by identity.","A 32 B slice can retain a much larger allocation. Object headers and spare capacity are separate.","views"],
    ["Allocation volume","Sum requested bytes for a fixed unit of work, including reallocation requests. Count calls separately.","The same bytes can be allocated and freed many times. Volume alone cannot show a peak.","reserve"],
    ["Peak live heap","Track allocation and release events with a defined treatment of moves. Take the maximum simultaneous live total.","A sample taken after completion can miss a transient copy. Instrumentation can change the allocation pattern.","trim"],
    ["Capacity and fragmentation","Compare requested, usable, active and retained allocator counters for the same arena at the same instant.","Free slots can remain in a nonempty slab. Check the exact allocator’s counter definitions and the next burst.","slabs"],
    ["Managed heap","Use matching warm baselines and a documented GC checkpoint. Compare automatic collection separately from forced collections.","A signed change from warm can be negative. Reclaimed objects can leave resident heap behind.","headroom"],
    ["Stack","Inspect frames in the actual build, then include call depth, concurrency, guard pages and any recursion.","Compiler frame size excludes callees. A virtual stack reservation need not be fully resident.","stacks"],
    ["RSS and PSS","RSS counts resident mappings. Proportional set size divides shared pages across mappings. Read the same cohort at a common barrier.","Summed RSS can overcount shared memory. PSS changes when other sharers leave. A peak from one process differs from a cohort peak.","cow"],
    ["Container charge","Record the controller, cgroup boundary, swap, descendants and start time. Compare memory.current or a scoped memory.peak on a consistent lifecycle.","A group can include page cache and kernel memory. Never add a cgroup observation to its processes’ RSS.","mapped"],
    ["Device memory","Synchronize at defined steps. Track live tensors, allocator reservation, pending operations and host staging separately.","Host and device may share physical storage. Pool bytes can include live tensors. Smaller tiles can increase traffic.","gpu_tiles"],
    ["Stored bytes","Compare the complete encoding on the same corpus including indexes, padding, headers and dictionaries.","A smaller file can still decode to the same heap, or require extra peak scratch. Measure resident impact separately.","dictionary"]
  ]
  function readings(){
    const ids=["gc","jemalloc","allocator","smaps","cgroup","fork","cuda","recompute","kv"]
    return ids.map(id=>`<a rel="noreferrer" href="${e(Guide.references[id][1])}">${e(Guide.references[id][0])} ↗</a>`).join("")
  }
  export function methods(c:Context){
    const rated=c.projects.filter(p=>p.reach!==null).length
    return Page("Memory measurement methods","Choose a meaningful counter and compare two builds at the same boundary.",
      `<article class="mem-reader">
      ${title("Methods / Memory","What exactly got smaller?","Start with an owner, a boundary and a moment. ‘8 MiB less’ means something different at the end of a request, during a resize, and after a collector runs.")}
      <div class="mem-jump"><a href="#counter">Choose a counter ↓</a><a href="#procedure">Plan a comparison ↓</a><a href="#estimate">Estimate capacity ↓</a><a href="#reach">Project reach ↓</a></div>
      <section class="mem-section" id="counter"><h2>Choose a counter</h2>
        ${counters.map(([name,what,limit,id],i)=>`<details class="mem-fold"${i?"":" open"}><summary>${e(name)}</summary><p>${e(what)}</p><p><b>Common trap</b> · ${e(limit)}</p>${goLesson(c,id)}</details>`).join("")}
      </section>
      <section class="mem-section" id="procedure"><h2>Plan a comparison</h2>
        <ol class="mem-steps">
          <li><h3>Label the evidence</h3><p>A source match is a question. A model and its numbers are illustrations. A local observation describes a particular build and workload. A deployment claim requires representative service evidence at that boundary.</p></li>
          <li><h3>Fix what must stay true</h3><p>Pin revisions, compilers, runtime, allocator and flags. Test output, ownership, mutation, cancellation, failures and the largest permitted input. Stop if semantics differ. Specify the minimum useful effect and unacceptable costs in advance.</p></li>
          <li><h3>Choose the observation point</h3><p>Draw input, working buffers, result and other owners. Separate a cold start, a warm baseline, a burst, the largest overlap, quiescence and the next request. Record concurrency, input distribution, lifetime, observation interval and the tool’s treatment of shared pages.</p></li>
          <li><h3>Control the host and comparison</h3><p>Wait for a documented free window or use an explicitly controlled load. Check CPU, GPU, pressure, paging, power mode and competing work at the start, during and at the end. Compare stock with stock first. If interrupted, preserve the run separately and repeat the complete schedule later.</p></li>
          <li><h3>Keep both sides of the trade</h3><p>Repeat under the same workload, include a reversal case and counterbalance order. Match pairs only by design. Keep independent trials separate. Record CPU, latency, faults, misses, device traffic or another relevant cost. Name missing checks explicitly.</p></li>
          <li><h3>Report the scope</h3><p>Publish raw observations, per-side medians, observed ranges and paired differences where supported. A range is descriptive. It says little about uncertainty with a tiny sample. Never pool machines, pick the best trial or add independent high-water marks.</p></li>
        </ol>
        ${note("The original Mac remains on measurement hold until a quiet window is confirmed. Archived results are exploratory. Use source inspection, reviewed correctness checks and offline reanalysis in the meantime.")}
        <div class="buttons">${btn("toolkit.html","Design a test →",true)}${btn("runs.html","Inspect results")}</div>
      </section>
      <section class="mem-section" id="estimate"><div class="eyebrow">Illustration / Array storage</div><h2>What could it add up to?</h2>
        <p class="mem-summary">Use simultaneous live record counts and actual allocated stride. Include any added per-process index. Try a workload with fewer records to find when metadata outweighs a smaller stride.</p>
        <div class="mem-design needs-js">
          <div class="mem-grid">
            ${[["live","Live records per process",1000,100000000,1],["owners","Separate processes",8,10000,1],["before","Baseline stride · B",24,1048576,1],["after","Candidate stride · B",16,1048576,1],["extra","Extra index per process · B",4096,1073741824,0]].map(([id,label,value,max,min])=>`<label>${label}<input type="number" min="${min}" max="${max}" step="1" value="${value}" inputmode="numeric" id="estimate-${id}"></label>`).join("")}
          </div>
          <div class="mem-estimate" role="status"></div>
        </div>
        <p class="mem-dim">Multiply stride by live count. Add the extra index to the candidate. Multiply both totals by the number of independent processes. Assume no sharing or allocation rounding. These numbers cannot predict RSS, energy or application performance.</p>
      </section>
      <section class="mem-section" id="reach"><h2>How project reach works</h2>
        <p class="mem-summary">${rated} of ${c.projects.length} projects have a comparable Debian package proxy. The remaining ${c.projects.length-rated} have a dash. Installed packages may be inactive. An absent rating says nothing about use outside the sample.</p>
        <p>We use the speed index’s two observed components, with its original weights. Rate of invocation is excluded. Long-lived objects can matter even when their allocating code runs once.</p>
        <pre>Presence = 50 × installation reports / ${number(c.snapshot.submissions)}
Breadth = 30 × min(1, ln(1 + direct dependents) / ln(10001))
Reach = round half up (100 × (presence + breadth) / 80)</pre>
        <p>Use the recorded sum rounded to four decimals. A direct dependent is a distinct source package in the recorded Debian ${e(c.snapshot.debian)} ${e(c.snapshot.scope)} snapshot. Popularity Contest reports are voluntary and can span architectures. The snapshot is dated ${e(c.snapshot.date)}.</p>
        <p>Reach is an editorial aid for choosing reviews. A score cannot estimate memory consumed, users affected, adoption or savings. Follow a library’s project evidence link for its proxy, platform assumptions, existing implementation and raw inputs.</p>
        <div class="mem-tail"><a href="../downloads/library_index.json" download>Original observations ↓</a><a href="../index.html#impact">Source methodology →</a><a href="libraries.html">Explore libraries →</a></div>
      </section>
      <section class="mem-section book-links"><h2>Primary references</h2>${readings()}</section>
      </article>`)
  }
  export function bindMethods(){
    const inputs=all<HTMLInputElement>("#estimate input"),output=get(".mem-estimate")
    function draw(){
      if(!inputs.every(n=>n.value!==""&&n.validity.valid&&Number.isSafeInteger(n.valueAsNumber))){output.textContent="Enter whole numbers within the listed field limits.";return}
      const [live,owners,a,b,extra]=inputs.map(i=>BigInt(i.valueAsNumber))
      const left=live*owners*a,right=owners*(live*b+extra)
      const n=(x:bigint)=>x.toLocaleString("en-US")
      const breakEven=a>b?"The candidate first uses fewer bytes at "+n(extra/(a-b)+1n)+" records per process.":"At these strides, adding records cannot make the candidate smaller."
      output.innerHTML=`<div class="eyebrow">Illustrative capacity</div><strong>${n(right-left)} B</strong><p>Candidate minus baseline</p>
        <p>${n(left)} B → ${n(right)} B</p><p>${breakEven}</p>`
    }
    inputs.forEach(v=>v.oninput=draw);draw()
  }
}
