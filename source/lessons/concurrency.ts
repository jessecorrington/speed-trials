namespace Guide {
  define({
    id:"locks",title:"Who waits for the writer?",
    lead:"Four readers arrive while a writer replaces a routing table. Compare building under an exclusive lock with building a new immutable version and publishing it once.",
    knobs:[range("Build time",1,8,5,1," ticks"),range("Read duration",1,4,2,4," ticks"),range("First reader arrives",0,8,0,8," ticks")],
    edge:"Read after publication",
    draw([build,read,start],f){
      const k=clamp(f,1,4)-1,arrive=seq(4,i=>start+i),old=arrive.filter(a=>a<build)
      // The first path uses a single exclusive mutex for all reads and the write.
      let ready=build
      const begins=arrive.map(a=>{const s=Math.max(ready,a);ready=s+read;return s})
      const wait=sum(begins.map((s,i)=>s-arrive[i])),release=Math.max(build,...old.map(a=>a+read))
      const span=ready,x=(tick:number)=>136+482*tick/span,unit=482/span
      let s=heading(22,"Exclusive lock","New table at tick "+build,orange)
      s+=text(25,61,"Writer",dim,17)+box(x(0),49,unit*build,24,orange,4)
      s+=text(25,103,"Readers",dim,17)
      s+=rep(4,i=>box(x(begins[i])+1,87,read*unit-2,32,mint,3,k===i?white:"none",2)+center(x(begins[i]+read/2),103,i+1,ink,16))
      if(begins[k]>arrive[k])s+=line(x(arrive[k]),130,x(begins[k]),130,sand,3)+circle(x(arrive[k]),130,4,sand)
      s+=heading(154,"Read a snapshot",old.length+" read the old version",ice)
      s+=rep(4,i=>text(88,181+i*21,"R"+(i+1),k===i?white:dim,15)+box(x(arrive[i]),173+i*21,read*unit,16,arrive[i]<build?ice:mint,3,k===i?white:"none",2))
      s+=line(x(build),166,x(build),261,white,1.5,"3 3")
      s+=legend(282,[["Wait for lock",sand],["Old version",ice],["New version",mint]])
      return frame(4,s,"Reader "+(k+1)+" arrives at tick "+arrive[k]+". The mutex delays it by "+plural(begins[k]-arrive[k],"tick")+". A snapshot returns the "+(arrive[k]<build?"old":"new")+" version.",
        ["Mutex · total wait",plural(wait,"tick")],["Old version kept after swap",plural(release-build,"tick")],
        "Readers arrive one tick apart. Add each mutex start minus its arrival. Snapshot readers start immediately. Keep old data through tick "+release+" for readers who started before publication at "+build+".")
    },
    idea:"A lock makes a group of operations indivisible to other lock users. Here one mutex also serializes readers. An immutable snapshot moves construction out of the read path. Each reader captures a complete version and keeps it alive. The vertical line marks publication. The two totals describe different costs.",
    limit:"Only use this design if a concurrent reader may see the prior version. Specify the publication point, memory ordering, lifetime and writer coordination. This model assumes safe, free reference acquisition and ignores allocation cost. Compare a shorter critical section or a reader-writer lock and test reclamation with a slow reader.",
    code:"next = build_immutable_table()\npublish_owned_reference(next)\n\n# A reader keeps its own live handle\nwith acquire_snapshot() as table:\n    lookup(table, key)",
    quiz:["When may the old snapshot be reclaimed?","Once no reader can still hold or acquire it","As soon as a new pointer is published","Publication redirects future readers. Prior readers may still dereference the previous version."],
    refs:["rcu","model","atomic"]
  })

  define({
    id:"atomics",title:"How many times did one increment retry?",
    lead:"Each worker wants to increment a shared counter once. They read the same value, race to replace it, and retry after a failed compare-and-swap.",
    knobs:[range("Workers",2,8,6,6),choice("Arrival pattern",["Together","Pairs","One at a time"],0,2)],
    edge:"Stagger the arrivals",
    draw([n,mode],f){
      const k=clamp(f,1,n)-1,size=[n,2,1][mode],group=(i:number)=>Math.floor(i/size),endOf=(i:number)=>Math.min(n,(group(i)+1)*size)
      const attempts=seq(n,i=>endOf(i)-i),w=489/n
      let s=heading(24,"Compare and swap","Round "+(k+1)+" / "+n)
      s+=rep(n,i=>text(28,59+i*23,"W"+(i+1),i===k?white:dim,16)+rep(n,j=>{
        const active=i>=j&&i<endOf(j)
        return box(88+j*w,50+i*23,w-4,18,j>k||!active?ghost:i===j?mint:orange,3,j===k&&active?white:"none",1.5)
      }))
      s+=tag(590,47+k*23,49,"+1",mint,25)
      s+=text(28,244,"Counter   "+k+" → "+(k+1),white,19)+end(634,244,plural(attempts[k]-1,"retry","retries")+" next",orange)
      s+=legend(279,[["Success",mint],["Lost race",orange],["Idle or future",edge]])
      return frame(n,s,"Worker "+(k+1)+" changes "+k+" to "+(k+1)+". "+plural(attempts[k]-1,"other worker")+" must reload after a failed comparison.",
        ["Successful increments",n],["Total attempts",sum(attempts)],
        "In a group of g simultaneous workers, one succeeds per round. Attempts are g + (g − 1) + … + 1. Attempts by group in this run = "+attempts.join(" + ")+".")
    },
    idea:"Compare-and-swap stores a new value only when the old value still matches. Every column is a round. All active workers observed the same value. One wins and the rest retry together. This adversarial schedule exposes wasted work even though the group makes progress.",
    limit:"Real retries can spread out. A direct atomic add, a mutex, backoff or private accumulation has different semantics and cache traffic. This counter never wraps. Pointer reuse can hide an intervening change (ABA). Specify ordering and reclamation, then test stalled workers, fairness and shutdown.",
    code:"repeat:\n    old = atomic_load(counter)\n    if compare_and_swap(counter, old, old + 1):\n        break",
    quiz:["One operation succeeds per round. Is each worker guaranteed a bounded wait in an open system?","No. New arrivals can keep winning.","Yes. Any system progress guarantees fairness.","Progress for some participant and bounded progress for each participant are different guarantees."],
    refs:["atomic","model"]
  })

  define({
    id:"queues",title:"What if one worker gets all the slow jobs?",
    lead:"Twelve jobs arrive together. Workers take consecutive jobs in groups. Larger groups spend less time claiming work, but a worker can get stuck with an expensive group.",
    knobs:[range("Jobs per claim",1,6,2,6),range("Workers",2,4,3,3),choice("Job costs",["All equal","Heavy jobs first","Heavy jobs spread out"],0,1)],
    edge:"Put the slow jobs in one group",
    draw([size,n,shape],f){
      const jobs=seq(12,i=>shape===1&&i<3||shape===2&&i%4===0?6:1)
      function assign(chunk:number){
        const ready=seq(n,()=>0)
        const groups=seq(Math.ceil(12/chunk),i=>{
          const start=Math.min(...ready),worker=ready.indexOf(start),items=jobs.slice(i*chunk,i*chunk+chunk)
          ready[worker]=start+1+sum(items)
          return {start,worker,items,finish:ready[worker]}
        })
        return {groups,last:Math.max(...ready)}
      }
      const {groups,last}=assign(size),k=clamp(f,1,groups.length)-1,active=groups[k],scale=524/last
      let s=heading(21,"Queue · job cost",plural(groups.length,"claim"))
      s+=tiles(24,42,612,32,12,i=>i<k*size?edge:i<(k+1)*size?mint:ghost,i=>jobs[i])
      s+=rep(n,w=>text(26,112+w*39,"W"+(w+1),dim,17)+meter(101,98+w*39,524,28,0))
      s+=groups.map((g,j)=>{
        const x=101+scale*g.start,y=98+g.worker*39
        let art=box(x,y,scale-1,28,j<=k?orange:ghost,3)
        let time=g.start+1
        for(const cost of g.items){
          art+=box(101+scale*time,y,cost*scale-1,28,j>k?ghost:cost===6?sand:mint,3,j===k?white:"none")
          time+=cost
        }
        return art
      }).join("")
      s+=legend(278,[["Claim · 1 tick",orange],["Job · 1 tick",mint],["Heavy job · 6 ticks",sand]])
      return frame(groups.length,s,"Worker "+(active.worker+1)+" claims "+plural(active.items.length,"job")+" at tick "+active.start+" and finishes at tick "+active.finish+". Earlier claims stay visible.",
        ["One per claim",assign(1).last+" ticks"],["Chosen groups",last+" ticks"],
        "Each worker pays 1 tick per claim, then processes jobs in order. The next free worker takes the next group. Ties go to the lowest worker number. Completion is the last finish, across all workers.")
    },
    idea:"The useful quantity here is elapsed time until every job completes. Cutting the number of claims can leave workers idle while the last busy worker drains a large group. Change the order to spread the heavy jobs without changing their number.",
    limit:"Assume independent claims, known job costs and no preemption. Real workers share a queue, see staggered arrivals and can steal work. Test sparse and saturated traffic, queue wait from scheduled arrival, fairness, cancellation, bounded capacity and drain behavior.",
    code:"while group = claim_next(up_to = size):\n    for job in group:\n        process_once(job)\n        mark_complete(job)",
    quiz:["Does the smallest claim count always finish first?","No. An oversized group can leave workers idle.","Yes. Each claim costs an extra tick.","Batching reduces claim overhead but changes how much work can be reassigned."],
    refs:["pool","pipes"]
  })
}
