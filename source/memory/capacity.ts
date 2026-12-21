namespace Guide {
  illustrate({
    id:"reserve",title:"Can a size hint raise the peak?",
    lead:"Append records one by one. At each growth, the new allocation and its predecessor briefly coexist. Try a precise hint, an underestimate and a large overestimate.",
    knobs:[range("Records appended",1,24,15,6),range("Initial reservation",0,48,15,40),choice("Record width",["8 B","64 B","1 KiB"],1,1)],
    edge:"Reserve for a rare burst",
    draw([n,hint,w],f){
      const width=[8,64,Ki][w],k=stepAt(f,n+1)
      function grow(cap:number){
        let copies=0
        return seq(n+1,i=>{
          const old=cap,move=i>cap
          if(move){cap=Math.max(1,cap*2);copies+=old}
          return {cap,overlap:move?old:0,peak:width*(cap+(move?old:0)),copies}
        })
      }
      const a=grow(0),b=grow(hint),max=Math.max(...[...a,...b].map(v=>v.peak))
      let s=heading(24,"Record "+k+" of "+n,bytes(width)+" per record",ice)
      function row(y:number,name:string,v:(typeof a)[0],col:string){
        return text(26,y,name,white,18)+end(634,y,"Capacity "+v.cap+"  /  "+bytes(v.peak)+" at step",col,16)
          +band(26,y+16,608,31,[[k*width,col],[(v.cap-k)*width,edge],[v.overlap*width,sand]],max)
          +text(26,y+66,"Copied so far  "+bytes(width*v.copies),dim,16)
      }
      s+=row(62,"Start empty",a[k],orange)+row(164,"Reserve "+hint,b[k],mint)
      s+=memLegend([["Empty start",orange],["With hint",mint],["Spare",edge],["Old buffer",sand]])
      return frame(n+1,s,k?"Append #"+k+". "+(a[k].overlap||b[k].overlap?"The old buffer stays live while its contents move. Release it after the copy.":"No old buffer needs to be copied on this step."):"Only the hint allocates up front. It reserves "+bytes(hint*width)+" before the first append.",
        ...both("Empty start · peak",Math.max(...a.map(v=>v.peak)),"With hint · peak",Math.max(...b.map(v=>v.peak))),
        "Double capacity from a minimum of one. Take the maximum of (old + new slots during growth) × "+bytes(width)+" across all steps. Final capacities are "+a[n].cap+" and "+b[n].cap+" records.")
    },
    idea:"An accurate estimate avoids replacement buffers. An oversized estimate reserves space even on a short request. An undersized estimate can change which doubling boundary the last append crosses.",
    limit:"Growth here always moves the buffer. Real runtimes may extend in place, round capacities differently or defer physical commitment. Compare the full request distribution and any work needed to learn the length.",
    code:"out = vector_with_capacity(checked_hint)\nfor record in input:\n    out.push(record)\nobserve_growth_and_final_capacity(out)",
    quiz:["Why can peak capacity exceed the final capacity?","Old and new storage can overlap during growth","Only unused slots count toward the peak","A moving resize needs a destination before it can release the source."],refs:["vector","slices"]
  })
  illustrate({
    id:"trim",title:"Does shortening a buffer release it?",
    lead:"A large burst leaves a small result. Compare keeping the old allocation with moving the result to an exact-size buffer. Watch both the move and the following idle period.",
    knobs:[range("Burst capacity",1,16,8,8," MiB"),range("Result size",1,8,1,2," eighths"),choice("Other owner",["None","Holds old buffer"],0,1)],
    edge:"Keep the old allocation pinned",
    draw([n,portion,alias],f){
      const cap=n*Mi,size=cap*portion/8,k=stepAt(f,5),a=seq(5,()=>cap),b=[cap,cap,cap+size,alias*cap+size,alias*cap+size]
      const s=memoryLines(a,b,k,"Keep capacity","Move survivors")+stepsLabel(["Burst","Shrink","Copy","Drop","Idle"],k)
        +center(330,279,"Result "+bytes(size)+"  /  Other owner "+(alias?"yes":"no"),dim,16)
      return frame(5,s,["The burst fills the original buffer.","Shorten the visible range. The allocation is still present.",
        "Allocate exactly "+bytes(size)+" and copy the result. This is the highest point of the lower-capacity strategy.",
        alias?"Another owner still needs the original allocation.":"Release the final reference to the original buffer.",
        alias?"The small copy costs extra until that other owner finishes.":"Idle capacity now matches the result. A future burst may require another allocation."][k],
        ...both("Keep · idle",cap,"Move · idle",b[4]),
        "Survivors take "+portion+"/8 of "+bytes(cap)+". The move reaches "+bytes(cap+size)+" before release. The idle total counts each allocation that still has an owner.")
    },
    idea:"Length describes useful contents. Capacity describes storage that may remain reserved for future growth. A deliberate move can bound idle capacity when the original buffer has no remaining owners.",
    limit:"Copying can break mutable aliasing. This model assumes exact-size replacement and one idle observation. Shrink requests can be advisory, and the allocator may keep released pages. Account for the next request and the temporary peak.",
    code:"if unusually_large(capacity(buffer)):\n    result = exact_copy(live_range)\n    release_our_reference(buffer)\n    return result",
    quiz:["When is a smaller allocation especially risky?","There is too little headroom to hold both buffers","The result uses fewer bytes than capacity","A move can fail under a tight limit even when the final result would fit."],refs:["vector","slices"]
  })
  illustrate({
    id:"buckets",title:"How many empty buckets are you buying?",
    lead:"Fill two open-addressed tables with the same keys. One allows at most half its slots to fill. Change the other table’s threshold and see where the next doubling falls.",
    knobs:[range("Keys inserted",1,16,11,8),choice("Second limit",["37.5%","62.5%","75%","87.5%"],3,3),choice("Bucket payload",["8 B","16 B","32 B"],1,1)],
    edge:"Stop exactly halfway",
    draw([n,q,w],f){
      const k=stepAt(f,n)+1,payload=[8,16,32][w],limit=[.375,.625,.75,.875][q],width=payload+1
      function capacity(keys:number,load:number){
        let c=4
        while(c*load<keys)c*=2
        return c
      }
      function chart(y:number,load:number,col:string){
        const cap=capacity(k,load)
        return heading(y,fmt(load*100)+"% limit · "+n+" keys",k+" / "+cap+"   ·   "+bytes(cap*width),col)
          +cells(24,y+21,612,77,16,4,i=>i>=cap?shadow:i>=k?ghost:col,k-1,3)
      }
      const s=chart(25,.5,orange)+chart(146,limit,mint)+memLegend([["50% table",orange],["Alternative",mint],["Vacant",ghost],["Unallocated",shadow]])
      const old=capacity(k-1,limit),next=capacity(k,limit)
      return frame(n,s,next!==old?"Key "+k+" forces the second table to double. A moving rehash could hold "+bytes((old+next)*width)+" of bucket storage.":"Key "+k+" fits in the second table. Slots are shown in occupancy order, independent of the hash function.",
        ...both("Half-full limit · final",capacity(n,.5)*width,"Second limit · final",capacity(n,limit)*width),
        "Start at four buckets. Keep doubling until "+n+" keys fit the limit. Each bucket costs "+payload+" B plus 1 control byte, including empty buckets. Compare steady capacity after rehash.")
    },
    idea:"A load factor limits occupancy. A higher threshold can avoid a doubling. At some sizes both settings choose the same capacity. Empty slots buy space to resolve collisions.",
    limit:"This toy table has no deleted entries, padding, header or overflow storage. Real designs can use different growth rules and control groups. Test probes under skew, deletion churn, iteration, rehash peaks and tail latency.",
    code:"while count + 1 > limit * capacity:\n    rehash(capacity * 2)\ninsert_into_free_bucket(key, value)",
    quiz:["Does raising the load threshold always shrink a table?","No, both limits can choose the same capacity","Yes, every key gets a smaller bucket","Thresholds govern when the table grows. They do not change entry width."],refs:["swiss","layout"]
  })
  illustrate({
    id:"csr",title:"When does a sparse matrix get bigger?",
    lead:"Store only the nonzero values in a six-by-eight matrix. Add the column location for each one and an offset for every row boundary, including the end.",
    knobs:[range("Nonzero cells",0,48,10,42),choice("Bytes per value",["4 B","8 B"],1,0),choice("Bytes per index",["2 B","4 B","8 B"],1,2)],
    edge:"Make the matrix nearly full",
    draw([n,v,w],f){
      const k=stepAt(f,6),val=v?8:4,idx=[2,4,8][w],a=48*val,b=n*(val+idx)+7*idx
      const set=seq(48,i=>i*19%48<n),offsets=seq(7,i=>set.slice(0,8*i).filter(Boolean).length)
      const active=seq(8,i=>i).filter(i=>set[k*8+i])
      let s=heading(23,"Row "+(k+1),"Offsets ["+offsets[k]+", "+offsets[k+1]+")")
      s+=cells(23,48,225,187,8,6,i=>set[i]?Math.floor(i/8)===k?mint:ice:ghost,-1,4)+box(22,48+k*187/6,227,187/6,"none",5,white,1.5)
      s+=text(274,61,"Row offsets",dim,16)+tiles(271,80,365,36,7,i=>i===k||i===k+1?mint:ghost,i=>offsets[i])
      s+=text(274,142,"Column indexes · this row",dim,16)+tiles(271,160,365,36,8,i=>i<active.length?sand:ghost,i=>active[i]??"")
      s+=text(274,222,plural(active.length,"stored value")+" in this row",white,16)
      s+=memLegend([["Nonzero",ice],["Current row",mint],["Column ID",sand]])
      return frame(6,s,active.length?"Read "+plural(active.length,"entry","entries")+" starting at offset "+offsets[k]+". Column IDs are zero-based.":"The two row offsets match. The row is empty, but it still needs a boundary.",
        ...both("Dense values",a,"Compressed rows",b),
        "Dense storage uses 48 × "+val+" B. Sparse storage uses "+n+" × ("+val+" B value + "+idx+" B column) plus 7 × "+idx+" B row offsets.")
    },
    idea:"Compressed sparse row storage turns skipped zeroes into explicit indexing work. It wins on bytes only when the absent values pay for all column indexes and row boundaries.",
    limit:"The example treats missing cells as zero, keeps one entry per position and uses one index width throughout. Confirm duplicate handling, explicit zero semantics and index overflow. Include conversion scratch and the cost of random updates.",
    code:"for row in rows:\n    starts.push(len(values))\n    for col, x in nonzero(row):\n        columns.push(col)\n        values.push(x)\nstarts.push(len(values))",
    quiz:["What does an empty row require in this format?","Two equal neighboring offsets","A dummy nonzero value","The difference between the offsets is zero. No column or value entry is needed."],refs:["csr","arrow"]
  })
}
