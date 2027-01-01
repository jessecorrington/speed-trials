namespace Guide {
  define({
    id:"prefetch",title:"How early should a load start?",
    lead:"Issue a hint several iterations before a line is needed. Arrive too late and the loop waits. Arrive too early and the line may leave before use.",
    knobs:[range("Lookahead",0,8,3,7," iterations"),range("Load latency",1,7,3,3," ticks"),range("Residence after arrival",1,6,3,2," ticks")],
    edge:"Evict before use",
    draw([ahead,latency,stay],f){
      const k=clamp(f,1,9)-1,usable=ahead>=latency&&ahead<latency+stay
      const xmax=16,x=(i:number)=>48+i*35
      let s=heading(24,"One independent access",!ahead?"Demand only":ahead<latency?"Still in flight":usable?"Ready on time":"Arrived too early",usable?mint:orange)
      // Keep the timing markers behind the bars so even durations can be read at the midpoint.
      s+=rep(xmax+1,i=>line(x(i),75,x(i),210,ghost,1.5)+center(x(i),230,i,dim,16))
      s+=line(x(ahead),74,x(ahead),205,orange,3)+center(x(ahead),57,"Need",orange,17)
      s+=line(x(k),77,x(k),205,white,2,"3 4")+circle(x(k),208,5,white)
      s+=box(x(0),82,latency*35,43,ice,4)+center(x(latency/2),103,latency+"t",ink,18)
      s+=box(x(latency),144,stay*35,41,mint,4)+center(x(latency+stay/2),165,stay+"t",ink,18)
      s+=legend(276,[["Load in flight",ice],["Resident",mint],["Use",orange]])
      const delay=ahead<latency?latency-ahead:usable?0:latency
      return frame(9,s,"Tick "+k+". "+(k<latency?"The line has not arrived.":k<latency+stay?"The line is available in the modeled cache.":"The modeled cache has evicted the line.")+(k===ahead?" Demand arrives now.":""),
        ["Wait without hint",plural(latency,"tick")],["Wait with hint",plural(delay,"tick")],
        "One iteration takes one tick. Assume a demand can join an outstanding fill. After "+plural(stay,"tick")+" of residence the line leaves. A late demand pays a fresh load if that happened.")
    },
    idea:"Overlapping independent work can hide a memory stall. Software prefetch is a hint. Some processors also recognize regular streams automatically. Interleaving independent walks can expose more ready addresses even when a single chain is serial.",
    limit:"The lifetime window here is invented. Real replacement depends on competition, cache sets and the hardware prefetcher. Count unused requests and extra bandwidth. Never evaluate an invalid address expression just to construct a hint.",
    code:"for i in valid_indices:\n    if i + distance < length:\n        hint(address[i + distance])\n    consume(data[address[i]])",
    quiz:["Can a prefetch add memory traffic without reducing wait?","Yes, if the line is evicted before use","No, a hint always guarantees a cache hit","A prefetch can be ignored, arrive too late or displace another useful line."],
    refs:["builtins","memory"]
  })
  define({
    id:"sparse",title:"When is an index bigger than the zeros?",
    lead:"Store a sixteen-cell row densely or keep just the nonzero values and their positions. Move the density slider to find the crossover.",
    knobs:[range("Nonzero values",1,16,4,15),choice("Value width",["1 B","4 B","8 B"],1,0),choice("Index width",["1 B","4 B"],0,1)],
    edge:"Make the row dense",
    draw([used,sel,idx],f){
      const k=clamp(f,1,16)-1,value=[1,4,8][sel],index=idx?4:1
      const set=seq(used,i=>Math.floor(i*16/used)),rank=set.indexOf(k)
      let s=heading(21,"Dense row",bytes(16*value))
      s+=tiles(22,45,616,39,16,i=>set.includes(i)?mint:ghost,i=>set.includes(i)?"v":"0",k,3)
      s+=heading(127,"Position + value",bytes(used*(value+index)),ice)
      s+=tiles(22,149,616,36,16,i=>i<used?ice:shadow,i=>i<used?set[i]:"",rank,3)
      s+=tiles(22,192,616,36,16,i=>i<used?mint:shadow,i=>i<used?"v":"",rank,3)
      s+=legend(271,[["Nonzero",mint],["Stored index",ice],["Explicit zero",ghost]])
      return frame(16,s,"At position "+k+(rank<0?", the sparse format implies zero by absence.":", sparse entry "+(rank+1)+" supplies the value.")+" Each box stands for one field, irrespective of byte width.",
        ["Dense · stored",bytes(16*value)],["Sparse · stored",bytes(used*(value+index))],
        "Each nonzero costs "+value+" + "+index+" B. Sparse storage wins strictly below "+fmt(100*value/(value+index))+"% occupancy, ignoring headers. This row is "+fmt(used*100/16)+"% full.")
    },
    idea:"A sparse representation spends metadata to avoid storing common defaults. A dictionary makes a related trade, storing repeated values once and substituting short codes. Each technique changes the work needed to retrieve or update an element.",
    limit:"The model omits row offsets, alignment, allocation and lookup work. A missing entry must mean zero by contract. Missing, null, NaN and a signed zero may need distinct representations. Dense values are often easier to scan with SIMD.",
    code:"for i, value in enumerate(row):\n    if value ≠ default:\n        indices.append(i)\n        values.append(value)",
    quiz:["What can eliminate the sparse format’s space saving?","Many live values with wide position indices","More occurrences of the implicit default","When most positions are present, nearly every value also carries an index."],
    refs:["arrow","parquet"]
  })
  define({
    id:"pages",title:"How many translations fit?",
    lead:"A translation lookaside buffer remembers recent virtual-to-physical page translations. Step through twelve accesses with two page sizes and watch translations leave the buffer.",
    knobs:[choice("Stride",["4 KiB","64 KiB","512 KiB","2 MiB"],1,3),range("TLB entries",1,6,3,2),choice("Pattern",["Six addresses twice","Twelve addresses"],0,1)],
    edge:"Stride by a huge page",
    draw([sel,n,mode],f){
      const stride=[4,64,512,2048][sel],k=clamp(f,1,12)-1,offsets=seq(12,i=>i%(mode?12:6)*stride)
      const page=(size:number)=>offsets.map(a=>Math.floor(a/size))
      const a=page(4),b=page(2048),x=lru(a,n),y=lru(b,n)
      let s=heading(22,"4 KiB pages","Page numbers",ice)+cellTrace(23,41,614,a,n,k)
      s+=heading(159,"2 MiB pages",plural(n,"TLB entry","TLB entries"),ice)+cellTrace(23,178,614,b,n,k)
      s+=legend(288,[["Translation hit",mint],["TLB miss",orange],["Recent pages",ice]])
      return frame(12,s,"Address "+bytes(offsets[k]*1024)+" from the aligned start. Its small page is "+a[k]+" and its large page is "+b[k]+". A TLB miss does not imply a disk read.",
        ["4 KiB · TLB misses",x[11].misses],["2 MiB · TLB misses",y[11].misses],
        "Page number = floor(offset ÷ page size). Both simulated TLBs have "+plural(n,"entry","entries")+" and LRU replacement. The virtual address sequence is the same.")
    },
    idea:"More contiguous bytes per translation can increase the working set a TLB covers. A missing translation may require a page-table walk. A page fault is a separate event, for example when a mapping has no resident backing or violates permissions.",
    limit:"Actual CPUs usually have different entry counts for different page sizes. Huge pages can increase fragmentation and fault costs. Check the mappings that the operating system actually supplied and record first-touch work separately.",
    code:"page = floor(virtual_address / page_size)\nif page not in tlb:\n    translate_and_install(page)\naccess_memory()",
    quiz:["Does every TLB miss require fetching data from storage?","No. The page may already be resident.","Yes. Missing translation means missing data.","A cached translation and a resident physical page have different lifetimes."],
    refs:["pages","intel"]
  })
  define({
    id:"hardware",title:"Which socket owns the memory?",
    lead:"A worker runs on one socket. Follow its reads to the memory node that holds each page. Move the pages, then move the work.",
    knobs:[range("Pages on socket A",0,8,6,8," of 8"),choice("Worker",["Socket A","Socket B"],1,0),range("Reads per page",1,8,3,5)],
    edge:"Keep everything local",
    draw([left,where,n],f){
      const k=clamp(f,1,8)-1,owner=k<left?0:1,remote=(where?left:8-left)*n
      let s=""
      for(let i=0;i<2;i++){
        const x=24+338*i
        s+=box(x,16,274,224,ghost,15)+center(x+137,43,"Socket "+(i?"B":"A"),white,20)
        s+=tag(x+41,69,192,i===where?"Running worker":"Idle worker",i===where?mint:dim,42)
        s+=tiles(x+16,171,242,39,8,j=>Number(j>=left)===i?j===k?sand:ice:shadow,j=>Number(j>=left)===i?j:"",i===owner?k:-1,2)
      }
      const start=161+where*338,finish=40+owner*338+(k+.5)*242/8
      s+=journey(start,118,finish,164,.52,where===owner?mint:orange)
      s+=center(330,272,where===owner?"Local path":"Cross-socket path",where===owner?mint:orange,21)
      return frame(8,s,"Page "+k+" lives on socket "+(owner?"B":"A")+". Reads following the highlighted path · "+n+".",
        ["Local reads",8*n-remote],["Remote reads",remote],
        "Worker placement stays fixed. Remote reads = "+plural(remote/n,"remote page")+" × "+plural(n,"uncached read")+" per page. Cycles and joules require separate measurements.")
    },
    idea:"On a NUMA machine, memory distance can depend on where execution and pages are placed. A setup thread can populate pages that other workers later consume from another socket. Local initialization or partitioning can change the paths.",
    limit:"This assumes two nodes, no cache hits, migration or replication. For energy, measure completed work over the same interval with an identified meter boundary and idle policy. Faster execution or fewer remote accesses alone cannot establish energy savings.",
    code:"for worker in workers:\n    run_on_node(worker.node):\n        initialize(worker.partition)\n        process(worker.partition)",
    quiz:["Remote reads fell to zero. What can you say about energy?","Measure it separately for equal completed work.","Energy must fall by the remote-read percentage.","Power, time, idle work and device boundaries can all change. Counts alone do not give joules."],
    refs:["numa","energy"]
  })
}
