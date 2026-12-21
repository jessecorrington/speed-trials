namespace Guide {
  define({
    id:"sharing",title:"Why do independent counters fight?",
    lead:"Two threads own separate counters. Step between their writes and see how a single shared cache line can pass from one core to the other.",
    knobs:[range("Distance between counters",0,128,8,0," B",8),choice("Line width",["32 B","64 B","128 B"],1,1),range("Writes before switching",1,6,1,3)],
    edge:"Update the same word",
    draw([distance,sel,burst],f){
      const width=[32,64,128][sel],same=distance<width,k=clamp(f,1,12)-1,writer=(i:number)=>Math.floor(i/burst)%2
      const turns=Math.floor(11/burst),c=writer(k)?ice:mint
      let s=node(25,15,172,72,"Core A","Counter A",mint,writer(k)===0)
      s+=node(463,15,172,72,"Core B",distance?"Counter B":"Counter A",ice,writer(k)===1)
      s+=center(330,38,same?"One line":"Two lines",white,20)
      s+=center(330,66,"Write "+(k+1)+" / 12",dim,17)
      const pos=writer(k)?549:111,target=same?330:writer(k)?479:181
      s+=journey(pos,93,target,140,.5,c)
      if(same){
        s+=box(27,150,606,43,c,7)+center(330,172,distance?"A and B share a "+width+" B line":"Both writers modify A",ink,21)
      }else{
        s+=tag(26,149,298,"A · line 0",mint,44)+tag(336,149,298,"B · line "+Math.floor(distance/width),ice,44)
      }
      s+=tiles(23,233,614,43,12,i=>i<=k?(writer(i)?ice:mint):ghost,i=>writer(i)?"B":"A",k)
      if(same)s+=rep(11,i=>writer(i)!==writer(i+1)?circle(23+(i+1)*614/12,220,4,i<k?orange:edge):"")
      return frame(12,s,"Core "+(writer(k)?"B":"A")+" writes. "+(same&&k&&writer(k)!==writer(k-1)?"The other core held this line. Ownership changes here.":!distance?"This is true sharing. Padding cannot split a single word.":"No ownership change between cores on this step."),
        ["Current · handoffs",same?turns:0],["With separate lines",distance?0:"Same word"],
        "Start with an aligned field, no owner and 12 writes. Count a handoff when the next writer needs the same line a different core owns. "+(distance?"Padding costs space.":"To update one shared counter, use a correct synchronization protocol."))
    },
    idea:"Coherence operates on a unit larger than a counter. On a write-invalidate machine, a core writing one field can invalidate another core’s copy of its neighbor. Two independent writers can therefore interfere even when their program has no shared variable.",
    limit:"This is an ownership trace, not a coherence protocol simulator. It omits stores buffered by the CPU, additional readers and scheduler placement. Verify actual addresses and cache-to-cache traffic. For one logically shared value, consider local accumulation only if readers can tolerate the merge semantics.",
    code:"worker_a: increment(own_slot[0])\nworker_b: increment(own_slot[1])\njoin_workers()\ntotal = sum(own_slot)",
    quiz:["Both cores increment the exact same word. Will line padding separate them?","No. That is true sharing.","Yes, if the next field starts on a new line.","The word still needs synchronization. Separating unrelated hot fields addresses a different problem."],
    refs:["false","memory"]
  })
  define({
    id:"tiles",title:"Can the next pass stay in cache?",
    lead:"Apply two independent passes to eight lines. Compare a complete sweep with finishing a small tile before moving on. Each step processes one cache line.",
    knobs:[range("Lines in a tile",1,8,3,6),range("Cache capacity",1,8,4,3," lines"),choice("Passes",["2","3","4"],0,1)],
    edge:"Overflow the cache",
    draw([tile,n,extra],f){
      const passes=extra+2
      function order(width:number){
        const a:number[]=[]
        for(let start=0;start<8;start+=width)
          for(let p=0;p<passes;p++)a.push(...seq(Math.min(width,8-start),i=>i+start))
        return a
      }
      const full=order(8),split=order(tile),a=lru(full,n),b=lru(split,n),k=clamp(f,1,a.length)-1
      let s=""
      for(const [j,t] of [a,b].entries()){
        const y=5+137*j,lo=Math.floor(k/8)*8
        s+=heading(y+18,j?"Finish each tile":"Complete each pass",plural(t[k].misses,"miss","misses")+" so far",orange)
        s+=tiles(23,y+43,614,38,8,i=>i+lo>k?ghost:t[i+lo].hit?mint:orange,i=>t[i+lo].key,k-lo)
        s+=note(25,y+109,"Resident lines")
        s+=tiles(170,y+94,465,30,n,i=>i<t[k].live.length?ice:ghost,i=>t[k].live[i]??"·")
      }
      s+=legend(287,[["Line hit",mint],["Line miss",orange],["Most recent first",ice]])
      return frame(a.length,s,"Access "+(k+1)+". The full sweep "+(a[k].hit?"hits":"misses")+" line "+a[k].key+". The tiled sweep "+(b[k].hit?"hits":"misses")+" line "+b[k].key+". The strip shows eight accesses at a time.",
        ["Sweep · total misses",a[a.length-1].misses],["Tiles · total misses",b[b.length-1].misses],
        "Both traces touch 8 × "+passes+" lines, starting empty. Each reference promotes its line. Once the cache fills its "+plural(n,"slot")+", the least recent line leaves. The last tile may be smaller.")
    },
    idea:"Blocking changes the order in which you revisit the same data. If the tile fits in a cache, its second pass can reuse the first pass’s lines. A tile that spans too many lines can evict its own starting point before reuse.",
    limit:"The simulation assumes a fully associative LRU cache and no other data. Include output arrays, scratch storage and other workers in the working set. A pass that needs all previous outputs cannot be freely interleaved with the first one.",
    code:"for tile in partition(input, width):\n    transform(tile)\n    consume(tile)   // depends only on this tile",
    quiz:["Why might a tile sized to the full L1 capacity still miss?","Other live data and mapping conflicts compete for space","An L1 can never serve a second read","A real cache has sets and other occupants. The useful capacity for one tile can be smaller than the nominal capacity."],
    refs:["memory","intel"]
  })
  define({
    id:"copies",title:"How many times did the payload move?",
    lead:"Follow one payload through a chain of intermediate buffers. A reused buffer can save an allocation while every byte still takes the same trip.",
    knobs:[range("Intermediate buffers",0,3,2,0),range("Payload",1,64,16,4," KiB"),choice("Final buffer",["Overwrite directly","Zero then overwrite"],1,0)],
    edge:"Remove the extra passes",
    draw([temp,amount,zero],f){
      const hops=temp+1,steps=hops+zero,k=clamp(f,1,steps),payload=amount*1024
      let s=heading(24,"Staged output",bytes((hops*2+zero)*payload)+" touched",orange)
      const gap=606/(temp+2),idx=k-1-zero
      for(let i=0;i<=hops;i++){
        const x=27+i*gap
        if(i<hops)s+=arrow(x+gap-32,84,x+gap-8,84,k>i+zero?orange:edge)
        const active=k<=zero?i===hops:i===idx||i===idx+1
        s+=box(x,54,gap-38,59,active?orange:ghost,7)
        s+=center(x+(gap-38)/2,84,i===0?"Input":i===hops?"Output":"Temp "+i,active?ink:white,17,gap-46)
      }
      s+=heading(162,"Direct output",bytes(2*payload)+" touched",mint)
      s+=tag(28,191,141,"Input",mint,51)+journey(183,217,475,217,.5,k===1?mint:edge)+tag(491,191,141,"Output",mint,51)
      s+=center(330,197,bytes(payload),mint,16)
      s+=note(28,278,"One payload read plus one write per copy")
      return frame(steps,s,k<=zero?"Initialize the destination. This adds a full write before any useful data arrives.":"Copy "+(idx+1)+" reads "+bytes(payload)+" and writes "+bytes(payload)+". A pool would still perform this transfer.",
        ["Staged · logical traffic",bytes((2*hops+zero)*payload)],["Direct · logical traffic",bytes(2*payload)],
        plural(hops,"payload copy","payload copies")+" × 2 sides × "+amount+" KiB"+(zero?" + "+amount+" KiB of initialization":"")+". Direct emission assumes the caller overwrites all required bytes, including any padding that must be initialized.")
    },
    idea:"Count explicit copies, conversion buffers and initialization as separate passes. Writing the final representation directly into owned output can remove a pass. Reusing scratch can reduce allocator work without changing how many bytes are read or written.",
    limit:"The figure counts logical accesses. Cache reuse, write allocation and optimized instructions can change memory-bus traffic. A temporary can be necessary for overlapping input, rollback on failure or hiding partially written output. Never expose stale bytes.",
    code:"staged: encode(input, temporary)\n        copy(temporary, output)\ndirect: encode_into_checked_space(input, output)",
    quiz:["A scratch pool removes malloc. How many copies does that guarantee disappear?","Zero","One per pool hit","Storage reuse changes who allocates. It does not change the producer’s destination by itself."],
    refs:["memory","slices"]
  })
  define({
    id:"cpu_copy",title:"When is a copy a snapshot?",
    lead:"Loop over four slice headers. A Go array expression can supply a copied snapshot. A slice expression can keep reading the original array. Change the next slot during the loop.",
    knobs:[choice("Replace slot 2",["Never","After reading slot 1"],0,1),choice("Word width",["4 bytes","8 bytes"],1,1),range("Visited nodes",1,8,1,4)],
    edge:"Mutate the next slot",
    draw([change,width,n],f){
      const k=clamp(f,1,4),per=(width?8:4)*3*4
      const other=change&&k>=2
      const row=(y:number,title:string,live:boolean,c:string)=>text(26,y+20,title,white,19)+
        tiles(206,y,426,43,4,i=>i===1&&live&&other?orange:i===k-1?c:ghost,i=>i===1&&live&&other?"X":"ABCD"[i],k-1)
      let s=heading(23,"Four slice headers",bytes(per)+" per array")
      s+=row(51,"Source",true,ice)+arrow(90,101,90,120,edge)+row(128,"Snapshot",false,sand)
      s+=row(199,"Live view",true,mint)
      s+=center(330,275,other?"The next header changed. The copy did not.":"The headers refer to the same backing data.",other?orange:dim,18,602)
      return frame(4,s,"Slot "+k+". The snapshot sees "+"ABCD"[k-1]+", the view sees "+(other?"AXCD":"ABCD")[k-1]+". "+(change&&k===1?"Next, replace slot 2.":"Only the headers are copied."),
        ["Snapshot · header bytes",bytes(per*n)],["View · array copies",0],
        "4 headers × 3 words × "+(width?8:4)+" B × "+plural(n,"node")+". This counts a materialized header-array copy at each node. It excludes the view descriptor and any underlying elements.")
    },
    idea:"Go range semantics depend on the expression being evaluated. In this two-variable loop a copied array can preserve all four headers. Iterating a slice uses its backing array. A slice header carries a data pointer, length and capacity in the illustrated implementation. This is a shallow snapshot.",
    limit:"The change is safe only if the contract tolerates the view. In the chi example, inspect whether any callback can replace a header during traversal. Look for actual moves in optimized output. Heap allocation counts alone miss this cost. Concurrent unsynchronized mutation is outside the model.",
    code:"for i, group := range node.children { … }\nfor i, group := range node.children[:] { … }\n// Compare output after replacing a later header.",
    quiz:["If an element behind a slice header changes, is the array copy isolated?","No. Both headers can reference the same data.","Yes. Array copies recursively clone all storage.","An array copy copies the headers by value. It does not recursively duplicate their backing arrays."],
    refs:["go","slices"]
  })
}
