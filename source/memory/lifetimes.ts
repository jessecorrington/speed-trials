namespace Guide {
  illustrate({
    id:"views",title:"Can a 32-byte view keep 8 MiB alive?",
    lead:"A parser keeps one short key after a response ends. Follow its pointer, then give the key its own tiny buffer. What happens if someone else still needs the response?",
    knobs:[range("Response size",1,16,8,8," MiB"),range("Key bytes",8,256,32,32," B",8),choice("Another owner",["None","Keeps the response"],0,1)],
    edge:"Keep a second owner",
    draw([size,n,alias],f){
      const k=stepAt(f,4),source=size*Mi,retain=k<2||!!alias
      let s=heading(22,"Borrow the key",bytes(source)+" retained",orange)
      function row(y:number,copy:boolean){
        const alive=!copy||retain,separate=copy&&k>=1,c=copy?mint:orange
        let a=box(24,y,137,52,ghost)+center(92,y+26,k?"Key":"Parser",white,17)
        a+=arrow(168,y+26,separate?254:350,y+26,c)
        if(separate)a+=tag(261,y+7,69,bytes(n),mint,38)
        a+=box(356,y,278,52,alive?ghost:shadow,6,alive?edge:ghost)
        if(alive){
          a+=cells(362,y+6,78,40,5,2,i=>i===0&&!separate?c:edge)
          a+=center(537,y+26,bytes(source),white,18)
        }else a+=center(495,y+26,"Can be released",dim,17)
        if(alias)a+=line(500,y+57,500,y+70,sand,2)+circle(500,y+70,4,sand)+text(514,y+70,"Other owner",sand,15)
        return a
      }
      s+=row(41,false)+heading(145,"Copy the key",memorySize((retain?source:0)+(k?n:0))+" held",mint)+row(165,true)
      s+=memLegend([["Borrowed",orange],["Owned key",mint],["Response",edge]])
      const final=n+alias*source
      return frame(4,s,["A single response buffer holds both the wanted key and the rest of the response.",
        "Copying briefly keeps both the response and "+bytes(n)+" of new storage alive.",
        alias?"The parser drops its reference. The other owner still reaches the response on both paths.":"The parser drops its reference. Only the borrowed key still points into the large buffer.",
        alias?"The extra owner cancels the saving. The copy costs another "+bytes(n)+".":"Now the owned result needs only "+bytes(n)+" of backing data."][k],
        ...both("Borrowed · after return",source,"Copied · after return",final),
        "Count each reachable owner once. The copy keeps "+bytes(n)+(alias?" plus the shared "+bytes(source)+" response.":" after the input dies.")+" Shapes trace owners. Their widths are schematic.")
    },
    idea:"A view can be just a pointer and a length. The reference can still keep the entire backing store reachable. An intentional copy changes the lifetime of the small result independently of the original data.",
    limit:"The model counts payload bytes only. It assumes both results have the same immutable value and an owner stays valid until its final borrower leaves. A copy can break a contract that exposes later writes. Freed storage can remain in a pool.",
    code:"part = response[start : end]\nif result_outlives_response:\n    return owned_copy(part)\nreturn borrow(part)",
    quiz:["When can copying the tiny key increase live bytes?","A cache still owns the whole response","The key lies near the end of the response","Another owner keeps the response alive. The copy then adds storage without freeing anything."],refs:["slices","clone"]
  })
  illustrate({
    id:"slots",title:"Where did the last row go?",
    lead:"A pooled reader reuses a row of references. A new row overwrites only the first few columns. Look beyond the visible length to see what the collector may still find.",
    knobs:[range("Old columns",1,8,6,6),range("New columns",0,8,2,6),range("Old column size",1,8,2,2," MiB")],
    edge:"Overwrite the entire row",
    draw([n,m,size],f){
      const k=stepAt(f,4),unit=size*Mi,old=Math.max(0,n-m),newLen=k===0?n:k===1?0:m
      let s=""
      for(let row=0;row<2;row++){
        const y=24+121*row
        const stale=(i:number)=>i<n&&!(k>=2&&i<m)&&!(row&&k>0)
        const alive=seq(8,i=>stale(i)?unit:0)
        s+=heading(y,row?"Clear before reuse":"Shorten the row",bytes(sum(alive))+" old",row?mint:orange)
        s+=tiles(25,y+22,610,41,8,i=>k>=2&&i<m?mint:stale(i)?orange:ghost,i=>k>=2&&i<m?"new":stale(i)?"old":"–")
        const right=27+606*newLen/8
        s+=line(27,y+71,right,y+71,ice,3)+line(right,y+65,right,y+78,ice,2)
        s+=text(26,y+92,"Visible length  "+newLen,ice,16)+end(634,y+92,"Next row  "+m+" / Capacity  8",dim,16)
      }
      s+=memLegend([["Old data",orange],["New reference",mint],["Empty slot",ghost]])
      return frame(4,s,["Each reference reaches a different "+bytes(unit)+" column.",
        "The consumer has finished. Resetting length hides the old slots. Clearing them also removes their references.",
        "Write "+plural(m,"new reference")+". The remaining old slots are unreachable through normal indexing.",
        old?plural(old,"old reference")+" still in the backing array can keep payloads alive.":"Every old slot was replaced. Both outcomes now agree."][k],
        ...both("Old payload · shortened",old*unit,"Old payload · cleared",0),
        "With distinct owners, max(0, "+n+" − "+m+") × "+size+" MiB of obsolete data remains after a short overwrite. New payloads are identical and excluded.")
    },
    idea:"In a traced runtime, a backing array of pointers can be scanned beyond the logical length of a slice. Clear stale pointer slots after the last permitted use. A pool can extend that lifetime across many requests.",
    limit:"The illustrated columns have separate owners. A database row can instead share one receive buffer, which survives until its last reference disappears. This is a teaching model inspired by pgx. It does not reproduce its allocator or protocol.",
    code:"when previous_message_expires:\n    clear_used_references(slots)\n    row = slots[:0]\n    receive_next_row(row)",
    quiz:["Does shrinking a slice length to zero erase its references?","The backing slots can still contain pointers","All old objects immediately become unreachable","Length controls access. Clearing the actual slots removes those particular references."],refs:["tails","gc"]
  })
  illustrate({
    id:"arenas",title:"Can a single result pin a whole region?",
    lead:"An arena frees a request in bulk. A result must outlive the request, so try placing its long-lived bytes in a second arena and watch how the size of each block affects the outcome.",
    knobs:[range("Temporary data",1,16,11,1," KiB"),range("Result data",1,8,2,3," KiB"),choice("Block size",["1 KiB","4 KiB","8 KiB"],1,2)],
    edge:"Fit everything in one block",
    draw([temp,result,q],f){
      const size=[1,4,8][q],k=stepAt(f,4),whole=ceilTo(temp+result,size),split=ceilTo(result,size),tmp=ceilTo(temp,size)
      const used=k===0?0:result,held=k===3?0:whole,b=k===3?0:split,a=k>=2?0:tmp
      const max=Math.max(whole,tmp+split)
      let s=heading(24,"One arena",bytes(held*Ki),orange)
      function blocks(x:number,y:number,w:number,n:number){
        return rep(n,idx=>line(x+w*(idx+1)/n,y,x+w*(idx+1)/n,y+50,ink,2))
      }
      const d=600/max
      s+=band(26,50,600,50,[[held,edge]],max)
      if(held)s+=band(26,50,d*(temp+used),50,[[temp,k>=2?orange:ice],[used,mint]],temp+used)+blocks(26,50,d*whole,whole/size)
      s+=heading(140,"Separate lifetimes",bytes((a+b)*Ki),mint)
      s+=band(26,165,600,50,[[a,edge],[tmp-a,ghost],[b,edge]],max)
      if(a)s+=box(26,165,temp*d,50,ice,3)+blocks(26,165,d*a,a/size)
      if(b)s+=box(26+tmp*d,165,d*used,50,mint,3)+blocks(26+tmp*d,165,d*b,b/size)
      s+=memLegend([["Temporary",ice],["Result",mint],["Pinned waste",orange]])
      return frame(4,s,["Reserve space in blocks of "+size+" KiB. The lower arenas can round up separately.",
        "Fill the result. The split version reserves "+(tmp+split)+" KiB at this point.",
        "End the request. The result still needs its arena. Unused bytes in a surviving arena stay reserved.",
        "The last result expires. Both designs may release all their blocks."][k],
        ...both("After request · one",whole*Ki,"After request · split",split*Ki),
        "Round each arena up to "+size+" KiB. One arena holds "+whole+" KiB until the result expires. The split result holds "+split+" KiB. Splitting can increase peak capacity.")
    },
    idea:"An arena gives its objects the same reclamation time. Keeping a small survivor in a separate region can free the rest earlier. Group by when storage dies, including exceptional exits.",
    limit:"Assume whole blocks, no metadata and known sizes at reservation. Real arena implementations may grow geometrically, run destructors or pool memory. Never reset storage still referenced by asynchronous work.",
    code:"temp = arena_for_request()\nout = arena_for_response()\ncompute(temp, out)\nrelease(temp)\nreturn out",
    quiz:["Why can two arenas increase the construction peak?","Each arena may round up independently","The returned bytes must always be duplicated","Partially filled blocks are still reserved. Two lifetimes can create two partly empty final blocks."],refs:["arena","jemalloc"]
  })
  illustrate({
    id:"listeners",title:"What keeps an expired task reachable?",
    lead:"A registry holds a callback for each operation. Each callback captures a private buffer. Walk through successful completions and cancellations to see which paths actually detach.",
    knobs:[range("Tasks",2,8,6,8),range("Capture per task",1,16,4,8," KiB"),choice("Exit path",["Success","Cancel odd tasks","Cancel every task"],1,2)],
    edge:"Cancel everything",
    draw([n,b,mode],f){
      const k=stepAt(f,n+1),cancel=(i:number)=>mode===2||mode===1&&i%2===0
      const leaks=seq(n,i=>cancel(i)&&i<k),stuck=leaks.filter(Boolean).length
      let s=heading(22,"Callback registry",k+" of "+n+" finished")
      function graph(y:number,always:boolean){
        let g=node(25,y,126,76,"Cleanup",always?"All exits":"Success",always?mint:orange,true)
        g+=line(151,y+38,170,y+38,edge)+line(170,y+10,170,y+38,edge)+line(170,y+10,605,y+10,edge)
        return g+rep(n,i=>{
          const x=200+426*(i+.5)/n,active=i>=k||!always&&leaks[i]
          const color=!active?edge:i>=k?ice:orange
          return (active?line(x,y+10,x,y+44,color,2):"")+circle(x,y+11,7,active?color:ghost)+
            box(x-21,y+42,42,32,active?color:ghost,5)+center(x,y+58,active?(i+1):"×",active?ink:dim,15)
        })
      }
      s+=graph(51,false)+graph(160,true)+memLegend([["In flight",ice],["Expired",orange],["Unlinked",ghost]])
      const count=seq(n,i=>Number(cancel(i))).reduce((a,b)=>a+b,0)
      return frame(n+1,s,k===0?"Every registered callback points to a separate buffer. The dots are the registry entries.":
        "Task "+k+(cancel(k-1)?" was cancelled.":" completed normally.")+" "+plural(stuck,"expired callback")+" still attached above.",
        ...both("After all exits · success only",count*b*Ki,"After all exits · always",0),
        count+" cancelled × "+b+" KiB of distinct captured bytes remain if only successful completion removes the entry. Shared objects must be counted once.")
    },
    idea:"A long-lived listener can be a root for a surprisingly large object graph. Remove it on success, error and cancellation, or capture only what the callback needs. A cycle alone need not leak in a tracing collector.",
    limit:"This registry strongly owns listeners. A weak listener has different semantics and can disappear too early. Detaching a listener does not stop a callback that is already running.",
    code:"token = subscribe(on_event)\ntry:\n    await operation()\nfinally:\n    unsubscribe(token)",
    quiz:["Can an event source keep a finished task alive?","Yes, through a listener that captures its data","No, the last return always frees captured state","A reference path can outlive the stack frame that created it."],refs:["event","gc"]
  })
}
