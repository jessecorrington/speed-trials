namespace Guide {
  define({
    id:"native",title:"Is the faster loop worth the crossing?",
    lead:"A lower-level routine does the same transform with less work per record. Move the boundary between the runtime and the native routine and see where the savings go.",
    knobs:[range("Records per call",1,16,8,1),range("Boundary cost",0,24,12,12," units"),choice("Data handoff",["Borrow buffer","Convert each record"],0,1)],
    edge:"Convert and call once per record",
    draw([batch,cost,convert],f){
      const calls=Math.ceil(16/batch),k=clamp(f,1,calls)-1,n=Math.min(batch,16-k*batch),extra=convert?3:0
      const local=16*5,total=16*(2+extra)+calls*cost,maximum=Math.max(local,total)
      let s=heading(24,"Runtime · 16 records","Call "+(k+1)+" of "+calls)
      s+=tiles(24,47,612,34,16,i=>i<k*batch?edge:i<(k+1)*batch?ice:ghost,i=>i+1)
      s+=node(26,104,158,76,"Prepare",convert?"Convert":"Borrow",ice,true)
      s+=journey(199,142,421,142,.55,orange)+center(311,118,"Call and return",orange,17)
      s+=center(311,166,plural(cost,"unit"),orange,17)
      s+=node(436,104,196,76,"Native loop",plural(n,"record"),mint,true)
      s+=text(26,216,"Runtime",white,17)+meter(131,207,502,16,local/maximum,ice)
      const w=502/maximum
      s+=text(26,250,"Native",white,17)+meter(131,241,502,16,total/maximum,orange)
      s+=box(131,241,16*(2+extra)*w,16,ice,3)+box(131,241,32*w,16,mint,3)
      s+=legend(282,[["Runtime or conversion",ice],["Native loop",mint],["Boundary crossings",orange]])
      return frame(calls,s,"Call "+(k+1)+" passes "+plural(n,"record")+". "+(convert?"Format conversion costs "+plural(n*extra,"unit")+" in this group.":"The callee can read borrowed storage only while the owner keeps it valid."),
        ["In the runtime",local+" units"],["Native route",total+" units"],
        "Each of 16 records costs 5 units locally or 2 in native code. Add "+calls+" × "+cost+" for transitions and 16 × "+extra+" for conversion. These are assumed costs.")
    },
    idea:"A call into another runtime can require argument validation, copying, GC coordination or an ownership change. Combining records amortizes fixed work. Format conversion scales with the data, so increasing the group size cannot erase it.",
    limit:"Borrowing is safe only under the actual runtime’s pointer and lifetime rules. Include memory pinning, cancellation, error translation, batch latency, deployment targets and the cost of maintaining another implementation. Compare an optimized built-in first.",
    code:"for group in chunks(records, batch):\n    buffer = prepare(group)\n    try:\n        native_transform(buffer)\n    finally:\n        release(buffer)",
    quiz:["What does a larger batch leave unchanged here?","Per-record conversion work","The number of calls across the boundary","Each record is still converted once. The number of transitions can fall."],
    refs:["cgo","gc"]
  })

  define({
    id:"dispatch",title:"Which implementation should run?",
    lead:"Build one portable entry point for a scalar routine and a wider instruction set. Walk the feature check, the input-size decision and the selected kernel.",
    knobs:[choice("CPU and OS support",["Portable only","Wide instructions safe"],1,0),range("Input length",1,32,24,32),range("Wide path minimum",1,32,9,1)],
    edge:"Remove CPU support",
    draw([feature,n,threshold],f){
      const k=clamp(f,1,3),run=feature&&n>=threshold,wide=4+Math.ceil(n/4),chosen=run?wide:n
      let s=heading(25,"Dispatch tree",run?"Wide selected":"Scalar selected",run?mint:ice)
      s+=node(26,67,161,78,"Capability",feature?"Safe":"Unavailable",ice,k===1)
      s+=arrow(200,98,249,98,feature?mint:edge)
      s+=node(262,60,154,78,"Length",n+" ≥ "+threshold+" ?",sand,k===2&&!!feature)
      s+=arrow(430,98,464,98,run?mint:edge)
      s+=node(478,60,155,78,"Vector",feature?wide+" units":"Disabled",mint,k===3&&!!run)
      s+=line(106,155,106,213,feature?edge:ice,3)+line(339,148,339,213,feature&&!run?ice:edge,3)
      s+=arrow(106,213,464,213,!run?ice:edge,3)
      s+=node(478,174,155,78,"Scalar",plural(n,"unit"),ice,k===3&&!run)
      s+=center(216,190,"Fallback",ice,17)
      s+=text(26,276,"Dispatch cost   +1",dim,17)+end(634,276,feature?"Both implementations valid":"Portable implementation only",dim,17)
      return frame(3,s,["Check CPU features and operating system support before any wide instruction.",feature?"Compare "+plural(n,"element")+" with the configured minimum of "+threshold+".":"Skip the size heuristic. The vector implementation is unavailable.","Call the "+(run?"wide":"portable")+" implementation. Both must produce the same result."][k-1],
        ["Scalar direct",plural(n,"unit")],["With dispatch",plural(1+chosen,"unit")],
        "Scalar work costs 1 unit per element. The wide path costs 4 setup units plus 1 per group of up to four. The dispatch decision adds 1 unit, including when the fallback wins.")
    },
    idea:"Instruction-set availability is a correctness condition. The length threshold is a performance choice. A branch or resolved function pointer can keep unsupported instructions out of the portable path. A legal vector path can still cost more on tiny inputs.",
    limit:"Assume capability detection is cached and the vector tail is safe. Avoid building the entire executable for the fastest CPU. Inspect generated code before the check, test each target separately and exercise thread-safe initialization, emulation and mixed input lengths.",
    code:"if supports_wide_and_os_state():\n    if length >= minimum:\n        return wide(input)\nreturn portable(input)",
    quiz:["Can a large input make an unsupported instruction safe?","No. Capability gates run before any size heuristic.","Yes. The vector loop will fill every lane.","A full vector has no bearing on which instructions the machine can execute."],
    refs:["isa","intel"]
  })

  define({
    id:"specialize",title:"How long will this schema last?",
    lead:"A generic encoder examines field types for every record. A specialized encoder reads the schema once and builds a plan. Change the schema while the plan is in use.",
    knobs:[range("Records per schema",1,12,12,1),range("Fields",1,8,5,5),range("Plan cost per field",1,8,3,3," checks")],
    edge:"Change schema on every record",
    draw([reuse,fields,build],f){
      const k=clamp(f,1,12)-1,g=Math.floor(k/reuse),plans=Math.ceil(12/reuse)
      const generic=12*fields,prepared=plans*build*fields
      const type=["int","str","bool","int","id","float","bytes","int"]
      let s=heading(24,"Incoming schema","Record "+(k+1))
      s+=tiles(24,46,612,36,12,i=>palette[Math.floor(i/reuse)%8],i=>"S"+(Math.floor(i/reuse)+1),k)
      s+=heading(116,"Read the field types","Schema "+(g+1),palette[g%8])
      s+=tiles(24,141,612,36,fields,i=>palette[g%8],i=>type[(g+i)%8])
      s+=rep(fields,i=>arrow(24+(i+.5)*612/fields,185,24+(i+.5)*612/fields,203,k%reuse?edge:sand,2))
      s+=tiles(24,211,612,38,fields,i=>mint,i=>"put "+(i+1))
      s+=text(26,276,k%reuse?"Reuse the current plan":"Build a fresh plan",k%reuse?mint:sand,18)+end(634,276,plural(plans,"plan")+" total")
      return frame(12,s,"Record "+(k+1)+" uses schema "+(g+1)+". "+(k%reuse?"The field operations are already known.":"Resolve each field once to construct this schema’s encoder."),
        ["Generic · checks",generic],["With plans · checks",prepared],
        "The generic encoder does "+plural(fields,"type check")+" on each of 12 records. Build "+plural(plans,"plan")+" for "+plural(fields,"field")+" at "+plural(build,"check")+" per field. Omit the identical output work.")
    },
    idea:"The per-field operation depends on schema information that can be shared across records. A plan, a generated function or a compiler specialization can move that decision out of the loop. The arrows show the translation from types into a sequence of operations.",
    limit:"Assume schema changes are signaled by the caller. A real cache needs identities, invalidation and bounds. Include code size, generation time and the generic path for unknown fields. Compare exact output, ordering and error handling across schema versions.",
    code:"if schema.version != plan.version:\n    plan = compile_fields(schema)\nfor operation in plan:\n    operation.encode(record, output)",
    quiz:["A workload has thousands of one-use schemas. What cost returns?","Repeated plan construction","A mandatory network round trip per field","The plan has little reuse. Its construction belongs in the comparison."],
    refs:["generate","proto"]
  })

  define({
    id:"pgo",title:"Did the profile teach the right lesson?",
    lead:"Let a training profile choose which path follows a condition without a jump. Freeze that choice, then send an independent workload through the same code.",
    knobs:[range("Training requests for A",0,10,8,10," of 10"),range("Test requests for A",0,10,9,1," of 10"),choice("Original fall-through",["Path B","Path A"],0,0)],
    edge:"Reverse the mix after training",
    draw([train,test,base],f){
      const k=clamp(f,1,10)-1,layout=train===5?base:Number(train>5),a=k<test,jump=a!==!!layout
      let s=heading(24,"Training profile","A × "+train+"    B × "+(10-train))
      s+=tiles(24,43,612,33,10,i=>i<train?mint:ice,i=>i<train?"A":"B")
      s+=node(26,103,153,72,"Branch","Route",white)
      s+=arrow(191,139,254,139,jump?edge:sand)
      s+=node(268,103,164,72,"Fall through",layout?"A":"B",layout?mint:ice,!jump)
      s+=path("M100 182 V199 H548 V184",jump?sand:edge,2)
      s+=arrow(548,192,548,180,jump?sand:edge,2)
      s+=node(461,103,172,72,"Taken jump",layout?"B":"A",layout?ice:mint,jump)
      s+=text(26,226,"Held-out traffic",white,19)+end(634,226,jump?"Jump":"Fall through",sand)
      s+=tiles(24,247,612,33,10,i=>i<test?mint:ice,i=>i<test?"A":"B",k)
      return frame(10,s,"Test request "+(k+1)+" takes path "+(a?"A":"B")+". The trained layout "+(jump?"requires a jump.":"keeps this case on the fall-through path."),
        ["Original · taken jumps",base?10-test:test],["Trained · taken jumps",layout?10-test:test],
        "Put the more frequent training path first. A tie keeps the original order. Count only taken branches in ten independent test requests. Path "+(layout?"B":"A")+" now requires a jump.")
    },
    idea:"Profile-guided optimization (PGO) feeds observations from one build into decisions for the next. Block placement is one such choice. A compiler can also change inlining, indirect calls and code layout. Training and evaluation need separate inputs to test generalization.",
    limit:"A taken branch can be correctly predicted. This model says nothing about its cycle cost. Hold source and flags constant, inspect the optimized binary and measure a separate workload, a shifted distribution and startup. Track code size and the cost of collecting profiles.",
    code:"profile = train(binary, training_set)\noptimized = rebuild(source, profile)\n\ncompare(binary, optimized, test_set)\ncompare(binary, optimized, shifted_set)",
    quiz:["Can fewer taken jumps establish fewer branch mispredictions?","No. They count different events.","Yes. Every taken branch is a prediction error.","Prediction depends on prior history and the processor. A jump can be predicted accurately."],
    refs:["pgo","go21"]
  })
}
