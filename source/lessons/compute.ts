namespace Guide {
  define({
    id:"algorithm",title:"When does a lookup table pay for itself?",
    lead:"Search the same records again and again. Rearrange them by ID once, then see how many requests it takes to recover the work of building an index.",
    knobs:[range("Lookups",1,12,6,1),range("Records",4,16,12,12),choice("Requested ID",["First record","Middle record","Last record"],2,0)],
    edge:"Ask for the first item once",
    draw([n,size,pos],f){
      const k=clamp(f,1,n),visits=[1,Math.ceil(size/2),size][pos],key=size-visits
      const total=n*visits,index=size*2+n
      let s=heading(23,"Scan until ID "+key,"Lookup "+k+" of "+n)
      s+=tiles(24,46,612,43,size,i=>i===visits-1?sand:i<visits?orange:ghost,i=>size-i-1,visits-1)
      s+=text(26,113,plural(k*visits,"record read")+" so far",orange,18)
      s+=heading(154,"Direct table by ID",size+" reads + "+size+" writes",ice)
      s+=tiles(24,177,612,43,size,i=>i===key?mint:ghost,i=>i,key)
      s+=text(26,244,"Probe slot "+key+" directly",mint,18)+end(634,244,plural(k,"probe")+" so far",mint)
      s+=legend(281,[["Before match",orange],["Match",sand],["Indexed lookup",mint]])
      const cross=visits===1?"No finite number of these lookups recovers the build.":"The table uses fewer touches starting at lookup "+(Math.floor(2*size/(visits-1))+1)+"."
      return frame(n,s,"Lookup "+k+" finds ID "+key+" after "+plural(visits,"read")+". The table needs one probe after setup.",
        ["Scan · touches",total],["Build + probe · touches",index],
        "Scan "+plural(visits,"item")+" for each of "+plural(n,"lookup")+". Table cost = 2 × "+size+" touches to build it plus "+plural(n,"probe")+". "+cross)
    },
    idea:"The first row stores records in descending ID order. Dense unique IDs from zero to the last slot make the second row possible. The up-front work buys a constant number of table reads per lookup, even for a key near the end of the original list.",
    limit:"Assume fixed-size records and successful queries. A touch treats a read and a write equally and ignores caching across queries. Sparse IDs, duplicates, invalidation and memory pressure can make the table expensive. Use actual key frequencies and include construction in short-lived jobs.",
    code:"for record in records:\n    by_id[record.id] = record\n\nfor id in valid_requests:\n    emit(by_id[id])",
    quiz:["Every lookup finds the first item. Can this table save touches?","No. Both paths already read one slot per lookup.","Yes. Direct lookup is constant time.","The early exit already gives one read for this workload. Building the table adds work."],
    refs:["sqlite","bisect"]
  })

  define({
    id:"fastpath",title:"How common is the common case?",
    lead:"A decoder can return a shared empty result when the input is empty. Every request pays for checking the length. Find the mix where that check breaks even.",
    knobs:[range("Empty inputs",0,12,8,0," of 12"),range("Full decoder cost",2,12,6,6," units"),range("Guard cost",1,3,1,2," units")],
    edge:"Send only nonempty inputs",
    draw([hits,full,guard],f){
      const k=clamp(f,1,12),trace=seq(12,i=>Math.floor((i+1)*hits/12)>Math.floor(i*hits/12)),hit=trace[k-1]
      const a=12*full,b=12*guard+(12-hits)*full
      let s=heading(23,"Input lengths","Request "+k+" of 12")
      s+=tiles(24,46,612,38,12,i=>trace[i]?mint:ice,i=>trace[i]?0:1+(i*3)%8,k-1)
      s+=node(26,123,166,81,"Every request","Length test",ice,true)
      s+=arrow(206,155,363,131,hit?mint:edge)+arrow(206,173,363,223,hit?edge:orange)
      s+=center(284,119,"Empty",mint,17)+center(283,219,"Nonempty",orange,17)
      s+=node(377,99,256,70,"Return shared result",plural(hits,"input"),mint,hit)
      s+=node(377,189,256,70,"Run full decoder",plural(12-hits,"input"),orange,!hit)
      s+=text(26,280,"Saved decoder work  "+hits*full,mint,17)+end(634,280,"Guard overhead  "+12*guard,orange,17)
      return frame(12,s,hit?"Length is zero. The contract allows the exact empty result without decoding.":"Length is positive. The guard runs first and the full decoder still validates every byte.",
        ["Always decode",a+" units"],["With guard",b+" units"],
        "The guard costs 12 × "+guard+" and avoids "+hits+" × "+full+" units. It saves work only when the hit fraction exceeds "+fmt(100*guard/full)+"%. These weights are hypothetical.")
    },
    idea:"A fast path recognizes an input whose answer is already known. The full path still handles everything else. Here the returned empty result is immutable, and all nonempty inputs take the same modeled work. The color of each request shows which route it takes.",
    limit:"A public API may distinguish absent, empty and invalid input. Watch for skipped callbacks or a changed error location. Check the compiler output for an existing shortcut and use a real mix of inputs, including mostly misses.",
    code:"if input.length == 0:\n    return immutable_empty_result\nreturn decode_and_validate(input)",
    quiz:["Where does the guard cost belong?","On every request that reaches it","Only on requests taking the shortcut","The decision itself is work. A miss pays for both the check and the ordinary decoder."],
    refs:["go","gcc"]
  })

  define({
    id:"compiler",title:"Can the next branch be predicted?",
    lead:"Two input streams take the same branch equally often. Put them in different orders and follow a predictor that remembers only the previous outcome.",
    knobs:[choice("Outcome order",["Two groups","In pairs","Alternating"],2,0),range("Recovery penalty",0,15,6,6," units"),range("Select cost",1,5,2,2," units")],
    edge:"Group equal outcomes",
    draw([order,cost,select],f){
      const k=clamp(f,1,16)-1,group=[8,2,1][order],out=seq(16,i=>Math.floor(i/group)%2)
      const predict=out.map((v,i)=>i?out[i-1]:0),miss=out.map((v,i)=>Number(v!==predict[i])),m=sum(miss)
      let s=heading(24,"One-bit predictor",plural(m,"misprediction"),orange)
      s+=text(26,78,"Guess",dim,17)+tiles(114,56,523,43,16,i=>i>k?ghost:ice,i=>predict[i]?"T":"N",k,3)
      s+=text(26,139,"Actual",dim,17)+tiles(114,117,523,43,16,i=>i>k?ghost:miss[i]?orange:mint,i=>out[i]?"T":"N",k,3)
      s+=text(26,197,"Misses",white,17)+meter(116,188,516,17,sum(miss.slice(0,k+1))/16,orange)
      s+=text(26,235,"Next guess",dim,17)+tag(156,219,105,out[k]?"Taken":"Skip",ice)
      s+=end(634,235,"Seen  "+(k+1)+" / 16",dim,17)
      s+=legend(280,[["T taken · N skip",ice],["Correct",mint],["Wrong guess",orange]])
      return frame(16,s,"Branch "+(k+1)+". The last outcome predicts "+(predict[k]?"taken":"skip")+". "+(miss[k]?"Wrong. Pay the recovery cost.":"Correct. Continue without recovery."),
        ["Branch",fmt(16+m*cost)+" units"],["Fixed select",16*select+" units"],
        "Start with a skip prediction. Charge 1 unit per branch plus "+m+" × "+cost+" for recovery. A conditional select costs "+select+" per item. Both inputs to the select are already safe and available.")
    },
    idea:"A CPU can begin fetching work before it knows the direction of a branch. A wrong guess discards speculative work. This tiny predictor copies the outcome into one bit and uses it for the next guess. Grouped data and alternating data have the same frequency of true values.",
    limit:"Modern predictors can learn richer histories, including alternating patterns. Compilers may already emit conditional moves or vector instructions. Inspect the shipping binary and count branches and misses. Avoid evaluating a path eagerly if it could fault or cause side effects.",
    code:"if condition:\n    result = a\nelse:\n    result = b\n\n# If both values are ready\nresult = select(condition, a, b)",
    quiz:["Are equal true and false counts enough to predict misses?","No. The order and predictor history matter.","Yes. Both imply a 50% miss rate.","The same eight true and eight false outcomes produce different prediction errors under this rule."],
    refs:["intel","gcc"]
  })

  define({
    id:"simd",title:"What happens to the last three values?",
    lead:"A vector instruction can add several elements at once. Match the active lanes to the remaining input and account for every element at the end of the array.",
    knobs:[range("Elements",1,32,19,3),choice("Vector width",["4 lanes","8 lanes","16 lanes"],1,1),choice("Remainder",["Scalar loop","Masked operation"],0,0)],
    edge:"Give eight lanes only three values",
    draw([n,w,mask],f){
      const lanes=4*2**w,full=Math.floor(n/lanes),tail=n%lanes,steps=full+(mask?Number(tail>0):tail)
      const k=clamp(f,1,steps)-1,offset=k<full?k*lanes:full*lanes+(k-full),scalar=k>=full&&!mask
      const used=scalar?1:Math.min(n-offset,lanes)
      let s=heading(24,"Add 1 to each element",n+" values")
      s+=tiles(24,48,612,31,n,i=>i<offset?mint:i<offset+used?ice:ghost,i=>n<=20?i:"",offset,3)
      s+=heading(115,scalar?"Scalar cleanup":"Vector lanes",used+" active · "+(scalar?0:lanes-used)+" masked",ice)
      const count=scalar?1:lanes,width=scalar?85:612
      s+=tiles(24,138,width,39,count,i=>i<used?ice:ghost,i=>i<used?offset+i:"–")
      s+=rep(count,i=>i<used?arrow(24+(i+.5)*width/count,185,24+(i+.5)*width/count,207,mint,2):"")
      s+=tiles(24,215,width,39,count,i=>i<used?mint:ghost,i=>i<used?offset+i+1:"–")
      if(scalar)s+=text(140,196,"One element per scalar add",orange,19)
      s+=legend(283,[["Input",ice],["Result",mint],["Inactive",edge]])
      return frame(steps,s,(scalar?"The scalar loop handles index "+offset:used<lanes?"A masked operation enables only the remaining "+used+" lanes":"The vector covers indices "+offset+" through "+(offset+used-1))+". "+plural(n-offset-used,"element")+" left after this step.",
        ["Scalar adds",n],["Vector path · adds",steps],
        plural(full,"full vector")+" of "+lanes+" lanes plus "+plural(tail,"remaining element")+". Count only arithmetic operations. "+(mask?"One masked add handles a nonempty remainder.":"Each leftover element uses a scalar add."))
    },
    idea:"Single instruction, multiple data (SIMD) maps the same operation to several lanes. Adjacent values are easy to load together. A partial group needs a bounded scalar loop or target support for safe masked loads and stores. The first row tracks the whole input and the lower rows expand one operation.",
    limit:"Instruction count alone cannot predict speed. Include dispatch, loads, stores, alignment and mask setup. Compare optimized scalar source, compiler vectorization, intrinsics and assembly on the same processor. Test every tail length at a page boundary and verify ABI and fallback behavior.",
    code:"while n - i >= lanes:\n    store(i, vector_load(i) + 1)\n    i += lanes\nwhile i < n:\n    dst[i] = src[i] + 1\n    i += 1",
    quiz:["Can you load a full vector past the end, then ignore extra values?","Only if the complete load is valid, or the load itself safely masks those lanes","Yes. Discarding the output avoids any invalid read.","Masking the result happens too late to protect an invalid load. Always honor the input bounds."],
    refs:["llvm","intel"]
  })
}
