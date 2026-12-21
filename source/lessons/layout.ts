namespace Guide {
  define({
    id:"hot_cold",title:"Why fetch a field you never read?",
    lead:"Eight request records each have a small status field and a large diagnostic record. Trace a pass over the status fields, then make diagnostics common.",
    knobs:[range("Diagnostic reads",0,8,1,8," of 8"),choice("Cache line",["32 bytes","64 bytes"],1,1),choice("Reference size",["4 bytes","8 bytes"],1,1)],
    edge:"Read every diagnostic",
    draw([cold,mode,p],f){
      const width=mode?64:32,ptr=p?8:4,n=8,k=clamp(f,1,n)
      // Each original record occupies 64 B. The separated cold records have their own line-aligned 64 B slots.
      const full=n+cold*(64/width-1),hot=Math.ceil(n*(8+ptr)/width),split=hot+cold*64/width
      const reads=seq(n,i=>Math.floor((i+1)*cold/n)>Math.floor(i*cold/n))
      const small=8+ptr
      let s=heading(25,"Status and diagnostics together",full+" lines",orange)
      s+=rep(n,i=>{const x=26+i*76.5
        return box(x,49,73,45,i===k-1?white:ghost,5)+box(x+3,52,9,39,mint,2)+box(x+14,52,56,39,reads[i]?orange:edge,2)+
          (width===32?line(x+37.5,50,x+37.5,95,ink,2,"3 3"):"")})
      s+=heading(129,"Status and reference",split+" lines",mint)
      s+=rep(n,i=>{const x=26+i*(small+4)
        return box(x,154,small+2,33,i===k-1?white:ghost,3)+box(x+1,156,8,29,mint,1)+box(x+10,156,ptr,29,ice,1)})
      s+=rep(n,i=>{const x=26+i*76.5
        const link=reads[i]?line(26+i*(small+4)+10+ptr/2,187,x+36,221,k===i+1?sand:edge,2):""
        return link+box(x,221,73,31,reads[i]?orange:ghost,5,i===k-1?white:"none")})
      s+=end(632,171,hot+" hot + "+cold*64/width+" cold",dim)
      s+=legend(282,[["Status · 8 B",mint],["Reference",ice],["Diagnostics",orange]])
      return frame(n,s,"Record "+k+" needs "+(reads[k-1]?"both fields. The split layout follows a reference into separate storage.":"only its status. Unused diagnostic bytes can ride along in a cache line."),
        ["Together · lines",full],["Separated · lines",split],
        "Each aligned record occupies 64 B. Status plus a "+ptr+" B reference takes "+small+" B in a packed hot array. Each requested 56 B diagnostic occupies a separate aligned slot. Count distinct "+width+" B lines from a cold start.")
    },
    idea:"A cache fills whole lines, even for a small load. Grouping frequently read fields can put several useful records in each fill. A cold path pays to follow its reference and fetch another region.",
    limit:"This example counts unique lines with no eviction. The 4-byte reference is an index, and the model uses a packed byte layout. A real ABI can add padding. Include cold allocations, pointer chasing and errors when testing.",
    code:"for entry in status_index:\n    if needs_detail(entry.status):\n        inspect(diagnostics[entry.id])",
    quiz:["Why might splitting fields hurt an error-heavy workload?","It adds a reference and another memory region to visit","It makes each cache line physically smaller","Hardware line size stays fixed. More of the cold region is touched as errors become common."],
    refs:["memory","alignment"]
  })
  define({
    id:"pointers",title:"What does a pointer chase cost?",
    lead:"Follow the same logical chain of twelve nodes in two physical layouts. The colored numbers are line addresses. Each new address depends on the node just read.",
    knobs:[choice("Node placement",["Far apart","Two interleaved lines","Three interleaved lines"],0,1),range("Cache capacity",1,5,2,3," lines"),choice("Bytes per node",["8 bytes","16 bytes","32 bytes"],1,2)],
    edge:"Let both lines fit",
    draw([mode,capacity,sel],f){
      const per=64/[8,16,32][sel],k=clamp(f,1,12)-1
      const lines=mode+1
      const scattered=seq(12,i=>mode===0?(i*7)%12:Math.floor(i/(lines*per))*lines+i%lines)
      const compact=seq(12,i=>Math.floor(i/per))
      const a=lru(scattered,capacity),b=lru(compact,capacity)
      let s=heading(21,"Linked traversal",capacity+"-line cache",ice)+cellTrace(22,39,616,scattered,capacity,k)
      s+=heading(158,"Contiguous traversal",per+" nodes per line",ice)+cellTrace(22,176,616,compact,capacity,k)
      s+=legend(286,[["Miss · fetch",orange],["Hit · reuse",mint],["Resident line",ice]])
      const visit=(entry:typeof a[number])=>entry.hit?"hits line "+entry.key:"loads line "+entry.key+(entry.evicted===undefined?"":" and evicts "+entry.evicted)
      return frame(12,s,"Visit "+(k+1)+" of 12. The linked version "+visit(a[k])+". The array "+visit(b[k])+".",
        ["Linked · total misses",a[11].misses],["Array · total misses",b[11].misses],
        "Start empty. Each miss fetches 64 B. When full, evict the least recently used line. The two paths request "+bytes(64*a[11].misses)+" and "+bytes(64*b[11].misses)+" of fills in this model.")
    },
    idea:"A linked structure describes logical order. It says little about physical placement. A compact representation can use indices and keep adjacent nodes in the same line. The next load may hit a line the processor has already fetched.",
    limit:"This fully associative cache uses exact LRU replacement, no hardware prefetch and one line per node access. A packed array with random indices can still chase pointers. Real hardware can overlap independent misses. Count cache misses and stalled cycles separately.",
    code:"while id ≠ end:\n    node = nodes[id]\n    visit(node.payload)\n    id = node.next_index",
    quiz:["Does replacing pointers with integer indices guarantee locality?","No. The order of addresses still matters.","Yes. Integers always fit in cache.","An index into a shuffled array can still lead to a different line on every visit."],
    refs:["memory","intel"]
  })
  define({
    id:"soa",title:"Should these records be columns?",
    lead:"A loop visits eight records with four 8-byte fields each. Highlight the fields it actually needs, then follow the same scan across columns.",
    knobs:[range("Fields read per record",1,4,1,4),choice("Cache line",["16 B","32 B","64 B"],2,2),choice("First field",["X","Y","Z","W"],0,1)],
    edge:"Read all four fields",
    draw([fields,sel,start],f){
      const width=[16,32,64][sel],k=clamp(f,1,8)-1
      const chosen=(j:number)=>(j+4-start)%4<fields
      let s="",counts:number[]=[]
      for(let pass=0;pass<2;pass++){
        const y=pass?155:7
        const row=(i:number)=>pass?i%8:Math.floor(i/4)
        const field=(i:number)=>pass?Math.floor(i/8):i%4
        const touched=new Set(seq(32,i=>i).filter(i=>chosen(field(i))).map(i=>Math.floor(i*8/width)))
        const count=touched.size
        counts.push(count)
        s+=heading(y+16,pass?"Columns · SoA":"Records · AoS",plural(count,"line"),pass?mint:orange)
        s+=rep(32,i=>{
          const x=25+i%16*38.2,yy=y+39+Math.floor(i/16)*42,j=field(i)
          const c=chosen(j)?palette[j]:ghost
          return box(x+2,yy,34,33,c,4,row(i)===k?white:"none",2)+
            center(x+19,yy+16,"XYZW"[j],c===ghost?dim:ink,16)+
            (i%(width/8)===0?line(x,yy-3,x,yy+36,white,1.4):"")
        })
      }
      s+=legend(289,[["Read fields",mint],["Unused",ghost],["Line boundary",white]])
      return frame(8,s,"The outline follows record "+(k+1)+". In columns, neighboring entries of the same field are consecutive. A full row crosses four column positions.",
        ["AoS · bytes fetched",bytes(counts[0]*width)],["SoA · bytes fetched",bytes(counts[1]*width)],
        "One cold pass with no eviction. Count distinct "+width+" B lines containing the selected fields. Both layouts supply "+bytes(fields*8*8)+" of useful values.")
    },
    idea:"An array of structs places a record’s fields side by side. A struct of arrays places each field in its own array. The second arrangement can give a vector instruction consecutive values for the same operation. A blocked hybrid can keep related columns close.",
    limit:"The example starts on a line boundary and excludes writes, conversion and repacking. If you need the whole record, a column layout can create several streams to track. Reorder or filter all columns together to preserve identity.",
    code:"records:  point[i].x += dx\ncolumns:  x[i] += dx\n          // y, z and w stay in other arrays",
    quiz:["A loop reads every field exactly once. How many useful bytes disappear when transposed?","None. The physical order changes.","Three quarters of the record.","A layout changes where the bytes sit. Reading everything still requires the same payload."],
    refs:["arrow","llvm"]
  })
  define({
    id:"packing",title:"How much space is between the fields?",
    lead:"Build the same three-field record twice. Reorder fields and vary the alignment rules to see the holes between them and the padding at the end.",
    knobs:[choice("Largest field",["4 bytes","8 bytes"],1,0),choice("Middle field",["2 bytes","4 bytes"],1,0),choice("Alignment cap",["Natural","4 bytes","1 byte"],0,2)],
    edge:"Pack to a single byte",
    draw([big,mid,mode],f){
      const widths=[1,big?8:4,mid?4:2],cap=[8,4,1][mode],alignment=Math.min(cap,Math.max(...widths)),k=clamp(f,1,4)
      const align=(v:number,a:number)=>Math.ceil(v/a)*a
      function layout(order:number[]){
        const slots:number[]=[]
        for(const id of order){
          while(slots.length<align(slots.length,Math.min(cap,widths[id])))slots.push(-1)
          slots.push(...Array(widths[id]).fill(id))
        }
        while(slots.length<align(slots.length,alignment))slots.push(-2)
        return slots
      }
      const a=layout([0,1,2]),b=layout([1,2,0]),slots=Math.max(12,a.length,b.length),pitch=614/slots
      let s=""
      for(const [p,t] of [a,b].entries()){
        const y=p?136:8,order=p?[1,2,0]:[0,1,2]
        s+=heading(y+17,p?"Largest first":"Declared order",t.length+" B · "+(t.length-sum(widths))+" padding",p?mint:orange)
        s+=tiles(23,y+42,614,41,slots,i=>i>=t.length?shadow:t[i]<0?edge:palette[t[i]],i=>i>=t.length?"":t[i]<0?"·":"ABC"[t[i]],-1,3)
        s+=rep(t.length,i=>(k===4?t[i]===-2:t[i]===order[k-1])?line(26+pitch*i,y+92,20+pitch*(i+1),y+92,white,3):"")
      }
      s+=legend(276,[["A · 1 B",mint],["B · "+widths[1]+" B",ice],["C · "+widths[2]+" B",orange],["Padding",edge]])
      return frame(4,s,k===4?"Tail padding makes the next record start at the required alignment. The largest required alignment here is "+alignment+" B.":"Field "+k+" in each ordering starts at its next allowed offset. The dots are unused bytes.",
        ["Declared stride",bytes(a.length)],["Reordered stride",bytes(b.length)],
        "Align each offset to the smaller of its field width and the alignment cap. Round the final size to the record’s alignment. The three fields contain "+sum(widths)+" B of payload.")
    },
    idea:"A compiler can leave space so a load starts at an address suitable for its type. Tail padding ensures the next element of an array also starts correctly. Reordering internal fields often removes holes while keeping natural alignment.",
    limit:"These are explicit layout rules for a toy ABI. Packing a struct can introduce unaligned accesses, change atomic safety or break a wire or binary contract. Check offsets and generated loads on every target before changing a public layout.",
    code:"offset = round_up(offset, align_of(field))\nplace(field, offset)\noffset += size_of(field)\nstride = round_up(offset, record_alignment)",
    quiz:["Why can a struct end with unused bytes?","The next element must start correctly aligned","Every struct needs a null terminator","Tail padding makes the stride compatible with the required alignment of every element."],
    refs:["alignment","intel"]
  })
}
