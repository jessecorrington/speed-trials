namespace Guide {
  define({
    id:"allocation",title:"Where do the temporary bytes live?",
    lead:"A command builder needs a pointer and a length for every argument. Give the common case a few local slots and watch what happens when the last argument no longer fits.",
    knobs:[range("Arguments",1,12,6,9),range("Inline capacity",1,12,8,8),choice("Pointer width",["32 bits","64 bits"],1,1)],
    edge:"Cross the eighth slot",
    draw([n,cap,bits],f){
      const unit=bits?16:8,off=n>cap,k=clamp(f,1,n+1),filled=Math.min(k,n),done=k>n
      const capacity=Math.max(n,cap),overflow=off&&k>cap
      let s=heading(24,"Per-argument allocation",plural(filled+Number(done),"call"),orange)
      s+=tiles(24,49,474,41,capacity,i=>i<filled?orange:ghost,i=>i<n?i+1:"",done?-1:k-1)
      s+=arrow(509,69,536,69,done?orange:edge)+box(549,49,86,41,done?orange:ghost)+center(592,70,"Output",done?ink:dim,16)
      s+=line(26,119,634,119)+heading(151,"Bounded local array",overflow?"Fallback":bytes(cap*unit)+" reserved",overflow?orange:mint)
      s+=tiles(24,179,474,41,capacity,i=>i>=cap?(i<filled?orange:shadow):overflow?edge:i<filled?mint:ghost,
          i=>i<cap||i<filled?i+1:"",done?-1:k-1)
      s+=arrow(509,199,536,199,done?mint:edge)+box(549,179,86,41,done?mint:ghost)+center(592,200,"Output",done?ink:dim,16)
      const cut=24+474*cap/capacity
      s+=line(cut,169,cut,231,sand,2)+end(cut,248,"Limit "+cap,sand,16)
      s+=legend(285,[["Heap request",orange],["Local slot",mint],["Unused",ghost]])
      return frame(n+1,s,done?(off?"The fallback rebuilds all the arguments, then allocates the output.":"One allocation for the owned output survives. The local slots expire on return."):
          overflow?"Capacity exceeded. The generic formatter starts over with its original arguments.":"Argument "+k+" occupies "+unit+" bytes of pointer and length metadata. The payload stays with its owner.",
        ["Separate requests",n+1],["With local slots",off?n+1:1],
        "One heap request per argument plus one for the final result. The local array reserves "+cap+" × "+unit+" = "+bytes(cap*unit)+" even for a short request. "+
        (off?"Overflow pays the original allocation cost and a partial scan.":"All arguments fit, so the scratch space needs no heap calls."))
    },
    idea:"A fixed local array has a lifetime the caller can understand. In ordinary C builds the compiler can reserve its space as part of the function frame. A heap allocation can outlive the function and needs an ownership and release plan. If the final size is known, reserving it once can avoid repeated growth too.",
    limit:"The colored blocks count requests in a simplified formatter. Real allocators may reuse a thread-local block. Real compilers can eliminate a temporary or add padding. For hiredis, inspect the generated frame and the intercepted calls separately. A local pointer must never escape its lifetime.",
    code:"if simple(args) and len(args) ≤ capacity:\n    fill local pointer_length_pairs\n    return encode_once(pairs)\nreturn general_formatter(original_args)",
    quiz:["The ninth argument falls back. What cost can remain?","The local frame and a repeated scan","The result becomes free","Falling back can preserve correctness yet retain the frame and the work already spent recognizing the prefix."],
    refs:["malloc","gc"]
  })
  define({
    id:"lifetime",title:"One surviving reference keeps what alive?",
    lead:"Allocate a request in one arena and reclaim it in a single operation. Now let one result escape. The size of the result and the size of the memory it pins are different quantities.",
    knobs:[range("Objects per request",2,12,8,12),range("Survivors",0,2,0,1),range("Bytes per object",16,128,48,96," B",16)],
    edge:"Retain one object",
    draw([n,kept,size],f){
      const k=clamp(f,1,4),finished=k>=3,released=k===4
      const one=released?0:finished?kept:n,bulk=released||finished&&!kept?0:n
      let s=heading(26,"Individual blocks",bytes(one*size)+" live",ice)
      s+=tiles(24,52,612,48,n,i=>i>=one?ghost:i<kept&&k>1?sand:ice,i=>i<one?i+1:"·")
      s+=heading(145,"One request arena",bytes(bulk*size)+" held",mint)
      s+=box(22,168,616,61,bulk?mint:edge,8)+tiles(26,173,608,51,n,i=>!bulk?ghost:i<kept&&k>1?sand:finished?edge:mint,
        i=>!bulk?"·":finished&&i>=kept?"×":i+1)
      s+=legend(276,[["Escaped",sand],["Dead but held",edge],["Released",ghost]])
      return frame(4,s,["The request creates "+n+" equal objects. Assume one backing allocation for a perfectly sized arena.",
        kept?"The caller saves "+plural(kept,"reference")+". Follow the yellow slots past the end of this request.":"The caller saves no references. Every object can die together.",
        kept?"Unused arena slots remain reserved while a reference is live. Releasing them now would break that reference.":"All objects have expired. Both policies can release the storage.",
        "All borrowers have finished. An arena can be released or reused. Reuse may keep its capacity resident."][k-1],
        ["Held at return · blocks",bytes(kept*size)],["Held at return · arena",bytes(kept?n*size:0)],
        "At return, individual owners keep "+kept+" × "+size+" B. The arena retains "+(kept?"all "+n+" objects until its last borrower finishes.":"nothing because the request owns every object."))
    },
    idea:"An arena groups objects by when they die. Advancing a cursor inside one backing allocation can replace many allocator calls. When everything expires together, one reset reclaims the whole region. A bounded pool instead keeps a block for the next request.",
    limit:"A dangling pointer in C is a bug. The model assumes a correct owner extends the entire arena lifetime. In other designs, copying the small result out or making it independently owned is preferable. Released storage can also stay in the allocator, so resident memory may differ.",
    code:"arena = begin_request()\nresult = compute(arena)\nowned = copy_out(result)\nrelease_after_last_borrower(arena)",
    quiz:["When is a bulk reset safe?","After the last borrower releases its reference","At the end of the handler, unconditionally","A background task may keep borrowing memory after the handler returns. The lifetime follows that task too."],
    refs:["arena","jemalloc"]
  })
  define({
    id:"allocator",title:"Why can one extra byte cost sixteen?",
    lead:"An allocator can round requests up to a size class. Move a request across a class boundary and see how much space is held inside allocated blocks.",
    knobs:[range("Requested size",1,96,33,64," B"),choice("Class spacing",["8 bytes","16 bytes","32 bytes"],1,2),range("Live objects",1,12,9,8)],
    edge:"Land on a boundary",
    draw([size,sel,n],f){
      const q=[8,16,32][sel],block=Math.ceil(size/q)*q,k=clamp(f,1,n)
      let s=heading(24,"Rounded block",size+" requested · "+block+" reserved")
      s+=box(25,51,610,47,ghost)+box(25,51,610*size/96,47,mint,2)
      s+=box(25+610*size/96,51,610*(block-size)/96,47,orange,2)
      s+=rep(96/q+1,i=>line(25+610*i*q/96,46,25+610*i*q/96,103,shadow,2))
      s+=heading(139,"Live objects",bytes(k*(block-size))+" inside blocks",orange)
      s+=rep(n,i=>{
        const x=26+i%6*103,y=165+Math.floor(i/6)*44
        return box(x,y,93,33,ghost,5)+(i<k?box(x,y,93*size/block,33,mint,3)+box(x+93*size/block,y,93*(block-size)/block,33,orange,3):"")
      })
      s+=legend(278,[["Payload",mint],["Class slack",orange],["Not allocated",ghost]])
      return frame(n,s,"Request "+k+" uses a "+block+"-byte block. "+plural(block-size,"byte")+" inside this block cannot serve another request.",
        ["Requested",bytes(n*size)],["Rounded capacity",bytes(n*block)],
        "Round "+size+" up to a multiple of "+q+". Across "+plural(n,"object")+", the unused capacity is "+bytes(n*(block-size))+" ("+fmt(100*(block-size)/block)+"% of reserved bytes).")
    },
    idea:"Size classes let an allocator reuse common block sizes. Internal fragmentation is space left over inside a live block. External fragmentation is a different problem, where free areas cannot satisfy the next request in their current layout.",
    limit:"These regular size classes are illustrative. Real allocators have their own size tables, alignment, metadata, caches and policies for returning pages. Moving to a custom allocator also changes contention and cross-thread frees. Check an actual size histogram before changing the allocator.",
    code:"q = class_spacing\nrounded = ceil(requested / q) × q\nslack = live_count × (rounded − requested)",
    quiz:["A block holds exactly its requested bytes. What can still waste space?","Partly occupied pages or cached free blocks","Nothing, the process must use exactly that many bytes","Class slack is one component. Free blocks, allocator metadata and page granularity are outside this diagram."],
    refs:["jemalloc","malloc"]
  })
  define({
    id:"runtime",title:"When does the collector get another turn?",
    lead:"Temporary objects can disappear quickly and still create work for a garbage collector. Compare two allocation rates under the same simple collection rule.",
    knobs:[range("Temporary heap per request",1,8,6,2," KiB"),range("Allocation budget",8,32,16,32," KiB",4),range("Reusable buffer",0,8,4,8," KiB")],
    edge:"Give the buffer little work",
    draw([rate,budget,pool],f){
      const n=16,k=clamp(f,1,n)
      function trace(r:number,floor:number){
        let used=0
        const sizes=[floor],collections:number[]=[]
        for(let i=1;i<=n;i++){used+=r;sizes.push(floor+used);if(used>=budget){collections.push(i);used=0}}
        return {sizes,collections}
      }
      const a=trace(rate,0),b=trace(Math.max(0,rate-pool),pool)
      const max=budget+pool+rate
      let s=""
      for(const [i,data] of [a,b].entries()){
        const y=16+131*i,c=i?mint:orange
        s+=text(26,y+9,i?"Reuse one buffer":"Allocate each time",white,20)
        s+=end(634,y+9,plural(data.collections.length,"collection"),c)
        s+=line(29,y+105,630,y+105)
        s+=line(29,y+105-(budget+(i?pool:0))*66/max,630,y+105-(budget+(i?pool:0))*66/max,edge,1.5,"4 5")
        s+=rep(n,j=>box(36+37.6*j,y+105-data.sizes[j+1]*66/max,23,66*data.sizes[j+1]/max,j<k?c:ghost,3))
        s+=data.collections.map(j=>circle(47+(j-1)*37.6,y+116,4.5,sand)).join("")
        s+=line(47+(k-1)*37.6,y+35,47+(k-1)*37.6,y+109,white,2)
      }
      s+=legend(286,[["Collection",sand],["Future request",ghost],["Selected",white]])
      return frame(n,s,"Request "+k+" reaches "+a.sizes[k]+" KiB before collection and "+b.sizes[k]+" KiB with reuse. "+(a.collections.includes(k)?"The first path collects here.":"The first path stays below its budget."),
        ["Collections · temporary",a.collections.length],["Collections · reuse",b.collections.length],
        "Collect at request boundaries after at least "+budget+" KiB of new garbage. The pool keeps "+pool+" KiB live throughout, reducing per-request garbage from "+rate+" to "+Math.max(0,rate-pool)+" KiB.")
    },
    idea:"This toy collector reclaims all temporary objects at once. The yellow dots mark collections. A real collector may trace reachable pointers, run concurrently with the program and adjust its goal to the live heap and available memory.",
    limit:"The model ignores initial pool allocation, root scanning, generations and concurrent work. Fewer collections can coincide with a larger live set. Record allocation rate, live memory, collector CPU and pause distribution separately. Keep cold compilation, cache warm-up and steady-state results in distinct runs.",
    code:"for request in requests:\n    garbage += max(0, scratch_needed − pool)\n    if garbage ≥ budget:\n        collect_dead_objects()\n        garbage = 0",
    quiz:["A pool cuts collection count to zero here. What remains?","A live buffer that occupies memory","Proof that all pause time disappeared","The simulation counts threshold crossings only. A real runtime can collect for other reasons, and the pool remains live."],
    refs:["gc","arena"]
  })
}
