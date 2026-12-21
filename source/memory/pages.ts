namespace Guide {
  illustrate({
    id:"cow",title:"Who pays for a shared page?",
    lead:"A parent populates eight pages, then forks workers. Each worker writes one byte in the same set of pages. Compare the sum of resident sizes with the sum of proportional shares.",
    knobs:[range("Workers",1,4,3,4),range("Pages written per worker",0,8,3,8),choice("Page size",["4 KiB","16 KiB","2 MiB"],0,0)],
    edge:"Write every page",
    draw([n,dirty,q],f){
      const w=[4*Ki,16*Ki,2*Mi][q],k=stepAt(f,n+2),workers=k?n:0,done=Math.max(0,k-1),pages=8+dirty*done
      let s=heading(21,"Writes to "+dirty+" pages",plural(pages,"physical page"))
      s+=rep(n+1,i=>text(26,63+38*i,i?"Child "+i:"Parent",i<=workers?white:dim,16)
        +tiles(129,47+38*i,506,30,8,j=>i>workers?ghost:i&&i<=done&&j<dirty?orange:j<dirty&&done===n||!workers?mint:ice))
      s+=text(26,248,"Σ RSS  "+bytes(8*(workers+1)*w),ice,17)+end(634,248,"Σ PSS  "+bytes(pages*w),mint,17)
      s+=memLegend([["Shared",ice],["Original only",mint],["Private copy",orange]])
      return frame(n+2,s,k===0?"The parent owns eight resident pages. There are no children yet.":k===1?"Each process maps every page. Proportional set size divides the cost of each shared page among its mappings.":
        "Child "+done+" writes to "+plural(dirty,"page")+". "+(dirty?"The worker receives private copies. The total number of mappings stays fixed.":"No private copies are needed."),
        ...both("Summed RSS · final",8*(n+1)*w,"Summed PSS · final",(8+n*dirty)*w),
        "Count 8 × "+(n+1)+" mappings for resident set size. Count 8 originals + "+n+" × "+dirty+" copies for proportional shares across this closed group. Each page costs "+bytes(w)+".")
    },
    idea:"RSS counts each resident mapping in each process. PSS assigns each mapping a fraction of the physical page. Across all sharers, those fractions add up to one page. Copy-on-write breaks sharing at the write granularity.",
    limit:"All original and copied pages stay resident. There are no outside sharers, partial huge-page splits, extra mappings or rounding. A real process includes stacks, code, tables and unrelated allocations. A container charge follows its own rules.",
    code:"warm_parent_pages()\nfork_workers()\nfor worker in workers:\n    write_one_byte_per_selected_page()\ncompare_group_rss_and_pss_at_same_barrier()",
    quiz:["Why can the sum of RSS stay flat while physical use rises?","Private copies replace shared mappings one for one","RSS always ignores private pages","Each worker maps the same number of resident pages. More of those mappings now need separate frames."],refs:["fork","smaps","cgroup"]
  })
  illustrate({
    id:"mapped",title:"Which part of a mapped file is resident?",
    lead:"A reader needs selected pages from a sixteen-page file. Compare a full anonymous copy with a file mapping. Switch between the process view and the whole machine’s file and data pages.",
    knobs:[range("Pages touched",1,16,3,16),choice("File cache before read",["Cold","Entire file warm"],0,1),choice("Count pages in",["This process","Cache and process"],0,0)],
    edge:"Touch the entire mapping",
    draw([n,warm,system],f){
      const k=stepAt(f,n+1),w=4*Ki,cache=warm?16:k,a=16+(system?16:0),b=system&&warm?16:n
      let s=heading(24,system?"Cache + process":"Process RSS",n+" reads planned",ice)
      function row(y:number,name:string,count:number,c:string){
        return text(26,y+18,name,dim,16)+tiles(184,y,450,34,16,i=>i<count?c:ghost)
      }
      s+=row(53,"Eager copy",16,orange)+row(100,"Eager cache",16,system?ice:edge)
      s+=row(164,"Mapped here",k,mint)+row(211,"Mapped cache",cache,system?ice:edge)
      s+=memLegend([["Anonymous",orange],["Mapped",mint],["File cache",ice],["Excluded",edge]])
      return frame(n+1,s,k?"The reader has touched "+plural(k,"mapped page")+". "+(system?"Each mapped page is the same physical page as its file-cache entry. Count it once.":"File-cache pages outside the process mapping are excluded."):"After setup the eager read has filled a full copy. Mapping reserves an address range. The example has faulted in no mapped pages yet.",
        ...both("Eager · after reads",a*w,"Mapped · after reads",b*w),
        system?"The eager path has 16 anonymous pages and 16 cached file pages. The map uses the same file pages as the cache, "+b+" in total.":"Only resident process mappings count here. The eager path touches 16 anonymous pages. The mapping touches "+n+" file pages. Each page is 4 KiB.")
    },
    idea:"Mapping lets the application address file-backed storage directly. Pages can become resident as they are used. A page already in the file cache need not be mapped into this process yet.",
    limit:"Assume ordinary buffered reads, no readahead, fault-around, eviction, writes or extra copies. The system view counts the selected pages only. Record cold and warm runs separately. File truncation, page faults and address-space limits can change the design.",
    code:"range = map_read_only(file)\nfor page in selected_pages:\n    consume(range[page])\nwait_for_all_readers()\nunmap(range)",
    quiz:["Is a mapped file page a second physical copy of the same cached page here?","No, the two views share one page","Yes, sum both rows in the diagram","The resident mapping points at the file-cache page. The second row describes the same storage at a different boundary."],refs:["mapping","smaps","advice"]
  })
  illustrate({
    id:"hot_pages",title:"Can a layout change the resident working set?",
    lead:"Sixteen records occupy the same total bytes either way. Each has a 256-byte hot field and 768 bytes of diagnostics. Read the hot fields first, then request some diagnostics.",
    knobs:[range("Records scanned",1,16,16,16),range("Diagnostics requested",0,16,1,16),choice("Page size",["1 KiB","2 KiB","4 KiB"],2,2)],
    edge:"Read every field",
    draw([n,asked,q],f){
      const w=2**q*Ki,d=Math.min(asked,n),k=stepAt(f,n+d),idx=k<n?k:k-n
      function visit(split:boolean,steps:number){
        const hit=new Set<number>()
        for(let i=0;i<steps;i++){
          const cold=i>=n,j=cold?i-n:i
          const begin=split?cold?4096+j*768:j*256:j*Ki+(cold?256:0)
          const last=begin+(cold?768:256)-1
          for(let p=Math.floor(begin/w);p<=Math.floor(last/w);p++)hit.add(p)
        }
        return hit
      }
      function display(y:number,split:boolean){
        const hit=visit(split,k+1),p=w/256
        let s=heading(y,split?"Hot array first":"Whole records",plural(hit.size,"page")+" · read "+(k+1)+" / "+(n+d),split?mint:orange)
        s+=rep(16*Ki/w,i=>{
          const x=24+i*612*p/64,b=612*p/64
          return box(x,y+20,b-2,67,hit.has(i)?split?mint:orange:ghost,4)
            +cells(x+3,y+24,b-8,59,p/4,4,j=>{
              const v=i*p+j,hot=split?v<16:v%4===0,record=split?hot?v:Math.floor((v-16)/3):Math.floor(v/4)
              return record===idx&&hot===(k<n)?white:hot?ice:edge
            },-1,2)
        })
        return s
      }
      const s=display(25,false)+display(144,true)+memLegend([["Hot field",ice],["Cold field",edge],["Current",white],["Read above",orange],["Read below",mint]])
      return frame(n+d,s,"Read "+(k<n?"the hot field":"diagnostics")+" of record "+(idx+1)+". Count each page once, even if several records touch it.",
        ...both("Together · touched",visit(false,n+d).size*w,"Separated · touched",visit(true,n+d).size*w),
        "Both layouts hold 16 KiB. Scan "+n+" hot fields and the first "+d+" of their diagnostics. Count distinct "+bytes(w)+" pages intersecting any read, including fields spanning two pages.")
    },
    idea:"Separating cold fields can reduce the set of pages needed to serve a common request without reducing total stored bytes. When an array index identifies both halves, no additional pointer is required.",
    limit:"The page sizes are illustrative. Count distinct touches from a page-aligned base with no prefetch or eviction. This is a working-set model. Real residency depends on operating system policy. Include new indexes, cache effects and accesses to both halves.",
    code:"for i in scanned:\n    use(hot[i])\nfor i in diagnostics_requested:\n    use(cold[i])",
    quiz:["Can splitting fields reduce touched pages with the same total storage?","Yes, frequently used bytes can share pages","No, only deleting data can change page touches","Page touches depend on access order and placement. Untouched data can occupy entirely different pages."],refs:["smaps","layout"]
  })
  illustrate({
    id:"page_size",title:"What does a single sparse write commit?",
    lead:"Reserve aligned 2 MiB regions. Write to the beginning of each region in 4 KiB steps. Compare a policy that backs small pages with one that always backs an entire huge page.",
    knobs:[range("Regions",1,8,4,4),choice("4 KiB pages written per region",["1","8","32","128","256","512"],0,5),choice("Writer",["Every region","Alternate regions"],0,0)],
    edge:"Fill all 512 small pages",
    draw([n,q,alternate],f){
      const w=[1,8,32,128,256,512][q],k=stepAt(f,n),count=alternate?Math.ceil(n/2):n
      const active=(i:number)=>i<=k&&(!alternate||i%2===0),b=612/n
      let s=heading(24,"Small pages",w+" / 512 per write",ice)
      s+=rep(n,i=>cells(25+b*i,48,b-6,76,8,8,j=>!active(i)||8*j>=w?ghost:(j+1)*8<=w?ice:plum,-1,1.5))
      s+=heading(155,"Whole huge pages",n*2+" MiB reserved",orange)
      s+=tiles(24,182,612,53,n,i=>active(i)?orange:ghost,i=>active(i)?"2 MiB":"–",k)
      s+=memLegend([["8 small pages",ice],["Partial group",plum],["2 MiB page",orange]])
      return frame(n,s,active(k)?"Write "+plural(w,"small page")+" in region "+(k+1)+". Under the huge-page policy even the first write backs the full 2 MiB.":"Skip region "+(k+1)+". Untouched virtual space requires no data pages here.",
        ...both("Small backing",count*w*4*Ki,"Huge backing",count*2*Mi),
        plural(count,"touched region")+" × "+w+" × 4 KiB versus "+count+" × 2 MiB. Each upper cell groups eight small pages. The policy is fixed for this example.")
    },
    idea:"Large backing units can reduce page-table walks and translation pressure. A sparsely written allocation may instead commit much more physical memory for the same data.",
    limit:"Assume private writes, page-aligned regions and guaranteed huge backing on the second path. Real promotion can fail, split or happen later. Inspect actual mapping sizes, policy, faults, page tables and application latency.",
    code:"reserve_aligned_regions()\nfor region in selected:\n    for page in first_small_pages(region):\n        write_one_byte(page)\ncheck_actual_backing()",
    quiz:["What if all 512 base pages are written in every 2 MiB region?","Both policies back the same payload bytes","Huge pages always need more data bytes","All subpages are in use. Translation costs and page-table memory can still differ."],refs:["pages","smaps"]
  })
}
