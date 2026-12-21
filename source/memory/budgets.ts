namespace Guide {
  illustrate({
    id:"eviction",title:"How big is a three-item cache?",
    lead:"Replay the same requests against two least-recently-used caches. One limits the number of items, the other limits their combined weight. Compare maximum occupancy and hits.",
    knobs:[range("Item limit",1,5,3,3),range("Byte limit",1,16,6,2," KiB"),range("Size of D",1,16,10,2," KiB")],
    edge:"Make the budget too small",
    draw([items,budget,big],f){
      const keys="ABACDABDCABA".split(""),sizes:Record<string,number>={A:1,B:2,C:1,D:big},k=stepAt(f,keys.length)
      function run(byBytes:boolean){
        let keysIn:string[]=[],hits=0
        const size=()=>sum(keysIn.map(v=>sizes[v]))
        return keys.map(v=>{
          const hit=keysIn.includes(v),skip=byBytes&&sizes[v]>budget
          if(hit){hits++;keysIn=keysIn.filter(t=>t!==v)}
          if(!skip)keysIn.unshift(v)
          while(byBytes?size()>budget:keysIn.length>items)keysIn.pop()
          return {hit,skip,keys:[...keysIn],size:size(),hits}
        })
      }
      const a=run(false),b=run(true),peak=(r:typeof a)=>Math.max(...r.map(v=>v.size)),max=Math.max(peak(a),peak(b),budget)
      let s=heading(23,"Requests · D weighs "+big+" KiB",budget+" KiB budget",ice)
      s+=tiles(24,44,612,35,keys.length,i=>i===k?white:i<k?b[i].hit?mint:edge:ghost,i=>keys[i],k)
      function row(y:number,label:string,r:typeof a,c:string){
        const v=r[k]
        let x=26
        return text(26,y,label,white,17)+end(634,y,v.size+" KiB  ·  "+plural(v.hits,"hit"),c,17)
          +box(26,y+17,608,33,ghost,4)+v.keys.map(t=>{
            const w=sizes[t]*608/max,word=box(x,y+17,w-2,33,c,4)+center(x+(w-2)/2,y+33,t,ink,15)
            x+=w;return word
          }).join("")
      }
      s+=row(110,plural(items,"item")+" max",a,orange)+row(194,"Byte limit",b,mint)
      s+=line(26+budget*608/max,206,26+budget*608/max,249,sand,2.5,"4 3")
      s+=center(330,277,"Most recent on the left  ·  Dashed line shows byte budget",dim,16,595)
      return frame(keys.length,s,"Request "+keys[k]+" weighs "+sizes[keys[k]]+" KiB. "+(b[k].skip?"Skip admission because the entry exceeds the budget.":b[k].hit?"The byte cache hits. Promote the entry to the front.":"The byte cache misses. Evict from the right until the entry fits."),
        ...both("Item cap · peak",peak(a)*Ki,"Byte cap · peak",peak(b)*Ki),
        "A and C weigh 1 KiB, B weighs 2 KiB and D weighs "+big+" KiB. Count after each eviction. The item cap yields "+a[11].hits+" hits and the byte cap yields "+b[11].hits+" in 12 requests.")
    },
    idea:"An item count bounds memory only when item weight is bounded too. A weighted policy can decline oversized entries or evict several older ones. Memory saved can increase misses and backend work.",
    limit:"Assume immutable weights, no metadata, no references outside the cache and instantaneous admissions. Include in-flight loads, duplicate fills and eviction work in a production peak. Check the hit rate under real request skew.",
    code:"if weight(entry) > budget: bypass_cache()\nelse:\n    while used + weight(entry) > budget: evict_lru()\n    admit(entry)",
    quiz:["Can a cached item stay live after eviction?","Yes, another caller may still own a reference","No, a cache budget covers every owner","The budget limits cache ownership. A borrowed result can keep the data alive elsewhere."],refs:["cacheInfo","jemalloc"]
  })
  illustrate({
    id:"pool_cap",title:"Should that buffer go back in the pool?",
    lead:"Every worker handles one unusually large request and one small request. Apply a return-size limit, then send another burst. Count idle capacity and fresh allocations separately.",
    knobs:[range("Workers",1,8,6,6),choice("Burst buffer",["64 KiB","256 KiB","1 MiB","4 MiB"],2,1),choice("Max return size",["16 KiB","64 KiB","256 KiB","1 MiB"],1,2)],
    edge:"Admit the burst buffer",
    draw([n,v,q],f){
      const big=[64,256,1024,4096][v]*Ki,cap=[16,64,256,1024][q]*Ki,k=stepAt(f,5),keep=big<=cap
      const small=16*Ki,held=keep?big:small,a=[0,big,0,big,0],b=[0,keep?big:0,0,held,0]
      let s=heading(24,"Return all",bytes(n*a[k])+" idle",orange)
      function drawPool(y:number,w:number,c:string){
        const d=610/n
        return rep(n,i=>box(25+i*d,y,d-5,56,ghost,6)+(w?box(25+i*d,y+56-56*w/big,d-5,56*w/big,c,3):""))
      }
      s+=drawPool(47,a[k],orange)+heading(136,"Limit "+bytes(cap),bytes(n*b[k])+" idle",mint)+drawPool(159,b[k],mint)
      s+=center(330,245,plural(n,"slot")+"  ·  Each fits "+bytes(big),white,16)
      s+=center(330,274,"Only idle buffers appear in the pool",dim,16)
      return frame(5,s,["Each worker is busy with a large buffer. The idle pool starts empty.",
        keep?"Every large buffer meets the limit. Both pools keep it.":"The limited pool lets each oversized allocation go.",
        keep?"Use each large buffer for a 16 KiB request.":"The limited path allocates new 16 KiB buffers to serve the small requests.",
        "Return the buffers after the small request. This is the idle snapshot.",
        keep?"The next burst can reuse every buffer.":"The next burst needs "+plural(n,"new large buffer")+" on the limited path."][k],
        ...both("Return all · idle",n*big,"Limited · idle",n*held),
        n+" workers × "+bytes(big)+" versus "+n+" × "+bytes(held)+" after the small requests. Over the full sequence the two paths allocate "+n+" and "+(keep?n:3*n)+" buffers.")
    },
    idea:"A pool can turn an exceptional request into a long-lived reservation. An upper bound on the size returned to each slot limits idle capacity when the slot count is also bounded.",
    limit:"Assume one deterministic slot per worker. A runtime pool can drop entries or move them between workers. Dropping a reference does not prove physical memory was returned. Check concurrent borrowers, initialization work and allocation churn.",
    code:"on_return(buf):\n    reset_used_state(buf)\n    if capacity(buf) <= max_retained:\n        pool.offer_if_space(buf)",
    quiz:["Why check capacity instead of length at return?","A reset buffer can still own a large allocation","Zero length guarantees a zero-size allocation","A reusable buffer often resets its length while keeping its full backing store."],refs:["syncPool","vector"]
  })
  illustrate({
    id:"lazy",title:"How many objects need this index?",
    lead:"Each instance may build a private lookup index. Delay construction until first use and include the state needed to coordinate initialization. Move the demand toward 100%.",
    knobs:[range("Instances using feature",0,12,3,12),choice("Index per instance",["32 B","128 B","1 KiB","8 KiB"],2,1),choice("Extra lazy state",["0 B","8 B","32 B","64 B"],1,2)],
    edge:"Enable the feature everywhere",
    draw([n,q,r],f){
      const w=[32,128,Ki,8*Ki][q],meta=[0,8,32,64][r],k=stepAt(f,13),count=Math.min(k,n),a=12*w,b=n*w+12*meta
      let s=heading(24,"Eager · 12 indexes",bytes(a),orange)
      s+=tiles(24,47,612,46,12,i=>i<k&&i>=n?sand:orange,undefined,k-1)
      s+=heading(135,"Lazy · "+count+" built",bytes(count*w+12*meta),mint)
      s+=tiles(24,159,612,46,12,i=>i<count?mint:ghost,undefined,k-1)
      if(meta)s+=tiles(24,211,612,12,12,()=>ice)
      s+=center(330,247,"Demand "+n+" of 12  ·  Extra state "+bytes(meta)+" each",dim,16)
      s+=memLegend([["Unused",sand],["On demand",mint],["Lazy state",ice]])
      return frame(13,s,k===0?"All twelve instances exist. The lazy holders already take "+bytes(12*meta)+".":k<=n?"Instance "+k+" uses the feature. Build exactly one index on this path.":"Instance "+k+" has no lookup. Its lazy holder stays empty.",
        ...both("Eager · retained",a,"Lazy · retained",b),
        "Eager storage uses 12 × "+bytes(w)+". Lazy storage uses "+n+" indexes plus 12 × "+bytes(meta)+" of additional state. Common fields are excluded.")
    },
    idea:"Rare features can be cheaper to initialize on demand. The holder, synchronization state and any extra pointer indirection still apply to all instances, including those that never use the feature.",
    limit:"The diagram shows state with a fixed stripe, independently of byte size. The example assumes exactly-once publication and no construction races. Specify cancellation, failure caching and reentrancy. Measure first-use latency as well as steady memory.",
    code:"lookup(key):\n    index = once.get_or_try_init(build_index)\n    return index.find(key)",
    quiz:["If everyone eventually uses the index, what is the long-run saving here?","None, and lazy state can cost extra","All of the original index memory","Eventually the same number of indexes exist. The lazy coordination state can remain too."],refs:["model","cacheInfo"]
  })
  illustrate({
    id:"headroom",title:"What does a tighter collection target buy?",
    lead:"Hold the surviving heap constant. Allocate 64 MiB of short-lived objects in 1 MiB steps. Try a smaller growth allowance and count how many times the collector must run.",
    knobs:[choice("Surviving heap",["4 MiB","8 MiB","16 MiB","32 MiB"],1,3),choice("Scannable roots",["0 MiB","4 MiB","16 MiB"],1,2),choice("Second allowance",["25%","50%","75%","100%","150%"],1,4)],
    edge:"Leave extra headroom",
    draw([q,r,p],f){
      const live=[4,8,16,32][q],root=[0,4,16][r],pct=[25,50,75,100,150][p],k=stepAt(f,17)*4
      function trace(rate:number){
        const room=(live+root)*rate/100
        return {room,cycles:Math.floor(64/room),plot:seq(65,i=>(live+(i?(i-1)%room+1:0))*Mi)}
      }
      const a=trace(100),b=trace(pct)
      let s=memoryLines(a.plot,b.plot,k,"Allowance 100%","Allowance "+pct+"%")
      s+=center(330,242,bytes(k*Mi)+" allocated  ·  Before collection",white,17)
      s+=center(330,274,"Completed by next step  ·  "+Math.floor(k/a.room)+" vs "+Math.floor(k/b.room)+" collections",dim,16)
      return frame(17,s,k?"After "+k+" MiB of allocation, reclaim garbage whenever the allowance is reached. Points show heap just before that check.":"Both runs start with "+live+" MiB live. Roots influence the allowance but are outside the heap totals.",
        ...both("100% · heap peak",Math.max(...a.plot),"Alternative · heap peak",Math.max(...b.plot)),
        "Allowance = (live "+live+" MiB + roots "+root+" MiB) × rate. Reclaim everything above live at the threshold. Over 64 MiB of allocation, count "+a.cycles+" versus "+b.cycles+" collections.")
    },
    idea:"A collector can trade spare heap for time between collections. With the same surviving set and allocation volume, a tighter target may require scanning the same live data more often.",
    limit:"This teaching policy is inspired by a growth target. It has no concurrent work, minimum heap, pacer, overshoot or memory limit. A real collector may keep garbage for another cycle. Check heap, roots, pauses, CPU and process residency separately.",
    code:"room = (live + roots) * allowance\nfor allocation in stream:\n    used += allocation\n    if used >= live + room: used = collect()",
    quiz:["Does a lower target remove reachable objects?","No, the surviving set still needs storage","Yes, every live object shrinks with the target","Changing the budget affects how often garbage can be reclaimed. The owners still determine what survives."],refs:["gc","pprof"]
  })
}
