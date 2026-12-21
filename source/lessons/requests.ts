namespace Guide {
  define({
    id:"io",title:"How many writes reach the kernel?",
    lead:"A logger emits twelve eight-byte events. Gather several events into one buffer, then make the sink return short writes and watch the first event wait.",
    knobs:[range("Events per flush",1,6,4,6),range("Accepted per write",4,48,32,8," B",4),range("Arrival interval",1,8,1,6," ticks")],
    edge:"Make the sink accept one event",
    draw([size,cap,gap],f){
      const k=clamp(f,1,12),flushing=k%size===0||k===12,start=Math.floor((k-1)/size)*size
      const count=(n:number)=>sum(seq(Math.ceil(12/n),i=>Math.ceil(8*Math.min(n,12-i*n)/cap)))
      let s=heading(22,"Events · 8 B each","Event "+k+" / 12")
      s+=tiles(24,45,612,40,12,i=>i<start?edge:i<k?mint:ghost,i=>i+1,k-1)
      s+=node(25,121,172,81,"Buffer",(k-start)*8+" B",mint,true)
      s+=journey(213,162,447,162,flushing?.78:.08,flushing?orange:edge)
      s+=center(330,133,flushing?"Flush":"Accumulate",flushing?orange:dim,18)
      s+=node(462,121,172,81,"Sink",cap+" B / call",ice,flushing)
      s+=text(26,243,"Buffer occupancy",white,18)+tiles(208,226,428,34,size,i=>i<k-start?mint:ghost)
      s+=end(633,280,"First flush at tick "+(size-1)*gap,dim,16)
      return frame(12,s,"Event "+k+" arrives at tick "+(k-1)*gap+". "+(flushing?"Flush "+(k-start)*8+" B in "+plural(Math.ceil((k-start)*8/cap),"call")+".":"Hold it until the buffer fills or input ends."),
        ["Direct · calls",count(1)],["Buffered · calls",count(size)],
        "For each flush, round bytes ÷ "+cap+" up to whole calls. The first byte waits "+plural((size-1)*gap,"tick")+" for the first batch, ignoring service time. End of input flushes a partial group.")
    },
    idea:"A runtime can combine many small writes before requesting kernel service. Buffering trades a memory copy and extra waiting for fewer transitions. If the receiver accepts only a small prefix at a time, both paths can require the same number of calls.",
    limit:"The model always makes progress and omits stalls. Check short writes, backpressure, interrupts, cancellation and error reporting on flush. Trace system calls separately from latency. A successful write alone does not promise durable storage.",
    code:"for event in events:\n    buffer.append(event)\n    if full(buffer):\n        write_all_and_clear(buffer)\nwrite_all_and_clear(buffer)",
    quiz:["Can a buffered logger report success before the OS sees the bytes?","Yes. A later flush can still fail.","No. A buffer append implies a durable write.","Application buffering changes when errors surface. Callers need clear flush and durability guarantees."],
    refs:["write","readv"]
  })

  define({
    id:"database",title:"How many trips does one page make?",
    lead:"A page lists customers and their recent orders. Fetch the customers once, then collect the order lookups in bounded groups and trace the round trips.",
    knobs:[range("Customers",1,10,8,8),range("IDs per query",1,10,4,4),range("Round trip",0,10,3,0," ms")],
    edge:"Put the database in process",
    draw([n,group,rtt],f){
      const batches=Math.ceil(n/group),k=clamp(f,1,1+batches)-1,amount=k?Math.min(group,n-(k-1)*group):n
      let s=heading(25,rtt?"Request / response · "+rtt+" ms":"In-process call · no link delay","Exchange "+(k+1)+" of "+(batches+1))
      s+=node(26,70,143,100,"Service","Page",ice,true)+node(489,70,145,100,"Database",k?"Orders":"Customers",mint,true)
      s+=journey(184,94,474,94,.3,ice,"request")+center(329,70,k?plural(amount,"customer ID"):"List customers",ice,17)
      s+=journey(474,145,184,145,.42,mint,"reply")+center(329,171,k?"Return matching rows":plural(n,"customer"),mint,17)
      s+=text(26,208,"Customer IDs",dim,17)+end(634,208,k?"Load orders for highlighted IDs":"Discover all IDs",dim,16)
      s+=tiles(24,228,612,46,n,i=>!k?ice:i<(k-1)*group?edge:i<k*group?mint:ghost,i=>"C"+(i+1))
      return frame(1+batches,s,k?"Order query "+k+" sends "+plural(amount,"ID")+" in one exchange.":"The first query returns the customer list. The service now knows which order lookups it needs.",
        ["One per ID · link",(1+n)*rtt+" ms"],["Batched · link",(1+batches)*rtt+" ms"],
        "Count the customer query in both cases. The original uses "+(1+n)+" serial exchanges. The grouped path uses 1 + ceil("+n+" / "+group+") = "+(1+batches)+". Multiply by "+rtt+" ms of assumed link delay.")
    },
    idea:"The N+1 pattern is one initial query followed by one lookup per result. Grouping independent keys can remove network waits. Set the round trip to zero to approximate an embedded engine and isolate which part of the modeled benefit disappears.",
    limit:"This counts only serial link delay. Query plans, indexes, bind limits, row counts, deserialization and memory still matter. Verify ordering, duplicates, missing children, per-customer limits and a consistent transaction snapshot. A join can duplicate parent data.",
    code:"customers = fetch_customers()\nfor ids in chunks(customers.ids, limit):\n    rows = fetch_orders_by_customer(ids)\n    attach_in_original_order(rows)",
    quiz:["Are eight in-process lookups automatically a latency problem?","No. Measure the plan and caller without a network assumption.","Yes. Every query must cross a network.","An embedded database can execute inside the caller. N+1 is a clue about work and boundaries, not a timing result."],
    refs:["np1","pg"]
  })

  define({
    id:"pushdown",title:"Can the reader skip an entire block?",
    lead:"Read a columnar table with four blocks. Use a filter column to decide which blocks could contain matches, then decode only the result columns you need.",
    knobs:[range("Matching rows",0,16,4,16," of 16"),range("Other columns needed",1,4,1,4),choice("Row layout",["Matches clustered","Matches spread out"],0,1)],
    edge:"Return every row and column",
    draw([n,cols,spread],f){
      const k=clamp(f,1,4)-1
      const rows=seq(16,i=>(spread?(i%4)*4+Math.floor(i/4):i)<n),blocks=seq(4,i=>rows.slice(4*i,4*i+4).some(Boolean)),active=blocks.filter(Boolean).length
      let s=heading(22,"Column blocks",plural(active,"block")+" with matches")
      s+=rep(5,i=>text(27,67+i*38,i?"Value "+i:"Filter",i?dim:white,16)+rep(4,b=>{
        const read=!i||(i<=cols&&blocks[b])
        return tiles(119+b*130,51+i*38,123,32,4,j=>i===0?(rows[4*b+j]?mint:ice):read?(rows[4*b+j]?mint:sand):ghost,
          j=>!i?Number(rows[4*b+j]):read?"·":"",undefined,2)
      }))
      s+=box(117+k*130,45,127,196,"none",5,white,2)
      s+=legend(273,[["Filter",ice],["Selected",mint],["Block overhead",sand],["Skipped",edge]])
      return frame(4,s,"Block "+(k+1)+(blocks[k]?" has a match. Decode all four rows in each requested value column.":" has no match. Skip its value columns."),
        ["Full decode",bytes(16*5*4)],["Filter first",bytes(16*4+active*cols*16)],
        "Each value occupies 4 B. Always decode 16 filter values. For each of "+active+" matching blocks, decode 4 rows × "+cols+" value columns. No metadata or compression is modeled.")
    },
    idea:"Projection narrows the columns. Predicate pushdown moves a filter closer to storage. A columnar reader can inspect the filter first and skip value blocks that have no qualifying rows. Spread the same matches across blocks and watch the amount of extra decoding change.",
    limit:"This assumes independent four-row blocks and safe skipping. Actual formats vary in page size, row indexes, compression and statistics. Preserve null handling, ordering and any requirement to reject malformed data, including errors in skipped values.",
    code:"for block in file:\n    mask = evaluate(block.filter)\n    if any(mask):\n        values = decode(block, columns)\n        emit(values[mask])",
    quiz:["Can four matches have different decode costs?","Yes. They may occupy one block or four.","No. Only the returned row count matters.","One matching row can require reading a whole compressed or encoded block."],
    refs:["parquet","sql","arrow"]
  })
}
