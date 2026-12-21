namespace Guide {
  define({
    id:"batching",title:"Who pays for filling a batch?",
    lead:"Eight requests arrive on a schedule. Send a group when it fills or a deadline expires. Compare the last completion time with the longest delay experienced by any caller.",
    knobs:[range("Requests per batch",1,8,4,8),range("Arrival spacing",0,8,1,5," ticks"),range("Maximum fill wait",0,12,4,12," ticks")],
    edge:"Wait for sparse arrivals",
    draw([limit,gap,timeout],f){
      const arrivals=seq(8,i=>i*gap)
      function schedule(size:number){
        const trace:{group:number,arrival:number,send:number,end:number}[]=[]
        let index=0,free=0,group=0
        while(index<8){
          const first=arrivals[index],deadline=first+timeout
          let j=index+1
          while(j<8&&j-index<size&&arrivals[j]<=deadline)j++
          const send=Math.max(free,j-index===size?arrivals[j-1]:deadline),end=send+4+(j-index)
          for(let i=index;i<j;i++)trace.push({group,arrival:arrivals[i],send,end})
          group++;free=end;index=j
        }
        return {trace,group,free,worst:Math.max(...trace.map(t=>t.end-t.arrival))}
      }
      const a=schedule(1),b=schedule(limit),k=clamp(f,1,8)-1,row=b.trace[k],scale=504/Math.max(a.free,b.free)
      let s=heading(22,"Each row is one caller",plural(b.group,"exchange"))
      s+=b.trace.map(({group,arrival,send,end},i)=>{
        const y=47+25*i
        return text(26,y+9,"R"+(i+1),k===i?white:dim,16)+text(69,y+9,"B"+(group+1),dim,15)+
          box(118+scale*arrival,y,(send-arrival)*scale,18,sand,3)+
          box(118+scale*send,y,(end-send)*scale,18,mint,3,k===i?white:"none",2)+
          circle(118+scale*arrival,y+9,4,ice)
      }).join("")
      s+=legend(272,[["Arrival",ice],["Wait to send",sand],["Exchange",mint]])
      return frame(8,s,"Request "+(k+1)+" arrives at "+row.arrival+", leaves in batch "+(row.group+1)+" at "+row.send+" and returns at "+row.end+". Its total delay is "+plural(row.end-row.arrival,"tick")+".",
        ["Serial · last finish",a.free+" ticks"],["Batched · last finish",b.free+" ticks"],
        "One batch in flight. Charge 4 ticks per exchange plus 1 per request. Worst caller delay changes from "+a.worst+" to "+b.worst+" ticks. Batches seal at capacity or timeout, then queue behind earlier batches.")
    },
    idea:"Each blue dot marks the scheduled arrival. Yellow includes both waiting for other arrivals and waiting for the connection. Green ends when the whole group completes. Batching shares fixed costs. Pipelining can instead send more work before earlier replies return.",
    limit:"The sender has no advance knowledge of the final arrival, so a partial group waits for its deadline. A maximum fill wait cannot bound time queued behind another batch. Test slow items, queue limits, cancellations, replay semantics, fairness and latency distributions under the actual arrival process.",
    code:"on first_request:\n    deadline = arrival + max_wait\nbatch = gather_until(full or deadline)\nenqueue_for_connection(batch)\nreturn_results_in_order(batch)",
    quiz:["Does a five-tick fill deadline bound end-to-end latency to five ticks?","No. The batch can still queue and run.","Yes. Every response must arrive by that deadline.","The deadline limits gathering. Earlier batches and service time still delay completion."],
    refs:["redis","pipes"]
  })

  define({
    id:"codec",title:"Is the dictionary bigger than the saving?",
    lead:"Encode twelve four-byte tokens. A known token needs one byte and a literal needs five. Decide whether to send the dictionary along with this message.",
    knobs:[range("Known tokens",0,12,10,3," of 12"),choice("Dictionary state",["Already shared","Send 16 bytes","Send 32 bytes"],0,2)],
    edge:"Send a cold dictionary with few matches",
    draw([hits,mode],f){
      const k=clamp(f,1,12)-1,dictionary=mode*16
      const found=seq(12,i=>Math.floor((i+1)*hits/12)>Math.floor(i*hits/12))
      const lengths=found.map(x=>x?1:5),total=2+dictionary+sum(lengths),scale=606/Math.max(48,total)
      let s=heading(25,"Original tokens","48 bytes",ice)
      s+=tiles(24,49,612,39,12,i=>i<=k?ice:ghost,i=>i+1,k)
      s+=rep(12,i=>arrow(24+(i+.5)*51,98,24+(i+.5)*51,120,i<=k?found[i]?mint:orange:edge,2))
      s+=tiles(24,130,612,33,12,i=>i>k?ghost:found[i]?mint:orange,i=>lengths[i]+" B",k)
      s+=heading(196,"Encoded frame",total+" bytes",total>48?orange:mint)
      s+=box(26,219,606,31,ghost,3)+box(26,219,2*scale-1,31,white,2)
      if(dictionary)s+=box(26+2*scale,219,dictionary*scale-1,31,plum,2)
      let x=26+(2+dictionary)*scale
      for(let i=0;i<=k;i++){
        s+=box(x,219,lengths[i]*scale-1,31,found[i]?mint:orange,2,i===k?white:"none")
        x+=lengths[i]*scale
      }
      s+=legend(280,[["Header",white],["Dictionary",plum],["Reference",mint],["Literal",orange]])
      return frame(12,s,"Token "+(k+1)+(found[k]?" is present. Send a one-byte dictionary reference.":" is absent. Send a literal marker and all four original bytes."),
        ["Raw tokens",bytes(48)],["Encoded frame",bytes(total)],
        "The frame uses 2 header bytes + "+dictionary+" dictionary bytes + "+hits+" references × 1 B + "+(12-hits)+" literals × 5 B. The dictionary contains reusable values, so hits can repeat.")
    },
    idea:"A dictionary lets both sides agree on short names for common sequences. This invented format reserves a marker for literals and a short header to identify the dictionary mode. With few matches, literal overhead and a cold dictionary can expand the data.",
    limit:"This is a teaching format. A real codec uses different framing, matching and coding. Train dictionaries on separate data, verify round trips on held-out inputs and track CPU, memory, latency, dictionary delivery and compatibility on both ends.",
    code:"write_header(mode)\nif need_dictionary:\n    write_dictionary()\nfor token in input:\n    emit_reference_or_literal(token)",
    quiz:["Should an evaluation count a dictionary sent with every message?","Yes. The receiver needs the transmitted bytes to decode.","No. Dictionaries are always outside the payload cost.","Charge for delivery according to the actual reuse policy, including cold starts."],
    refs:["zstd","proto"]
  })
}
