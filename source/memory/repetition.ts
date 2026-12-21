namespace Guide {
  illustrate({
    id:"dictionary",title:"How often must a word repeat?",
    lead:"A column stores fixed-width values. Give each distinct value a code and keep one copy in a dictionary. Cross the 256-value boundary and look at the width of every code.",
    knobs:[choice("Rows",["64","256","512","1,024"],2,2),choice("Different values",["4","32","128","256","257","All"],1,5),range("Bytes per value",2,32,8,8," B")],
    edge:"Give every row a unique value",
    draw([q,u,w],f){
      const n=[64,256,512,1024][q],d=Math.min(n,[4,32,128,256,257,n][u]),cw=d<=256?1:2,k=stepAt(f,4)
      const a=w*n,b=w*d+n*cw,top=Math.max(a,b)
      let s=heading(23,"First eight rows",fmt(d)+" distinct values",ice)
      s+=tiles(25,46,610,39,8,i=>palette[(i%d)%8],i=>k>1?i%d:"v"+(i%d+1),k===1?Math.min(7,d-1):-1)
      s+=text(26,114,"Fixed values",white,17)+end(634,114,bytes(a),orange,17)+band(26,130,608,26,[[a,orange]],top)
      s+=text(26,185,"Dictionary + codes",white,17)+end(634,185,bytes((k>=1?d*w:0)+(k>=2?n*cw:0)),mint,17)
      s+=band(26,201,608,26,[[k>=1?d*w:0,ice],[k>=2?n*cw:0,mint]],top)
      s+=memLegend([["Raw values",orange],["Unique values",ice],["Codes",mint]])
      return frame(4,s,["The input cycles through the distinct values. Each occupies "+bytes(w)+".",
        "Keep one copy of each value in first-seen order. Repeated values share a code.",
        "Encode the column. Codes run from 0 through "+(d-1)+" and cost "+bytes(cw)+" each.",
        b>=a?"The dictionary and codes cost at least as much as the original. Fall back to the raw layout.":"The stored form is smaller here. Constructing it may still require both versions and a lookup table."][k],
        ...both("Raw column",a,"With dictionary",b),
        fmt(n)+" rows × "+w+" B raw. Encoding needs "+d+" values × "+w+" B plus "+fmt(n)+" codes × "+cw+" B. Distinct values are capped at the row count.")
    },
    idea:"A column with a few repeated values can share one representation of each. Increasing cardinality makes the dictionary larger and can widen every index at once.",
    limit:"Assume a known schema with fixed-width entries, no null sentinel, no header and an unsigned code. Strings of differing lengths need boundaries. Include temporary lookup memory, updates and dictionary scope before recommending a format.",
    code:"for value in column:\n    code = dictionary.intern(value)\n    codes.append(code)\ncheck dictionary[codes[i]] == column[i]",
    quiz:["Why can one new distinct value be expensive?","It may widen the entire code column","It must add one copy of every old value","With one-byte codes, all 256 values fit. A 257th requires a wider representation or another block."],refs:["arrow","parquet"]
  })
  illustrate({
    id:"prefix",title:"How much of a key can you leave out?",
    lead:"An ordered block contains twelve equal-length keys. Start a group with one full key, then keep only the changed suffix. Move through the block to see the price of starting a new group.",
    knobs:[range("Common prefix",0,11,9,0," B"),choice("Restart every",["2 keys","3 keys","4 keys","6 keys","12 keys"],2,0),choice("Offset width",["2 B","4 B"],0,1)],
    edge:"Remove the common prefix",
    draw([shared,q,w],f){
      const stride=[2,3,4,6,12][q],n=12,k=stepAt(f,n),ow=w?4:2,base=k-k%stride,restarts=n/stride
      const body=12*12-(n-restarts)*shared,meta=n+restarts*ow
      let s=heading(22,"12-byte keys","Read from key "+(base+1),ice)
      s+=rep(12,i=>{
        const x=26+309*Math.floor(i/6),y=45+32*(i%6),full=i%stride===0
        return text(x,y+11,i+1,i===k?white:dim,15)
          +box(x+28,y-1,248,24,shadow,4,i===k?white:"none")
          +cells(x+29,y,246,22,12,1,j=>j<shared?full?ice:ghost:i>=base&&i<=k?mint:edge,-1,2)
          +(full?circle(x+289,y+11,5,sand):"")
      })
      s+=memLegend([["Full prefix",ice],["Borrowed",ghost],["Read suffix",mint],["Restart",sand]])
      return frame(n,s,k===base?"Write this key in full and add a restart offset. A reader can begin here.":"Store a one-byte prefix length and "+bytes(12-shared)+" of suffix. A seek from the restart decodes "+plural(k-base+1,"key")+".",
        ...both("Full keys",144,"Encoded block",body+meta),
        "Omit "+shared+" B from "+(n-restarts)+" keys. Add a 1 B length to every key, including restarts, plus "+restarts+" × "+ow+" B restart offsets. The resulting key data takes "+body+" B.")
    },
    idea:"Adjacent sorted keys often share initial bytes. A decoder can rebuild a key from its predecessor and a short suffix. Periodic full keys put an upper bound on reconstruction work.",
    limit:"This simplified fixed-length format includes positions and prefix lengths. Real blocks can add length fields and checksums. Count temporary reconstruction space and validate the order, malformed lengths and block boundaries.",
    code:"if at_restart(i): remember_offset()\nprefix = 0 if at_restart(i) else common(prev, key)\nwrite_u8(prefix)\nwrite(key[prefix:])",
    quiz:["What happens if every key starts differently?","Metadata adds bytes with no prefix saving","The restart table automatically disappears","The format still writes lengths and offsets. An adaptive encoder may prefer full keys."],refs:["blocks","parquet"]
  })
  illustrate({
    id:"varints",title:"Can you fit the next ID in seven bits?",
    lead:"Keep the first unsigned ID in four bytes and store subsequent gaps in groups of seven bits. Watch the continuation flag when a gap grows from 127 to 128.",
    knobs:[range("IDs",3,10,8,8),choice("Ordinary gap",["0","1","127","128","16,384","268,435,456"],2,5),choice("Middle jump",["Ordinary","16,384","536,870,912"],1,2)],
    edge:"Make every gap cost five bytes",
    draw([n,q,r],f){
      const gap=[0,1,127,128,16384,268435456][q],k=stepAt(f,n),mid=Math.floor(n/2)
      const gaps=seq(n,i=>i===0?1000:i===mid?[gap,16384,536870912][r]:gap)
      function width(v:number){let w=1;while(v>=128){w++;v=Math.floor(v/128)}return w}
      const sizes=gaps.map((v,i)=>i?width(v):4)
      let s=heading(23,"ID  "+fmt(sum(gaps.slice(0,k+1))),k?"Gap  "+fmt(gaps[k]):"Fixed base",ice)
      s+=rep(n,i=>{
        const d=612/n,x=24+d*i
        return cells(x,55,d,114,1,5,j=>j<5-sizes[i]?ghost:i===0?ice:i===k?mint:i<k?edge:shadow,-1,4)
          +center(x+d/2,188,i+1,i===k?white:dim,15)
      })
      const pieces=seq(sizes[k],i=>Math.floor(gaps[k]/2**(i*(k?7:8)))%(k?128:256)+(k&&i<sizes[k]-1?128:0))
      s+=text(26,231,"Bytes · hex",dim,17)+tiles(166,211,468,40,pieces.length,()=>k?mint:ice,i=>pieces[i].toString(16).toUpperCase().padStart(2,"0"))
      s+=memLegend([["Base",ice],["Current gap",mint],["Earlier gaps",edge]])
      return frame(n,s,k?"Gap "+fmt(gaps[k])+" needs "+plural(sizes[k],"byte")+". In each byte, a high bit of one means another group follows.":"Write the base as a little-endian unsigned 32-bit value. The remaining entries use unsigned gaps.",
        ...both("Fixed-width IDs",4*n,"Base plus gaps",sum(sizes)),
        "4 B base + "+sizes.slice(1).join(" + ")+" B for successive gaps. A zero gap still occupies one byte. These inputs stay within 32 bits.")
    },
    idea:"A sorted sequence can contain large values with small adjacent differences. Encoding small nonnegative gaps in seven-bit chunks often shrinks the stream. A fifth chunk makes a large gap wider than a fixed-width integer.",
    limit:"Reject decreasing IDs for this unsigned scheme. Bound the decoded width, cumulative sum and number of bytes. Random reads need reconstruction from a base or additional indexes. Decoding has a CPU cost.",
    code:"write_le32(ids[0])\nfor prev, next in adjacent(ids):\n    require next >= prev\n    write_unsigned_varint(next - prev)",
    quiz:["How many bytes does a gap of 128 need here?","Two","One","One group carries seven data bits. Its largest value is 127."],refs:["encoding","parquet"]
  })
  illustrate({
    id:"rle",title:"What is a run of one worth?",
    lead:"Compress a row of byte values into a value followed by a count. Set a small count limit to see a long run split, then try alternating values.",
    knobs:[range("Input bytes",4,24,20,18),range("Run length",1,16,6,1),choice("Maximum count",["3","7","15","255"],1,3)],
    edge:"Alternate every byte",
    draw([n,span,q],f){
      const limit=[3,7,15,255][q],color=(i:number)=>Math.floor(i/span)%2?plum:ice
      const groups:{start:number,size:number}[]=[]
      for(let i=0;i<n;){
        const size=Math.min(n-i,span-i%span,limit)
        groups.push({start:i,size});i+=size
      }
      const k=stepAt(f,groups.length+1),done=k===groups.length,last=groups[Math.min(k,groups.length-1)]
      let s=heading(23,"Input row",bytes(n),orange)
      s+=tiles(25,51,610,40,n,i=>i<last.start||done?edge:color(i),undefined,done?-1:last.start,2)
      s+=heading(126,"Value + count",bytes(k*2)+" written",mint)
      s+=rep(groups.length,i=>{
        const g=groups[i],x=26+51*(i%12),y=154+48*Math.floor(i/12)
        return box(x,y,45,38,i<k?color(g.start):ghost,5,i===k?white:"none")
          +center(x+22,y+19,i<=k?g.size:"",i<k?ink:dim,18)
      })
      s+=memLegend([["Value A",ice],["Value B",plum],["Processed",edge]])
      return frame(groups.length+1,s,done?"All counts add back to "+n+". This representation costs "+bytes(2*groups.length)+" before headers.":
        "From input position "+(last.start+1)+", take "+plural(last.size,"byte")+". "+(last.size===limit&&last.start+last.size<n&&color(last.start+last.size)===color(last.start)?"The count limit splits the same value across pairs.":"Write this value and its count."),
        ...both("Original",n,"Encoded pairs",2*groups.length),
        plural(groups.length,"pair")+" × 2 B. Both fields use a whole byte, even at a low count limit. Runs must average more than two input bytes to shrink this example.")
    },
    idea:"A long run repeats a single symbol for little cost. A short run still needs a count, so a codec can choose between raw blocks and run blocks based on the actual sequence.",
    limit:"The count cap is a teaching control. Include mode markers, block headers and decoder state in an actual format. Validate nonzero counts and bound output length before expanding runs.",
    code:"while input_left:\n    n = count_same_up_to(limit)\n    emit(value, n)\n    advance(n)",
    quiz:["How large is an alternating 12-byte row after encoding?","24 bytes","12 bytes","Each of twelve one-byte runs needs its own value and count."],refs:["parquet","arrow"]
  })
}
