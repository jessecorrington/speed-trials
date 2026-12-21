namespace Guide {
  illustrate({
    id:"padding",title:"What fits between two records?",
    lead:"A flag, an ID, a count and a tag travel together in an array. Place each field at a legal address. Then reorder the same fields and check where the next record can start.",
    knobs:[range("Records",1,64,12,8," × 1,024"),choice("ID width",["4 B","8 B"],1,0),choice("ID alignment",["1 B","2 B","4 B","8 B"],3,0)],
    edge:"Allow byte-aligned IDs",
    draw([count,width,align],f){
      const k=stepAt(f,5),n=count*Ki,sizes=[1,width?8:4,2,1],a=[1,2**align,2,1]
      const colors=[plum,ice,sand,mint],names=["Flag","ID","Count","Tag"]
      function layout(order:number[]){
        const cells:number[]=[]
        function pad(q:number){while(cells.length%q)cells.push(-1)}
        order.forEach(i=>{pad(a[i]);cells.push(...seq(sizes[i],()=>i))})
        pad(Math.max(...a))
        return cells
      }
      const first=[0,1,2,3],second=[1,2,0,3],a1=layout(first),a2=layout(second)
      const space=608/Math.max(a1.length,a2.length)
      function record(order:number[],r:number[],y:number){
        const m=k===4?r.length:r.lastIndexOf(order[k])+1
        return tiles(26,y,r.length*space,40,r.length,i=>i>=m?ghost:r[i]<0?orange:colors[r[i]],i=>i>=m?"":r[i]<0?"·":names[r[i]][0],-1,2)
          +rep(r.length,i=>i%2?"":center(26+space*(i+.5),y+56,i,dim,14))
      }
      const s=heading(22,"Declared order",bytes(a1.length)+" stride",orange)+record(first,a1,44)
        +heading(142,"ID first",bytes(a2.length)+" stride",mint)+record(second,a2,164)
        +memLegend([...names.map((n,i):[string,string]=>[n,colors[i]]),["Gap",orange]])
      return frame(5,s,k===4?"Round both strides to a multiple of "+bytes(Math.max(...a))+". The next record starts there.":
        "Place "+names[first[k]]+" at byte "+a1.indexOf(first[k])+" above and "+names[second[k]]+" at byte "+a2.indexOf(second[k])+" below. Orange cells are unused.",
        ...both("Declared order",a1.length*n,"ID first",a2.length*n),
        "Each record holds "+bytes(sum(sizes))+" of fields. Multiply each stride by "+fmt(n)+" records. Padding per record changes from "+bytes(a1.length-sum(sizes))+" to "+bytes(a2.length-sum(sizes))+".")
    },
    idea:"A field starts at an offset divisible by its alignment. The whole record also needs a legal stride. Grouping fields by alignment can fill holes without relaxing alignment or changing field values.",
    limit:"Here the ID alignment is configurable and the count always needs two-byte alignment. Verify the real compiler layout and allocation class. Reordering public structs can break ABI, reflection or serialization. Packed atomics can become invalid.",
    code:"record = {flag: u8, id: ID, count: u16, tag: u8}\nprivate_record = {id: ID, count: u16, flag: u8, tag: u8}\ncheck_offsets_and_array_stride(target)",
    quiz:["Why round a record up even after its last field fits?","The next element needs aligned fields too","Every record must fill a cache line","An array repeats the stride. Its elements must all meet the same layout rules."],refs:["layout","alignment"]
  })
  illustrate({
    id:"offsets",title:"How far can a shorter link reach?",
    lead:"Many links point into one stable region. Keep one base address and make each link an unsigned byte offset. Reserve the largest number for null, then try to reach the last byte.",
    knobs:[range("Links",1,64,16,24),choice("Region",["4 KiB","65,535 B","64 KiB","1 GiB","4 GiB"],0,2),choice("Offset width",["16 bits","32 bits"],0,0)],
    edge:"Hit the null sentinel",
    draw([n,r,w],f){
      const region=[4*Ki,65535,64*Ki,Gi,4*Gi][r],width=w?4:2,sentinel=2**(width*8)-1
      const ok=region<=sentinel,cost=ok?8+n*width:8*n,k=stepAt(f,4)
      let s=heading(24,"Region",fmt(region)+" B",ice)
      s+=node(26,52,120,76,"Base","8 B",ice,k===0)+arrow(154,90,190,90,k===0?ice:edge)
      s+=tiles(200,60,435,60,9,i=>i===8?k>=2&&!ok?orange:mint:i===0?ice:ghost,i=>i===0?"0":i===8?"last":"",k===1?8:-1)
      s+=text(26,154,"Last offset  "+fmt(region-1),white,17)+end(634,154,"Null  "+fmt(sentinel),sand,17)
      const m=Math.max(n*8,cost)
      s+=band(26,186,608,21,[[8*n,orange]],m)+band(26,222,608,21,ok?[[8,ice],[width*n,mint]]:[[cost,orange]],m)
      s+=memLegend([["Addresses",orange],["Base",ice],["Offsets",mint]])
      return frame(4,s,["Every link currently carries its own eight-byte address.",
        "The last byte is "+fmt(region-1)+" bytes from the base. A null link must be distinguishable.",
        ok?"Each valid offset fits below the sentinel.":"The last byte cannot be represented unambiguously. Reject this layout.",
        ok?"Store "+plural(n,"offset")+" and one base. For a small table the base can cost more than it saves.":"Keep the original addresses. Truncating a link could point to the wrong object."][k],
        ...both("Full addresses",n*8,ok?"Base and offsets":"Fallback addresses",cost),
        ok?"One 8 B base + "+n+" × "+width+" B offsets. The region itself is identical on both sides.":"A "+width*8+"-bit offset with one null code covers at most "+fmt(sentinel)+" bytes. Both paths use "+n+" × 8 B.")
    },
    idea:"If every destination belongs to one allocation, the address of each link can be reconstructed from a shared base. Reducing link width is useful only when the saved space covers the base and any new metadata.",
    limit:"Prove bounds and object lifetime before dereferencing. This model admits byte targets. Typed targets may require alignment and space for an entire object. Preserve relative positions on moves and obey the language’s pointer rules.",
    code:"if region_size > NULL_CODE: return use_addresses()\nif code == NULL_CODE: return null\nrequire code < region_size\nreturn region[code]",
    quiz:["Can 16 bits cover a 65,536-byte region plus null?","No, the sentinel needs another code","Yes, the highest byte is 65,535","There are exactly 65,536 codes. Reserving one leaves room for 65,535 distinct byte positions."],refs:["layout","arrow"]
  })
  illustrate({
    id:"nullable",title:"Should every row pay for a rare field?",
    lead:"Twelve rows can each hold an optional value. Both layouts use a bitmap for presence. Try replacing empty value slots with a compact list and a small index.",
    knobs:[range("Present values",0,12,3,12),choice("Value width",["1 B","4 B","16 B","64 B"],2,1),choice("Rank checkpoints",["None","Every 6 rows","Every 3 rows"],1,2)],
    edge:"Populate every row",
    draw([n,v,q],f){
      const w=[1,4,16,64][v],meta=[0,4,8][q],k=stepAt(f,12)
      const mask=seq(12,i=>i*5%12<n),rank=mask.slice(0,k).filter(Boolean).length
      let s=heading(23,"Inline values",bytes(12*w)+" + 2 B",orange)
      s+=tiles(25,48,610,41,12,i=>mask[i]?ice:orange,i=>mask[i]?i+1:"–",k)
      s+=tiles(25,102,610,30,12,i=>mask[i]?mint:ghost,i=>+mask[i],k)
      if(mask[k])s+=arrow(25+610*(k+.5)/12,140,25+610*(rank+.5)/12,181,mint,2.5)
      s+=tiles(25,188,610,40,12,i=>i<n?ice:ghost,i=>i<n?mask.map((v,j)=>v?j+1:0).filter(Boolean)[i]:"",mask[k]?rank:-1)
      s+=text(26,248,"Dense values  "+bytes(n*w),ice,16)+end(634,248,"Rank index  "+bytes(meta),mint,16)
      s+=memLegend([["Value",ice],["Empty slot",orange],["Present bit",mint]])
      return frame(12,s,mask[k]?"Row "+(k+1)+" is present. "+plural(rank,"earlier set bit")+" put it at zero-based index "+rank+".":"Row "+(k+1)+" has no value. A zero bit lets the reader skip the side array.",
        ...both("Inline plus bitmap",12*w+2,"Side array plus index",n*w+2+meta),
        "Both keep a 2 B bitmap. The compact layout keeps "+n+" × "+w+" B plus "+meta+" B of two-byte rank checkpoints. Count set bits from the nearest checkpoint.")
    },
    idea:"A bitmap tells you if a value exists. The number of earlier set bits, called its rank, identifies its position in a compact array. Checkpoints trade a few stored counts for less scanning.",
    limit:"Assume a read-mostly batch, packed arrays, no headers and a checkpoint at each group start when enabled. Changing presence can shift many values. Null remains distinct from zero, an empty string and the default.",
    code:"if !present[i]: return null\nj = count_present_before(i)\nreturn values[j]",
    quiz:["Why might the dense side array cost more for a full column?","The rank index remains even when no slots are saved","A bitmap cannot represent every row as present","When all values are present, both store every value. The optional rank checkpoints become pure overhead."],refs:["arrow","parquet"]
  })
  illustrate({
    id:"bits",title:"How many states fit in one byte?",
    lead:"Store a small code for each event. Choose the size of the alphabet and trace a code as it crosses a byte boundary. Count the padding that remains at the end.",
    knobs:[range("Events",1,16,10,9),choice("Possible states",["2","3","5","16","32","129"],2,5),choice("Packing",["Continuous","Stay inside a byte"],0,1)],
    edge:"Need the eighth bit",
    draw([n,q,whole],f){
      const states=[2,3,5,16,32,129][q],w=Math.ceil(Math.log2(states)),per=Math.floor(8/w),k=stepAt(f,n)
      const start=(i:number)=>whole?8*Math.floor(i/per)+i%per*w:i*w,size=Math.ceil((start(n-1)+w)/8)
      const owners=Array<number>(size*8).fill(-1),code=(i:number)=>i%states
      for(let i=0;i<n;i++)owners.fill(i,start(i),start(i)+w)
      const bit=(i:number,id:number)=>code(id)>>(w-1-(i-start(id)))&1
      let s=heading(22,plural(states,"state"),plural(w,"bit")+" per code")
      s+=tiles(26,43,608,32,n,i=>i===k?mint:i<k?ice:ghost,i=>code(i),k)
      const cols=Math.min(4,size),pitch=616/cols
      s+=rep(size,i=>{
        const x=25+pitch*(i%cols),y=94+34*Math.floor(i/cols)
        return tiles(x,y,pitch-10,27,8,j=>{const id=owners[i*8+j];return id<0?orange:id===k?mint:id<k?ice:ghost},
          j=>{const p=i*8+j,id=owners[p];return id<0?"·":id>k?"":bit(p,id)},-1,1)
      })
      s+=text(26,245,"Code "+code(k)+" = "+code(k).toString(2).padStart(w,"0"),mint,17)
        +end(634,245,"Bit "+start(k)+" through "+(start(k)+w-1),white,17)
      s+=memLegend([["Current code",mint],["Earlier bits",ice],["Unused",orange]])
      return frame(n,s,"Event "+(k+1)+" stores "+code(k)+" in bits "+start(k)+" through "+(start(k)+w-1)+", high bit first. "+(start(k)%8+w>8?"It crosses a byte boundary.":"It fits in one byte."),
        ...both("One byte per code",n,"Packed storage",size),
        "Choose the least width with 2 to that power ≥ "+states+". "+n+" × "+w+" bits of data leave "+plural(8*size-n*w,"unused bit")+" in "+bytes(size)+".")
    },
    idea:"An alphabet of five symbols needs only three bits. Tight packing lets one code span bytes. Whole-code packing wastes a few bits per byte but can simplify access.",
    limit:"Specify bit order, permitted codes and padding. A one-byte store can clobber a neighbor’s bits in concurrent code. Include masks, read-modify-write work and alignment when comparing implementations.",
    code:"require 0 <= code < states\nstart = bit_offset(index)\nwrite_bits(buffer, start, width, code)\ncheck read_bits(buffer, start, width) == code",
    quiz:["What changes when the alphabet grows from 128 states to 129?","Each code needs eight bits","Seven bits still leave room for one more code","Seven bits represent codes 0 through 127. State 129 needs a new bit."],refs:["arrow","parquet"]
  })
}
