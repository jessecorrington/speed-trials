namespace Guide {
  illustrate({
    id:"classes",title:"Can one byte save a whole size class?",
    lead:"A small allocator offers slots in fixed steps. Reduce a request byte by byte. Notice when the allocator hands out exactly the same block and when it crosses a boundary.",
    knobs:[range("Original request",17,80,33,47," B"),range("Remove",1,16,1,8," B"),choice("Class spacing",["8 B","16 B","32 B"],1,1)],
    edge:"Stay inside one class",
    draw([n,cut,q],f){
      const unit=[8,16,32][q],k=stepAt(f,cut+1),now=n-k,cap=ceilTo(n,unit),newCap=ceilTo(n-cut,unit)
      let s=heading(24,"One request",bytes(now)+" → "+bytes(ceilTo(now,unit)),mint)
      const x=(i:number)=>62+540*i/96,y=(i:number)=>189-124*i/96
      s+=line(62,190,605,190)+line(62,64,62,190)
      s+=rep(96/unit,i=>line(x(i*unit),y((i+1)*unit),x((i+1)*unit),y((i+1)*unit),ice,3)+line(x(i*unit),y(i*unit),x(i*unit),y((i+1)*unit),edge,2,"3 4"))
      s+=rep(4,i=>end(49,y(32*i),32*i,dim,14))
      s+=center(338,202,"Requested bytes →   /   Slot capacity ↑",dim,14)
      s+=line(x(now),y(ceilTo(now,unit)),x(now),190,mint,2,"4 4")
      s+=circle(x(n),y(cap),7,orange)+circle(x(now),y(ceilTo(now,unit)),5,mint,white)
      s+=band(26,215,608,30,[[now,mint],[ceilTo(now,unit)-now,sand]],cap)
      s+=memLegend([["Original",orange],["Request",mint],["Internal waste",sand]])
      return frame(cut+1,s,"Remove "+bytes(k)+". "+bytes(now)+" rounds up to "+bytes(ceilTo(now,unit))+". "+(ceilTo(now,unit)===cap?"Same capacity so far.":"Every live object can now occupy a smaller slot."),
        ...both("1,024 original slots",cap*Ki,"1,024 smaller requests",newCap*Ki),
        "Round each request to the next multiple of "+unit+" B, including exact fits. "+bytes(cut)+" less per request changes slot capacity by "+bytes(cap-newCap)+" each.")
    },
    idea:"Allocators often serve small objects from a limited set of sizes. A source-level reduction matters to occupied space only if the actual request, including headers and alignment, can use a smaller class.",
    limit:"This staircase is illustrative. Real classes can be irregular and depend on build, alignment and allocator. Compare usable sizes and live counts separately from arena retention, resident pages and allocator metadata.",
    code:"before = observed_class(original_request)\nafter = observed_class(reduced_request)\ncompare(live_objects * before, live_objects * after)",
    quiz:["A request falls from 47 B to 39 B in 16 B steps. What changes?","Both still use a 48 B slot","Every slot releases eight bytes","Both requests fall between 33 and 48 B. The unused part of each slot grows."],refs:["jemalloc","allocator"]
  })
  illustrate({
    id:"slabs",title:"How can eight objects occupy eight pages?",
    lead:"Fill eight slabs, then retire the short-lived objects. Compare survivors spread across slabs with the same objects placed together at allocation time.",
    knobs:[range("Survivors",1,32,8,32),choice("Slots per slab",["4","8","16"],1,0),choice("Slab capacity",["4 KiB","16 KiB","64 KiB"],0,0)],
    edge:"Keep every slot",
    draw([n,q,w],f){
      const slots=[4,8,16][q],size=[4,16,64][w]*Ki,k=stepAt(f,4),a=Math.min(n,8),b=Math.ceil(n/slots)
      function row(y:number,packed:boolean){
        const used=packed?b:a
        let s=heading(y,packed?"Grouped by lifetime":"Spread across slabs",plural(k<2?8:used,"nonempty slab"),packed?mint:orange)
        s+=rep(8,i=>{
          const keep=(j:number)=>(packed?i*slots+j:j*8+i)<n,x=24+76.5*i
          return box(x,y+20,71,69,k===3&&i>=used?shadow:ghost,6,k>=2&&i<used?packed?mint:orange:edge)
            +cells(x+5,y+25,61,59,4,slots/4,j=>k===0?ice:keep(j)?packed?mint:orange:k===1?ice:i>=used&&k===3?shadow:edge)
        })
        return s
      }
      const s=row(23,false)+row(143,true)+memLegend([["Short-lived",ice],["Scattered",orange],["Grouped",mint],["Vacant",edge]])
      return frame(4,s,["Both allocators fill "+plural(8*slots,"slot")+". Each slab holds "+slots+" objects.",
        "Mark "+plural(n,"object")+" to keep. One placement cycles across slabs. The other fills one slab at a time.",
        "Free all the short-lived objects. A single occupied slot can keep its slab in use.",
        "Only completely empty slabs are eligible for release here. The payload of the survivors is identical."][k],
        ...both("Nonempty · scattered",a*size,"Nonempty · grouped",b*size),
        "Scattering touches min("+n+", 8) slabs. Grouping needs "+n+" divided by "+slots+", rounded up. Multiply nonempty slabs by "+bytes(size)+".")
    },
    idea:"A page of mostly free slots can still be unavailable to another size class. Separating long-lived objects while allocating can let whole slabs empty together.",
    limit:"Placement here is known in advance. A real allocator may cache empty slabs, decommit subranges or have other users. Grouping can waste space if lifetimes differ from expectations. Moving live objects requires safe reference updates.",
    code:"pool = long_lived if escapes_request else temporary\nobject = pool.allocate()\nwhen_request_finishes:\n    release_temporary_objects()",
    quiz:["Why is one free slot different from a free slab?","Another live object can still need the same slab","Every free slot releases a complete physical page","A slot can be reusable by the allocator while its slab stays in service."],refs:["slabs","jemalloc"]
  })
  illustrate({
    id:"stacks",title:"How deep is the scratch buffer?",
    lead:"Each recursive frame has 128 bytes of bookkeeping and a temporary array. Trace the deepest chain, then decide whether callers can give up the array before calling their child.",
    knobs:[range("Call depth",1,10,6,6),range("Scratch per call",1,8,4,4," KiB"),choice("Caller after return",["Done with scratch","Reads scratch again"],0,1)],
    edge:"Keep a caller’s data live",
    draw([n,w,live],f){
      const k=stepAt(f,2*n-1),depth=n-Math.abs(n-1-k),unit=w*Ki
      let s=heading(21,"Depth "+depth+" / "+n,live?"Data survives call":"Last use before call",live?orange:mint)
      s+=center(165,46,"One array per call",orange,16)+center(494,46,live?"Reuse would be unsafe":"One shared array",mint,16)
      function stack(x:number,reuse:boolean){
        const share=reuse&&!live
        return rep(n,i=>{
          const y=219-17*i
          return box(x,y,38,14,i<depth?ice:ghost,2)
            +box(x+42,y,236,14,i<depth&&(!share||i===0)?reuse?mint:orange:ghost,2)
            +(share&&i===0?center(x+160,y+7,"Shared",ink,12):"")
        })+center(x+139,250,bytes(depth*128+(share?1:depth)*unit),reuse?mint:orange,18)
      }
      s+=stack(26,false)+stack(355,true)+memLegend([["Frame",ice],["Per-call",orange],["Safe plan",mint]])
      return frame(2*n-1,s,k<n?(live?"A caller needs its values on return. Keep each active array separate.":"Finish the current scratch work before descending. A child can reuse that workspace."):"Return to depth "+depth+". Completed frames no longer contribute to the live chain.",
        ...both("Per-frame scratch",n*(128+unit),"Safe workspace plan",n*128+unit*(live?n:1)),
        "At depth "+n+" count "+n+" × 128 B of frame data plus "+(live?n:1)+" × "+bytes(unit)+" workspace on the right. The chosen plan includes the workspace wherever it is allocated.")
    },
    idea:"Putting a temporary on the stack changes where it lives. The maximum number of simultaneously live instances determines how much storage it can require. Explicit reuse needs proof that an older call will never read it again.",
    limit:"Assume no inlining, frame reuse or compiler elimination. Real stacks have guards, alignment and growth policies. Check generated frames, asynchronous callbacks, recursion limits and concurrent chains. Keep unbounded inputs off fixed stacks.",
    code:"visit(node, work):\n    finish_local_work(node, work)\n    if no_more_reads(work):\n        for child in node: visit(child, work)",
    quiz:["When does one shared workspace change the answer incorrectly?","A caller reads its old data after recursion","The caller finishes all reads before descending","The child can overwrite bytes that the caller still needs."],refs:["threads","gc"]
  })
  illustrate({
    id:"purge",title:"Why is memory still resident after free?",
    lead:"A burst touches sixteen anonymous pages. Let some pages go idle. Follow what changes when the allocator keeps them, discards a subset, then needs a few again.",
    knobs:[range("Pages freed",1,16,12,12),range("Pages to discard",0,16,10,12),range("Idle pages reused",0,16,2,12)],
    edge:"Touch discarded pages again",
    draw([free,demand,reuse],f){
      const d=Math.min(free,demand),again=Math.min(free,reuse),k=stepAt(f,5),w=4*Ki
      const resident=(i:number)=>k<2||i>=d||k===4&&i<again
      const app=(i:number)=>k===0||i>=free||k===4&&i<again
      const count=seq(16,i=>resident(i)?1:0).filter(Boolean).length
      let s=heading(24,"Keep resident",bytes(16*w),orange)
      s+=tiles(24,52,612,55,16,i=>app(i)?ice:orange)
      s+=heading(150,"Discard up to "+plural(demand,"page"),bytes(count*w),mint)
      s+=tiles(24,178,612,55,16,i=>!resident(i)?ghost:!app(i)?orange:k===4&&i<d?mint:ice)
      s+=memLegend([["In use",ice],["Idle",orange],["Discarded",ghost],["Refault",mint]])
      return frame(5,s,["All pages are present after a write to each one.",
        "The application releases "+plural(free,"page")+". The allocator can reuse them while the resident total stays unchanged.",
        "Discard the first "+plural(d,"idle page")+" immediately under the example policy.",
        "Observe residency at the end of the idle interval. This is the point used for the totals.",
        "Reuse "+plural(again,"page")+" from the left. "+plural(Math.min(again,d),"discarded page")+" must be backed again."][k],
        ...both("Keep · idle",16*w,"Discard · idle",(16-d)*w),
        "16 pages × 4 KiB initially. Only min("+free+", "+demand+") pages can be discarded. Reuse is capped by the freed count and happens after the idle observation.")
    },
    idea:"Application ownership, allocator availability and physical residency change at different times. A policy that discards free memory can lower the idle resident set while increasing later fault and initialization work.",
    limit:"The example assumes an immediate successful discard of eligible private anonymous pages with no competing reclaim, huge pages or shared mappings. Lazy reclamation has different semantics. Check real resident counters, system pressure and reuse latency.",
    code:"release_objects()\nobserve_allocator_free_bytes()\napply_supported_purge_policy()\nobserve_idle_residency_and_next_burst()",
    quiz:["Does returning a block to the allocator prove RSS fell?","No, freed pages can stay resident","Yes, a free always unmaps memory","An allocator can reuse an available block without relinquishing the page to the operating system."],refs:["advice","allocator","smaps"]
  })
}
