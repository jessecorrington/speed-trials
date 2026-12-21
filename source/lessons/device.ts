namespace Guide {
  define({
    id:"gpu_transfer",title:"Does the data need another trip?",
    lead:"A service sends the same table to a GPU for each query. Keep the table on the device and see which transfers still have to happen.",
    knobs:[range("Queries",1,8,5,5),range("Table size",1,32,8,8," MiB"),range("Refresh every",1,8,8,1," queries")],
    edge:"Change the table every time",
    draw([n,mib,every],f){
      const table=mib*1048576,query=64*1024,result=16*1024,refresh=Math.ceil(n/every)
      const t=clamp(f,1,4*n)-1,q=Math.floor(t/4),phase=t%4,upload=q%every===0
      const cpu=node(23,94,149,97,"CPU","Host",ice,phase===3),gpu=node(487,94,149,97,"GPU","Device",mint,phase===2)
      let s=heading(22,"Host ↔ device","Query "+(q+1)+" of "+n)
      s+=cpu+gpu
      s+=text(26,67,"Table",dim,16)+tiles(85,52,380,30,n,i=>i<=q?i%every===0?orange:mint:ghost,i=>i%every===0?"↑":"=",q)
      s+=journey(186,122,474,122,phase===0?.27:phase===1?.72:.96,phase===0&&upload?orange:phase===1?ice:edge)
      s+=center(330,104,phase===0?(upload?mib+" MiB upload":"Table stays resident"):"64 KiB input",phase===0&&upload?orange:ice,17,279)
      s+=journey(474,176,186,176,phase===3?.63:0,phase===3?mint:edge)
      s+=center(330,201,phase===2?"Compute on GPU":"16 KiB result",mint,17)
      const ratio=(refresh*table+n*(query+result))/(n*(table+query+result))
      s+=text(26,245,"Every query",white,17)+meter(165,237,467,16,1,orange)
      s+=text(26,281,"Reuse table",white,17)+meter(165,273,467,16,ratio,mint)
      return frame(n*4,s,["Query "+(q+1)+". "+(upload?"Upload the current table version.":"Use the existing device copy. No table transfer is needed."),"Copy the changing query input to the device.","The kernel reads the resident table. Device memory traffic still exists.","Transfer the result and make it visible to the caller."][phase],
        ["Upload every time",bytes(n*(table+query+result))],["With residency",bytes(refresh*table+n*(query+result))],
        plural(refresh,"table upload")+" × "+mib+" MiB + "+n+" × (64 KiB in + 16 KiB out). Both paths answer the same queries. A refresh interval of one removes the saving.")
    },
    idea:"The table changes less often than the inputs. Keeping a versioned copy on a discrete GPU avoids resending bytes between refreshes. The top strip marks uploads with ↑ and reuse with =. The two bars compare total logical link traffic across all queries.",
    limit:"This model assumes explicit transfers and a device allocation large enough for the table. Updating a resident resource may require synchronization, a version check and double buffering. Unified memory changes which copies cross a physical link. Measure the entire caller, including CPU staging and readback.",
    code:"if device.version ≠ table.version:\n    upload(table)\n    publish_when_ready(table.version)\nupload(query)\nrun_kernel()\nreturn wait_for_result()",
    quiz:["The table is resident. Is GPU memory bandwidth now free?","No. The kernel still reads device memory.","Yes. Residence eliminates all reads.","Keeping a device copy reduces host traffic. The kernel’s access pattern still determines its own traffic."],
    refs:["cuda","metal"]
  })
  define({
    id:"gpu",title:"How big a batch earns a GPU launch?",
    lead:"The GPU can finish the compute step quickly and still deliver the answer late. Change the batch and the time spent waiting for it to form.",
    knobs:[range("Items in batch",1,64,32,2),range("Arrival gap",0,12,1,9," µs"),range("Fixed device work",5,100,40,65," µs",5)],
    edge:"Send a tiny batch",
    draw([n,gap,fixed],f){
      const wait=(n-1)*gap,cpu=6+(n-1)*Math.max(6,gap),copy=n*1.5,kernel=n*1,device=wait+fixed+copy+kernel,k=clamp(f,1,4)
      const vals=[wait,fixed,copy,kernel],colors=[sand,plum,ice,mint],names=["Fill","Launch","Copies","Compute"]
      const max=Math.max(cpu,device),w=604/max
      let s=heading(23,"CPU · start immediately",cpu+" µs",ice)
      s+=meter(27,50,604,33,cpu/max,ice)+heading(122,"GPU · wait for batch",fmt(device)+" µs",mint)
      let x=27
      for(let i=0;i<4;i++){
        const width=vals[i]*w
        s+=box(x,149,width,37,colors[i],2,k===i+1&&width>1?white:ink,k===i+1?3:1)
        x+=width
      }
      s+=legend(222,names.map((name,i)=>[name,colors[i]] as [string,string]))
      s+=center(330,267,names[k-1]+" · "+fmt(vals[k-1])+" µs",colors[k-1],23)
      return frame(4,s,[n===1?"The only item can proceed immediately.":"The first item waits for "+plural(n-1,"more arrival")+".","Pay the modeled fixed submission and synchronization cost once.","Transfer all inputs and outputs. The bar combines both directions.","Compute all items. Check the time for the whole batch, not just this segment."][k-1],
        ["CPU · completion",fmt(cpu)+" µs"],["GPU · completion",fmt(device)+" µs"],
        "Illustrative serial budget. CPU = 6 + "+(n-1)+" × max(6, "+gap+") µs. Device = "+wait+" µs waiting + "+fixed+" µs fixed + "+n+" × 2.5 µs. Both clocks start at the first arrival.")
    },
    idea:"A fixed setup cost can outweigh faster parallel work. The example compares one serial CPU worker with a GPU that waits for the last arrival and performs all transfers and kernel work without overlap. The input rate belongs in that comparison.",
    limit:"All microsecond costs are hypothetical. With sparse arrivals a CPU can finish one item before the next arrives. Tail latency, saturated capacity and individual deadlines answer different questions. Verify equivalent precision and include fallback and cold setup.",
    code:"cpu_end = max(cpu_end, arrival) + cpu_work\nif batch_ready:\n    submit(batch)\n    wait_for_copies_and_result()",
    quiz:["The kernel is faster than the CPU loop. Has the caller won?","Only if waiting, transfer and launch still fit its budget","Always, because the device is parallel","Compare equivalent complete requests, starting at arrival and ending when the caller can use the result."],
    refs:["cuda","tensorrt"]
  })
  define({
    id:"gpu_fusion",title:"Can a result stay in a register?",
    lead:"Map one value through a chain of elementwise operations. Compare separate kernels that materialize each intermediate with a fused kernel that keeps values local.",
    knobs:[range("Operations",2,5,3,5),range("Elements",1,32,8,16," K"),range("Spilled intermediates",0,4,0,4)],
    edge:"Spill every intermediate",
    draw([ops,kilo,spills],f){
      const k=clamp(f,1,ops)-1,sp=Math.min(spills,ops-1),one=kilo*1024*4
      let s=""
      for(const [p,label] of ["Separate kernels","Fused kernel"].entries()){
        const y=p?148:7,step=604/ops
        s+=heading(y+19,label,p?"1 launch":ops+" launches",p?mint:orange)
        if(p)s+=box(25,y+42,610,65,shadow,9,edge)
        for(let i=0;i<ops;i++){
          const x=30+i*step
          s+=box(x,y+51,step-13,45,i===k?(p?mint:orange):ghost,7,p?"none":edge)
          s+=center(x+(step-13)/2,y+74,"Op "+(i+1),i===k?ink:white,18)
          if(i<ops-1){
            const spill=!p||i<sp
            s+=box(x+step-16,y+65,18,18,spill?orange:mint,3)
            s+=center(x+step-7,y+120,spill?"Store":"Keep",spill?orange:mint,16)
          }
        }
      }
      return frame(ops,s,"Operation "+(k+1)+". "+(k===ops-1?"Write the final result in both paths.":k<sp?"The fused version spills this intermediate to memory too.":"The fused version passes a local value to the next operation."),
        ["Separate · traffic",bytes(ops*2*one)],["Fused · traffic",bytes((1+sp)*2*one)],
        "Each "+kilo+" × 1,024 element array contains "+bytes(one)+" at 4 B per value. Fusion retains the initial read and final write plus "+sp+" intermediate round trips. Spills are capped by the "+(ops-1)+" intermediates.")
    },
    idea:"Fusion can remove dispatches and avoid writing an intermediate array just to read it back. Independent elementwise operations are a good first example. Keeping more values live at once can demand more registers.",
    limit:"The diagram counts logical global-memory accesses. Caches can serve some of them. Actual spills, occupancy and launch overhead require inspection. Cross-block dependencies, synchronization, rounding and intermediate values consumed elsewhere can prohibit this transformation.",
    code:"separate: tmp[i] = scale(x[i])\n          out[i] = clamp(tmp[i])\nfused:    out[i] = clamp(scale(x[i]))",
    quiz:["What can erase the memory advantage of fusion?","Enough spilled live values","One fewer launch","A spill can write an intermediate to memory and read it back. The launch count can still fall."],
    refs:["tensorrt","cuda"]
  })
  define({
    id:"precision",title:"What does a smaller number lose?",
    lead:"Map eight real values onto a finite set of levels. The round trip saves representation space but can break a tie or clip a rare outlier.",
    knobs:[choice("Bits per code",["2 bits","4 bits","8 bits"],1,0),range("Upper bound",2,12,9,4),range("Last value",4,16,8,15)],
    edge:"Clip an outlier",
    draw([sel,cap,tail],f){
      const bits=[2,4,8][sel],levels=2**bits-1,k=clamp(f,1,8)-1,values=[.4,1.2,1.45,2.8,3.6,3.89,5.4,tail]
      const codes=values.map(v=>Math.round(Math.min(v,cap)/cap*levels))
      const restored=codes.map(q=>q/levels*cap),errs=values.map((v,i)=>Math.abs(v-restored[i]))
      let s=heading(22,"Input and reconstruction",fmt(values[k])+" → "+fmt(restored[k]),mint)
      const Y=(v:number)=>240-v*11.5
      s+=line(36,Y(cap),625,Y(cap),orange,2,"4 5")
      for(let i=0;i<8;i++){
        const x=65+i*75
        s+=line(x,54,x,240,ghost,2)+line(x,Y(values[i]),x,Y(restored[i]),orange,5)
        s+=circle(x-4,Y(values[i]),7,ice,i===k?white:"none")+circle(x+4,Y(restored[i]),6,mint,i===k?white:"none")
        s+=center(x,255,codes[i],i===k?white:dim,16)
      }
      s+=legend(286,[["Original",ice],["Reconstructed",mint],["Clipping bound",orange]])
      return frame(8,s,"Value "+(k+1)+" becomes code "+codes[k]+" of 0…"+levels+". Its absolute error is "+fmt(errs[k])+". The numbers below the dots are codes.",
        ["Packed · 8 values",bytes(bits)],["Worst absolute error",fmt(Math.max(...errs))],
        "Clip to [0, "+cap+"], round to "+(levels+1)+" unsigned levels, then rescale by "+cap+" ÷ "+levels+". Eight float32 values take 32 B. Packed size excludes scale metadata and conversion.")
    },
    idea:"Quantization replaces a continuous range with discrete codes. Narrower values can reduce storage and traffic. A small range resolves common values finely but can saturate large ones. A larger range can make neighbors indistinguishable.",
    limit:"This is a uniform unsigned quantizer for nonnegative inputs. It is a lossy change, permissible only with an agreed error budget. Test outliers, ties, drift and downstream quality on held-out data before evaluating runtime.",
    code:"step = upper / (2^bits − 1)\ncode = round(clamp(x, 0, upper) / step)\nreconstructed = code × step",
    quiz:["Which change can make two nearby values indistinguishable?","Widening the range at a fixed bit width","Storing an extra exact copy","The same number of levels must cover a wider range. Two values can round to the same code."],
    refs:["quant","cuda"]
  })
}
