namespace Guide {
  define({
    id:"stream",title:"How much input has to arrive first?",
    lead:"A reader receives five eight-byte records in uneven chunks. Watch complete records leave the buffer and the unfinished suffix carry into the next read.",
    knobs:[range("Bytes per read",1,20,11,5," B"),choice("Consumer",["Release immediately","Hold every record"],0,1),choice("End of input",["Complete stream","Truncate by 1 byte"],0,1)],
    edge:"Hold output and truncate the last record",
    draw([chunk,hold,short],f){
      const n=40-short,reads=Math.ceil(n/chunk),k=clamp(f,1,reads),endAt=Math.min(n,k*chunk),start=(k-1)*chunk
      const done=Math.floor(endAt/8),emit=done-Math.floor(start/8),tail=endAt%8
      const peak=Math.max(...seq(reads,i=>(hold?i*chunk:(i*chunk)%8)+Math.min(chunk,n-i*chunk)))
      let s=heading(23,"Five records","Read "+k+" / "+reads)
      s+=rep(5,j=>tiles(24+122.4*j,48,120,36,8,i=>{
        const b=j*8+i
        return b>=n?orange:b>=endAt?ghost:b>=start?ice:edge
      },undefined,-1,2))
      s+=text(26,112,"Completed",dim,17)+tiles(159,95,477,36,5,i=>i<done?mint:ghost,i=>i<done?i+1:"–")
      s+=heading(166,"Carry into next read",tail+" B",short&&k===reads?orange:sand)
      s+=tiles(24,188,321,39,8,i=>i<tail?sand:ghost)
      s+=end(632,207,hold?bytes(done*8)+" held by caller":"Output released",mint,17)
      s+=legend(269,[["New chunk",ice],["Complete",mint],["Unfinished",sand],["Missing",orange]])
      const event=k===reads&&tail?"End of input with an incomplete record. Signal truncation.":plural(emit,"new record")+" ready. Bytes left over · "+tail+"."
      return frame(reads,s,"Read "+k+" brings "+plural(endAt-start,"byte")+". "+event,
        ["Whole input · peak",bytes(n)],["Streaming · peak",bytes(peak)],
        "Peak live payload is the largest incoming chunk plus the prior unfinished suffix"+(hold?" and all retained results.":".")+" The first full record arrives on read "+Math.ceil(8/chunk)+" of "+reads+".")
    },
    idea:"An incremental parser keeps just enough state to resume after a boundary. It can emit a verified record before the whole response arrives. If the consumer keeps every result, the saving can disappear even when the parser has a small internal buffer.",
    limit:"Count logical payload only, excluding allocator capacity, parser state and I/O buffers. Test every possible split, malformed endings, a slow consumer and cancellation. If the contract requires all-or-nothing delivery, earlier output must be staged until success or rolled back.",
    code:"for chunk in source:\n    pending.extend(chunk)\n    while length(pending) >= 8:\n        emit(take_first_8(pending))\nif pending:\n    report_truncated_record()",
    quiz:["The final record is incomplete after four results were emitted. What must the API specify?","Whether those earlier results remain usable","Which processor ran the parser","Streaming can expose partial success. The caller needs an explicit rule for a late failure."],
    refs:["json","pipes"]
  })

  define({
    id:"scatter",title:"Where does a short write resume?",
    lead:"A header, two payload slices and a trailer are ready in different buffers. A vectored write can send them together. Make the receiver accept only part of the request.",
    knobs:[range("Segments per call",1,4,4,1),range("Accepted per call",1,24,9,3," B")],
    edge:"Restrict both progress and segments",
    draw([limit,cap],f){
      const lengths=[4,6,8,6],offsets=[0,4,10,18,24],calls:{at:number,last:number,upto:number}[]=[]
      const segment=(n:number)=>offsets.findIndex((a,i)=>a<=n&&offsets[i+1]>n)
      let at=0
      while(at<24){
        const last=offsets[Math.min(4,segment(at)+limit)],upto=Math.min(last,at+cap)
        calls.push({at,last,upto})
        at=upto
      }
      const k=clamp(f,1,calls.length)-1,c=calls[k],col=[sand,ice,plum,mint]
      let s=heading(23,"Original slices","Call "+(k+1)+" of "+calls.length)
      s+=rep(4,i=>tag(26+154*i,48,145,["Header","Body A","Body B","Trailer"][i]+" · "+lengths[i]+" B",col[i],39))
      s+=rep(4,i=>arrow(98+i*154,96,26+(offsets[i]+lengths[i]/2)*25.3,129,col[i],2))
      s+=tiles(24,138,612,36,24,i=>i<c.at?edge:i<c.last?col[segment(i)]:ghost,undefined,c.at,2)
      s+=text(26,204,"Accepted this call",dim,17)+end(634,204,c.upto-c.at+" of "+(c.last-c.at)+" B",white)
      s+=tiles(24,225,612,30,24,i=>i<c.at?edge:i<c.upto?mint:ghost,undefined,c.upto===24?-1:c.upto,2)
      s+=text(26,279,c.upto===24?"All bytes sent":"Next byte  "+c.upto+"  ·  slice "+(segment(c.upto)+1)+" + "+(c.upto-offsets[segment(c.upto)]),mint,17)
      return frame(calls.length,s,"Offer bytes "+c.at+" through "+(c.last-1)+". The receiver accepts "+plural(c.upto-c.at,"byte")+". "+(c.upto===24?"Finished.":"Advance by that exact count."),
        ["Joined · calls",Math.ceil(24/cap)],["Vectored · calls",calls.length],
        "Both send 24 B. Joining copies 24 B into a temporary. A vector points at the originals and offers at most "+plural(limit,"slice")+" per call. Every call accepts up to "+cap+" B.")
    },
    idea:"A scatter/gather interface describes several buffers in order. The first unfinished slice can start partway through its original storage. The outline below the slices marks the first unsent byte. Advancing by a whole slice on every return would lose data.",
    limit:"Avoiding a join removes one application copy. A kernel or device may still copy the payload. Keep borrowed buffers stable until completion. Real calls must handle errors, interruptions, no progress and descriptor limits. Compare the extra bookkeeping with the cost of copying tiny fragments.",
    code:"while remaining:\n    n = writev(first_segments(remaining))\n    if n <= 0:\n        handle_error_or_backpressure()\n    else:\n        consume_exactly(n, remaining)",
    quiz:["A write accepts a header and two bytes of the body. Where does the retry begin?","At byte offset 2 inside the body","At the start of the body","Resending an accepted prefix duplicates bytes. Move the first unfinished slice forward by two."],
    refs:["readv","sendfile"]
  })

  define({
    id:"mapping",title:"Which prefetched pages earn their trip?",
    lead:"Read six locations in a cold, immutable file mapping. Fetch the next few pages on every miss and count both avoided demand misses and pages that never get used.",
    knobs:[choice("Page stride",["1 · sequential","2 · alternate","4 · sparse"],0,2),range("Extra pages per miss",0,4,2,3),choice("Initial state",["Cold","Fully resident"],0,0)],
    edge:"Read one page in four",
    draw([mode,ahead,warm],f){
      const stride=[1,2,4][mode],reads=seq(6,i=>i*stride),k=clamp(f,1,6)-1
      const live=new Set<number>(warm?seq(24,i=>i):[])
      let misses=0,loaded=0
      const states=reads.map(p=>{
        const hit=live.has(p)
        if(!hit){
          misses++
          for(let j=p;j<Math.min(p+1+ahead,24);j++)if(!live.has(j)){live.add(j);loaded++}
        }
        return {hit,live:new Set(live),misses}
      })
      let s=heading(23,"File mapping · 24 pages","4 KiB each")
      s+=rep(3,row=>tiles(24,49+row*52,612,42,8,i=>{
        const p=row*8+i
        return reads.slice(0,k+1).includes(p)?mint:states[k].live.has(p)?ice:ghost
      },i=>row*8+i,Math.floor(reads[k]/8)===row?reads[k]%8:-1))
      s+=text(26,224,"Read "+(k+1)+" / 6",dim,18)+end(633,224,plural(states[k].misses,"demand miss","demand misses")+" so far",orange)
      s+=legend(272,[["Accessed",mint],["Resident",ice],["Absent",edge]])
      return frame(6,s,"Page "+reads[k]+" "+(states[k].hit?"is already resident.":"is absent. Fetch it and up to "+plural(ahead,"following page")+"."),
        ["Demand misses",misses],["Unused new data",bytes((loaded-(warm?0:6))*4096)],
        "Without read-ahead this trace needs "+(warm?0:6)+" demand misses. Load "+loaded+" new pages here. Of these, "+(warm?0:6)+" are actually read. Assume immediate fills and no eviction.")
    },
    idea:"A mapping exposes file contents through addresses. Accessing a nonresident page may bring data into a page cache. Read-ahead trades extra bytes for the chance that future reads encounter resident data. Large strides can skip the speculative work entirely.",
    limit:"A demand miss here means absence from our model cache. A real mapping can incur a minor fault even for resident data. Separate first access, warm scans, storage traffic and resident bytes. Define file replacement, lifetime and truncation behavior before exposing mapped data.",
    code:"mapping = map_read_only(stable_file)\ntry:\n    for page in trace:\n        consume(mapping[page * 4096])\nfinally:\n    unmap_after_last_user(mapping)",
    quiz:["Do fewer demand misses guarantee less storage traffic?","No. Each miss may fetch more unused pages.","Yes. Every miss always fetches exactly one page.","Read-ahead can replace several small fetches with a larger one and include unneeded bytes."],
    refs:["mapping","advice"]
  })
}
