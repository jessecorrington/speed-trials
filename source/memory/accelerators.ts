namespace Guide {
  illustrate({
    id:"weights",title:"Are four-bit weights really four bits each?",
    lead:"Encode 130 half-precision weights in fixed-size groups. Each group needs a scale and a zero point. Follow the final, partly empty group and count its calibration bytes.",
    knobs:[choice("Group width",["2","8","16","32","64","128"],3,0),choice("Stored precision",["3 bits","4 bits","8 bits"],1,2),choice("Scale + zero point",["2 B","4 B","8 B"],1,2)],
    edge:"Spend more on metadata",
    draw([q,p,r],f){
      const width=[2,8,16,32,64,128][q],bits=[3,4,8][p],meta=[2,4,8][r],groups=Math.ceil(130/width),k=stepAt(f,4)
      const per=Math.ceil(width*bits/8),payload=groups*per,header=groups*meta,b=payload+header
      let s=heading(22,"Last group",plural(130-(groups-1)*width,"real weight")+" of "+width,ice)
      s+=cells(24,45,612,66,Math.min(32,width),Math.ceil(width/32),i=>i>=130-(groups-1)*width?edge:k>0?mint:ice)
      s+=memRow(140,"16-bit values",[[260,orange]],Math.max(260,b))
      s+=memRow(211,"Packed groups",[[k?payload:0,mint],[k>=2?header:0,plum]],Math.max(260,b))
      s+=memLegend([["Full width",orange],["Codes",mint],["Calibration",plum],["Padding",edge]])
      return frame(4,s,["The original array has 130 weights at two bytes each. Divide them into equal groups.",
        "Pad the last group and round each group up to whole bytes. Each group uses "+bytes(per)+" for codes.",
        "Add "+bytes(meta)+" of calibration per group. Small groups can spend more bytes on calibration than on codes.",
        "The stored form uses "+fmt(8*b/130)+" bits per real weight on average. Check numerical quality and runtime workspace separately."][k],
        ...both("Half precision",260,"Packed plus metadata",b),
        groups+" groups × ("+bytes(per)+" codes + "+bytes(meta)+" metadata). A fixed "+width+"-weight group uses "+width+" × "+bits+" bits before rounding to bytes.")
    },
    idea:"A quantized group uses a scale and often a zero point to represent a range of real numbers. Smaller groups can adapt to local ranges while increasing metadata per weight.",
    limit:"The model stores both calibration fields in the stated total and pads every group uniformly. It does not measure inference memory or accuracy. Include outlier handling, kernel support, temporary widening, alignment and quality tests on representative data.",
    code:"for group in padded_groups(weights):\n    scale, zero = calibrate(group)\n    emit(scale, zero)\n    emit(packed_codes(group, scale, zero))",
    quiz:["Why can a four-bit array exceed half the size of an eight-bit raw array?","It can include calibration and padding","Four-bit integers always occupy a full word","The code width describes only one part of the stored representation."],refs:["quant","groupQuant"]
  })
  illustrate({
    id:"kv_cache",title:"How much context did you reserve?",
    lead:"Four sequences can each grow to 64 tokens. Compare reserving the full key and value cache with allocating token blocks on demand. Include an address table and partially filled blocks.",
    knobs:[choice("Active lengths",["3, 8, 17, 34","1, 2, 3, 4","32, 32, 32, 32","64, 64, 64, 64"],0,3),choice("Tokens per block",["4","8","16","32"],1,1),choice("KV heads",["1","4","8"],1,1)],
    edge:"Fill every context",
    draw([q,r,h],f){
      const lengths=[[3,8,17,34],[1,2,3,4],[32,32,32,32],[64,64,64,64]][q],w=[4,8,16,32][r],heads=[1,4,8][h]
      const cost=2*heads*64*2,k=stepAt(f,4),slots=lengths.map(n=>ceilTo(n,w)),table=4*(64/w)*8
      let s=heading(24,"One attention layer",bytes(cost)+" per token",ice)
      s+=rep(4,i=>{
        const y=52+48*i
        return text(26,y+17,lengths[i]+" / 64",i===k?white:dim,16)
          +band(118,y,512,34,[[lengths[i],i<=k?mint:ghost],[slots[i]-lengths[i],i<=k?sand:ghost]],64)
          +rep(64/w-1,j=>line(118+(j+1)*w*8,y,118+(j+1)*w*8,y+34,ink,3))
      })
      s+=memLegend([["Used",mint],["Tail space",sand],["Unallocated",ghost]])
      return frame(4,s,"Sequence "+(k+1)+" needs "+plural(slots[k]/w,"block")+". Its last block has "+plural(slots[k]-lengths[k],"unused slot")+". The address table reserves space for every possible block.",
        ...both("Full reservation",256*cost,"Blocks plus table",sum(slots)*cost+table),
        "Two tensors × "+heads+" KV heads × 64 elements × 2 B per token. Round each sequence up to "+w+" tokens. Store "+sum(slots)+" token slots and "+bytes(table)+" of eight-byte addresses.")
    },
    idea:"At each generation step a model can reuse previous keys and values. A contiguous maximum-length allocation can leave most slots empty. Blocks trade that slack for an address table and some unused space at the end of each sequence.",
    limit:"This is one layer with a fixed, full-capacity table. No prefix sharing, speculative tokens, beam duplication, allocator reserve or other tensors are included. Real systems may preallocate a block pool. Count actual committed device bytes separately.",
    code:"for sequence in batch:\n    while token_slots(sequence) < sequence.length:\n        sequence.table.append(acquire_block())\n    run_attention(sequence.table, sequence.length)",
    quiz:["What happens when all four sequences fill every block?","The table adds overhead with no tail savings","Paging removes the key tensors","Every token still needs a key and value. Addressing adds bytes to a fully populated cache."],refs:["kv","cuda"]
  })
  illustrate({
    id:"checkpoint",title:"What must survive until backward?",
    lead:"A training pass produces twelve equal activations. Keep only segment boundaries. Before computing gradients, rebuild the missing interior values and include their temporary peak.",
    knobs:[choice("Layers per segment",["1","2","3","4","6","12"],3,5),choice("Activation size",["1 MiB","4 MiB","16 MiB"],1,1),choice("Extra replay workspace",["0 MiB","4 MiB","16 MiB"],0,2)],
    edge:"Rebuild almost everything",
    draw([q,v,r],f){
      const span=[1,2,3,4,6,12][q],w=[1,4,16][v]*Mi,boundaries=12/span,extra=span===1?0:[0,4,16][r]*Mi
      const k=stepAt(f,4),peak=(boundaries+span-1)*w+extra
      let s=heading(24,"Save every output",bytes(12*w),orange)+tiles(24,49,612,43,12,()=>orange,i=>i+1)
      const count=k===2?boundaries+span-1:k===3?boundaries-1:boundaries
      s+=heading(132,"Segment width "+span,bytes(count*w+(k===2?extra:0)),mint)
      s+=tiles(24,158,612,43,12,i=>(i+1)%span===0?i===11&&k===3?ghost:mint:k===2&&i>=12-span?ice:ghost,i=>i+1)
      s+=text(26,232,"Extra replay space  "+bytes(extra),dim,16)+end(634,232,plural(12-boundaries,"interior output"),ice,16)
      s+=memLegend([["Saved",mint],["Recomputed",ice],["Absent",ghost]])
      return frame(4,s,["During the forward pass keep the last output of each segment. The diagram shows the saved set.",
        "Backward begins with "+plural(boundaries,"boundary","boundaries")+" saved. The original input is shared by both paths.",
        span===1?"Every output is available. No replay workspace is needed.":"Rebuild "+plural(span-1,"interior activation")+" for the last segment while its boundaries still exist. This is the peak.",
        "Finish the last segment and release its outputs. Earlier segments can replay with fewer boundaries remaining."][k],
        ...both("Save all · peak",12*w,"Checkpoint · peak",peak),
        "Save "+boundaries+" boundary outputs, rebuild "+(span-1)+" interior outputs at a time and add "+bytes(extra)+" of replay workspace. Count "+(12-boundaries)+" extra output computations across the pass.")
    },
    idea:"Gradient calculation can need values produced much earlier. Saving fewer activations reduces their lifetime, but replay makes some of them live together again. An intermediate segment size can minimize that overlap.",
    limit:"This sequential example counts output activations and extra replay workspace. Common weights, inputs, gradients and operator scratch are excluded. Real graphs have branches, saved intermediates, random state and side effects. Check gradient agreement and execution cost.",
    code:"save(segment_end_outputs)\nfor segment in reverse(segments):\n    rebuild_interior_from_saved_input(segment)\n    backward(segment)\n    drop_segment_outputs()",
    quiz:["Does keeping only the final output guarantee the lowest peak?","No, replay can rebuild every missing output at once","Yes, replay uses no memory","The schedule needs all interior outputs in the current segment. A long segment can bring the peak right back."],refs:["recompute","cuda"]
  })
  illustrate({
    id:"gpu_tiles",title:"How many rows must fit on the device?",
    lead:"A GPU filter reads a 16-row image and writes an equally large result. Process a few rows per tile, include neighboring rows for the filter, then add a second in-flight tile.",
    knobs:[range("Output rows per tile",1,16,4,8),range("Neighbor rows each side",0,4,1,3),choice("In-flight tiles",["One","Up to two"],0,1)],
    edge:"Double-buffer wide tiles",
    draw([h,halo,q],f){
      const n=Math.ceil(16/h),depth=Math.min(n,q+1),k=stepAt(f,n),start=k*h,stop=Math.min(16,start+h),w=Mi
      const slot=2*h+2*halo,total=slot*depth
      let s=heading(21,"Image · 1 MiB per row","Tile "+(k+1)+" / "+n,ice)
      s+=tiles(24,48,612,39,16,i=>i>=start&&i<stop?mint:i>=start-halo&&i<stop+halo?sand:ghost,i=>i+1)
      s+=heading(122,"Device slots",bytes(w*total),mint)
      s+=rep(depth,i=>text(26,168+i*50,"#"+(i+1),dim,17)+band(78,152+i*50,556,32,[[halo,sand],[h,ice],[halo,sand],[h,mint]],slot))
      s+=memLegend([["Input rows",ice],["Output",mint],["Neighbors",sand]])
      return frame(n,s,"Write rows "+(start+1)+"–"+stop+". "+(stop-start<h?"The last tile is partial. ":"")+"Each slot reserves both halos, including space for boundary padding. A second slot can overlap the next transfer.",
        ...both("Full device buffers",32*w,"Device slots",total*w),
        depth+" × ("+h+" input + "+2*halo+" neighbor + "+h+" output rows) at 1 MiB per row. Full buffers read boundaries in place. Host storage and transfer volume are separate.")
    },
    idea:"Tiling bounds device allocations by the largest set of in-flight tiles. Neighboring pixels required by the filter are called a halo. Adjacent tiles can transfer the same halo twice. Double buffering keeps another set of buffers live.",
    limit:"The example reserves fixed-size padded tile slots. Include row pitch, staging on the host, memory pools, kernel workspace, synchronization and partial tiles. Test border pixels and end-to-end latency before recommending the change.",
    code:"for tile in image_tiles:\n    slot = await free_device_slot()\n    upload_with_halo(tile, slot)\n    launch_filter(slot)\n    download_valid_rows_before_reuse(slot)",
    quiz:["Why can two half-image tiles exceed whole-image storage?","Each in-flight tile reserves its own neighbor rows","The filter always removes the halo before upload","The two slots already cover the full output and input. Extra halo storage pushes them over."],refs:["cuda","metal"]
  })
}
