namespace Guide {
  illustrate({
    id:"stream",title:"Does a streaming reader bound the peak?",
    lead:"Transform a 16 MiB input into an equally large output. Break the read into fixed chunks, then choose which bytes the rest of the pipeline must keep.",
    knobs:[choice("Chunk size",["1 MiB","2 MiB","4 MiB","8 MiB","16 MiB"],1,2),choice("Input source",["Read on demand","Already resident"],0,1),choice("Output sink",["Drain each chunk","Keep all chunks"],0,1)],
    edge:"Keep both ends resident",
    draw([q,source,sink],f){
      const w=2**q,n=16/w,k=stepAt(f,n+1),active=Math.min(n,k+1)
      const incoming=k===n?0:source?16:w,out=k===n?sink?16:0:sink?active*w:w,peak=(source?16:w)+(sink?16:w)
      let s=heading(23,"Input",bytes(incoming*Mi),ice)
      s+=tiles(24,48,612,44,n,i=>k<n&&(source||i===k)?ice:ghost,undefined,k===n?-1:k)
      s+=arrow(330,101,330,145,k<n?mint:edge)
      s+=text(26,123,k===n?"End of input":"Chunk "+(k+1)+" / "+n,white,17)
      s+=end(634,123,bytes((incoming+out)*Mi)+" live",mint,17)
      s+=tiles(24,159,612,44,n,i=>(sink?i<active:i===k)?mint:ghost,undefined,k===n?-1:k)
      s+=heading(231,"Output",bytes(out*Mi))
      s+=memLegend([["Live source",ice],["Live result",mint],["Outside scope",ghost]])
      return frame(n+1,s,k===n?"Release the input. "+(sink?"The assembled result remains live.":"The destination has consumed every chunk."):
        "Transform "+bytes(w*Mi)+". "+(source?"The caller still owns the full input.":"Only this input chunk is present.")+(sink?" Earlier output chunks remain live.":" The sink releases each chunk before the next."),
        ...both("Materialize · peak",32*Mi,"Chunked · peak",peak*Mi),
        "The whole transform holds two 16 MiB buffers. At the largest chunked step, "+(source?16:w)+" MiB of input overlaps "+(sink?16:w)+" MiB of output. Exclude identical fixed transform state.")
    },
    idea:"A stream changes the maximum number of live pieces only if those pieces can actually leave the pipeline. Look upstream for an already-materialized request and downstream for a consumer that assembles all chunks.",
    limit:"The model uses a synchronous, length-preserving transform, exact chunks and no extra copies. A decoder may need a full record. Check partial reads, retries, cancellation and whether errors must prevent partial output.",
    code:"while chunk = read_up_to(limit):\n    out = transform(chunk, state)\n    await sink.consume(out)\n    release(chunk, out)",
    quiz:["When can chunking leave the peak unchanged?","The caller keeps the source and the sink collects everything","The sink consumes and releases each result immediately","At the final chunk the entire source and entire output can still coexist."],refs:["json","readv"]
  })
  illustrate({
    id:"scratch",title:"Can two stages share one workspace?",
    lead:"A decoder and a filter each need temporary space. Move the filter’s start time and see when reusing the decoder’s bytes would corrupt a live result.",
    knobs:[range("Decoder scratch",1,12,8,8," KiB"),range("Filter scratch",1,12,5,5," KiB"),range("Filter start",1,5,3,2," ticks")],
    edge:"Overlap the last read",
    draw([a,b,t],f){
      const n=8,k=stepAt(f,n),together=t<3,used=together?a+b:Math.max(a,b)
      let s=heading(22,"Tick "+k,together?"Two regions required":"Reuse is safe here",together?orange:mint)
      s+=rep(2,i=>text(25,73+53*i,i?"Filter":"Decoder",dim,17)
        +tiles(130,53+53*i,506,40,8,j=>j>=(i?t:0)&&j<(i?t+3:3)?i?mint:ice:ghost,j=>j,k))
      s+=heading(184,"Workspace",used+" KiB")
      const x=k<3?a:0,y=k>=t&&k<t+3?b:0
      s+=band(26,209,608,34,together?[[x,ice],[a-x,edge],[y,mint],[b-y,edge]]:[[x,ice],[y,mint],[used-x-y,edge]],a+b)
      s+=memLegend([["Decoder",ice],["Filter",mint],["Reserved",edge]])
      return frame(n,s,x&&y?"Both stages access storage on this tick. Reuse would overwrite bytes the decoder still needs.":x?"The decoder owns its workspace through tick 2.":y?"The filter owns "+bytes(y*Ki)+(together?" in its own region.":" at the start of the shared region."):"The reservation stays available while neither stage uses it.",
        ...both("Two reservations",(a+b)*Ki,"Safe plan",used*Ki),
        "Intervals are [0, 3) and ["+t+", "+(t+3)+"). "+(together?"They intersect. Reserve their sum.":"They are disjoint. Reserve the larger requirement and reuse it.")+" Both comparisons assume storage reserved for the full pipeline.")
    },
    idea:"Make a timeline from the first write to the last possible read. Disjoint intervals can reuse storage. A pending device operation or callback still owns its input until it signals completion.",
    limit:"Both workspaces here have the same alignment and contain raw bytes. Reuse in a typed language can require destruction, initialization and padding. Synchronizing stages only to save memory may reduce throughput.",
    code:"if filter_start >= decoder_done:\n    reserve(max(decode_size, filter_size))\nelse:\n    keep_distinct_regions()",
    quiz:["The filter starts exactly when the decoder finishes. Can it reuse storage?","Yes, if the last read has completed","No, even disjoint phases always need separate arrays","Half-open intervals meet at the boundary without overlapping. Check outstanding asynchronous readers too."],refs:["arena","cuda"]
  })
  illustrate({
    id:"pressure",title:"Where do blocked messages wait?",
    lead:"Eight producers arrive before a consumer can run. Give the queue a limit. Decide whether a producer must obtain a slot before it builds its message.",
    knobs:[range("Producers",2,12,8,8),range("Queue slots",1,8,3,3),choice("Build the payload",["After admission","Before admission"],0,1)],
    edge:"Build before waiting",
    draw([n,slots,early],f){
      const k=stepAt(f,n+1),admit=Math.min(k,slots),waiting=k-admit,cost=admit+(early?waiting:0)
      let s=heading(24,"Producer arrivals",k+" of "+n,ice)
      s+=tiles(24,50,612,39,n,i=>i>=k?ghost:i<admit?mint:early?orange:edge,i=>i+1,k-1)
      s+=text(26,124,"Blocked  "+waiting,dim,17)+end(634,124,early?"Already built":"Waiting to build",early?orange:ice,17)
      s+=heading(164,"Bounded queue",bytes(cost*Mi)+" live across both")
      s+=tiles(24,188,612,46,slots,i=>i<admit?mint:ghost,i=>i<admit?i+1:"")
      s+=memLegend([["Admitted",mint],["Held outside",orange],["Waiting only",edge]])
      const taken=Math.min(n,slots)
      return frame(n+1,s,k===0?"Each producer can build one 1 MiB payload. Consumption is paused during this burst.":!waiting?"Transfer ownership to the queue without copying. Count the payload once.":early?"The queue is full. A waiting sender still owns its 1 MiB message.":"The queue is full. Wait for permission before allocating the next 1 MiB.",
        ...both("Unbounded · peak",n*Mi,"Bounded · peak",(early?n:taken)*Mi),
        "Count "+taken+" admitted messages plus "+(early?n-taken:0)+" prebuilt waiting messages at 1 MiB each. A descriptor alone is treated as negligible. The consumer starts after the burst.")
    },
    idea:"A queue limit controls the messages inside the queue. Acquire a capacity token before expensive construction, and release it after the last consumer finishes. A byte budget can handle uneven message sizes.",
    limit:"Moving the wait upstream can just relocate the memory. Include network buffers, queued tasks, retries and the consumer’s own batch. Cancelled or failed senders must return their tokens. Check fairness and progress.",
    code:"permit = await reserve_slot()\ntry:\n    send_with_permit(permit, build_payload())\non_failure:\n    release(permit)",
    quiz:["Why can a queue of three coexist with eight payloads?","Five blocked producers already built their messages","A queue always allocates five hidden slots","The pending producers form a second queue if they hold complete messages."],refs:["mpsc","pipes"]
  })
  illustrate({
    id:"workers",title:"What does one more worker cost?",
    lead:"A batch of requests shares a 4 MiB index. Each running request needs 2 MiB of scratch. Limit concurrency and change how much state a waiting request must hold.",
    knobs:[range("Requests",2,12,9,9),range("Worker limit",1,8,3,3),choice("Waiting state",["0 MiB","1 MiB","2 MiB","4 MiB"],0,3)],
    edge:"Queue an expensive request",
    draw([n,limit,q],f){
      const wait=[0,1,2,4][q],waves=Math.ceil(n/limit),k=stepAt(f,waves+1)
      const left=Math.max(0,n-limit*k),running=Math.min(left,limit),total=(m:number)=>4+2*Math.min(m,limit)+wait*Math.max(0,m-limit)
      const a=4+2*n,b=total(n),max=Math.max(a,b)
      let s=heading(22,"Batch of "+n,"Up to "+limit+" active",ice)
      s+=tiles(24,48,612,44,n,i=>i<n-left?ghost:i<n-left+running?mint:sand,i=>i+1)
      s+=memRow(126,"All running",[[4*Mi,ice],[n*2*Mi,orange]],max*Mi)
      s+=memRow(203,"Limited · "+left+" left",[[4*Mi,ice],[running*2*Mi,mint],[(left-running)*wait*Mi,sand]],max*Mi)
      s+=memLegend([["Shared",ice],["All running",orange],["Limited",mint],["Waiting",sand]])
      return frame(waves+1,s,left?plural(running,"worker")+" active. "+plural(left-running,"request")+" waiting at "+wait+" MiB each. The index is shared.":"All workers finished in "+plural(waves,"wave")+". Only the shared index remains in this example.",
        ...both("All running · peak",a*Mi,"Limited · peak",b*Mi),
        "4 MiB once + 2 MiB per active request + "+wait+" MiB per waiting request. Workers replace waiting state with scratch. Maximum occupancy is at the first wave in this model.")
    },
    idea:"Concurrency multiplies private buffers. Shared data counts once within a process. If a queue retains large request bodies, reducing the active worker count can increase the total.",
    limit:"Assume equal duration, one worker per task, no overlap when replacing waiting state and immediate release on completion. In practice measure queueing latency, throughput, skew, worker stacks, cancellation and idle pools.",
    code:"for batch in partition(requests, max_active):\n    parallel_for request in batch:\n        use(shared_index, private_scratch())\n    await completion()",
    quiz:["Which part is independent of the number of active workers here?","The shared index","All private scratch buffers","The index is one object in a single process. Each concurrent request has its own workspace."],refs:["pool","mpsc"]
  })
}
