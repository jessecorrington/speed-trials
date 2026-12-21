namespace Guide {
  define({
    id:"cache",title:"Can these callers share one lookup?",
    lead:"Eight requests arrive one tick apart. Keep only lookups that are still running, then let another caller for the same key join the existing work.",
    knobs:[range("Lookup duration",1,8,5,1," ticks"),range("Distinct keys",1,4,2,3),choice("Key scope",["One tenant","Two alternating tenants"],0,1)],
    edge:"Complete before the next arrival",
    draw([delay,distinct,tenants],f){
      const k=clamp(f,1,8)-1,keys=seq(8,i=>(tenants?(i%2?"Y/":"X/"):"")+String.fromCharCode(65+i%distinct))
      const leaders:number[]=[]
      const owners=keys.map((key,i)=>{
        const leader=leaders.find(s=>keys[s]===key&&s+delay>i)
        if(leader!==undefined)return leader
        leaders.push(i)
        return i
      })
      const dx=483/(delay+7)
      let s=heading(20,"In-flight requests",plural(leaders.length,"lookup")+" started")
      s+=rep(8,i=>{
        const leader=owners[i],own=i===leader,fill=own?mint:ice,y=46+25*i
        return text(26,y+9,"R"+(i+1),i===k?white:dim,15)+center(91,y+9,keys[i],i===k?white:dim,15)+
          box(136+i*dx,y,dx*(leader+delay-i),18,i<=k?fill:ghost,4,i===k?white:"none",2)
      })
      s+=line(136+k*dx,39,136+k*dx,246,sand,2,"4 4")
      s+=legend(273,[["Starts work",mint],["Shares result",ice],["Current arrival",sand]])
      const own=owners[k]===k
      return frame(8,s,"At tick "+k+", request "+(k+1)+" for "+keys[k]+(own?" starts a lookup.":" joins request "+(owners[k]+1)+".")+" It finishes at tick "+(owners[k]+delay)+".",
        ["Independent lookups",8],["Coalesced lookups",leaders.length],
        "Each request joins only a matching key whose finish tick exceeds its own arrival tick. A completed result is immediately forgotten. "+plural(8-leaders.length,"duplicate call")+" avoided.")
    },
    idea:"Coalescing shares one result among callers waiting at the same time. A cache can also serve requests arriving later, but needs a freshness policy. The short blue bars end when their green leader finishes. A tenant prefix belongs in the key whenever it affects the answer.",
    limit:"Group only calls whose authorization, inputs, errors and freshness rules match. A shared slow lookup can delay every waiter. Decide how cancellation, timeouts and retries affect the leader and test expiry, tenant isolation and a wave of failures.",
    code:"key = (tenant, resource_id, version)\nreturn in_flight.share(key, function():\n    return load_under_policy(key)\n)",
    quiz:["Two tenants ask for the same resource ID. Is the ID alone a sufficient key?","Only if authorization and every result-affecting input are equivalent","Yes. An overlapping lookup makes the data identical.","Overlapping arrival times say nothing about who may see a particular result."],
    refs:["single","pipes"]
  })

  define({
    id:"shard",title:"How evenly do these updates spread?",
    lead:"Route sixteen updates to independent counters. Try grouping by key, then accumulate privately per worker and combine the partial results at the end.",
    knobs:[range("Partitions",2,4,4,4),range("Updates to one key",0,16,4,16," of 16"),range("Merge per worker",0,4,1,2," ticks")],
    edge:"Send every update to one key",
    draw([n,hot,merge],f){
      const k=clamp(f,1,16)-1
      const key=seq(16,i=>i<hot?0:(i-hot)%n),local=seq(16,i=>i%n)
      const bins=(ids:number[],cap:number)=>seq(n,j=>ids.slice(0,cap).filter(i=>i===j).length)
      const busiest=(ids:number[])=>Math.max(...bins(ids,16))
      const row=(y:number,title:string,ids:number[],c:string)=>{
        const now=bins(ids,k+1)
        return heading(y,title,"Next slot in "+(ids[k]+1),c)+rep(n,j=>{
          const x=26+j*612/n,w=612/n-9
          return box(x,y+26,w,60,ghost,6,j===ids[k]?white:"none",2)+
            center(x+w/2,y+45,"#"+(j+1)+"  ·  "+now[j],white,16)+box(x+8,y+63,(w-16)*now[j]/16,12,c,2)
        })
      }
      let s=row(22,"By key · serial per partition",key,orange)+row(148,"By worker · merge later",local,mint)
      s+=text(26,275,"Updates placed   "+(k+1)+" / 16",white,17)+end(634,275,"Final merge   +"+n*merge+" ticks",mint)
      return frame(16,s,"Update "+(k+1)+(k<hot?" uses the hot key":" hashes independently")+". It goes to partition "+(key[k]+1)+" or to worker "+(local[k]+1)+"’s private counter.",
        ["By key · finish",busiest(key)+" ticks"],["Private + merge",busiest(local)+n*merge+" ticks"],
        "The first "+hot+" updates hit partition 1. Distribute other keys round-robin. Each partition handles one update per tick in parallel. Private work takes "+busiest(local)+" ticks, then a serial merge costs "+n+" × "+merge+".")
    },
    idea:"Independent partitions let unrelated operations proceed in parallel. A popular key can collapse that parallelism. Private counters spread updates by producer, even for a single key, if callers only need the combined result after a barrier.",
    limit:"Assume all updates are ready and the merge cost per worker is fixed. Real maps can require work proportional to distinct keys. Include temporary memory, cache-line placement, turnover, exact snapshot requirements and aggregation order. Immediate reads can rule out delayed merging.",
    code:"workers in parallel:\n    for key in assigned_updates:\n        local[worker][key] += 1\nwait_for_all_workers()\nmerge_all(local, result)",
    quiz:["Why can adding key-based partitions fail for one popular key?","All updates for that key still route to the same partition","Every partition automatically replicates every update","Hashing distributes different keys. It cannot spread a single key without a different ownership rule."],
    refs:["model","false"]
  })
}
