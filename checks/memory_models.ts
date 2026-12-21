// Test the built edition's models and its portable input format without a network or target.
const assert=require("node:assert/strict")
const fs=require("node:fs")
const path=require("node:path")
const vm=require("node:vm")
const root=path.resolve(__dirname,"..")
const docs=path.resolve(process.argv[2]==="--preview"?process.argv[3]:path.join(root,"docs"))
const read=(p:string)=>fs.readFileSync(path.join(docs,p),"utf8")
const index=JSON.parse(read("downloads/memory_index.json"))
const code=read("memory/track.js")
const {Guide:g,Footprint:fp,Memory:m}=vm.runInNewContext(code.slice(0,code.lastIndexOf("Memory.mount(document"))+"\nGuide.addReadings();({Guide,Footprint,Memory})")
assert.deepEqual(Object.keys(g.lessons).sort(),index.lessons.map((x:any)=>x.id).sort())
const bytes=(s:string)=>{
  const [n,unit]=s.split(" ")
  const v=Number(n.replaceAll(",",""))*1024**["B","KiB","MiB","GiB"].indexOf(unit)
  assert(Number.isSafeInteger(v)&&v>=0,"inexact byte total "+s)
  return v
}
const pair=(r:any)=>[bytes(r.first[1]),bytes(r.second[1])]
let frames=0
for(const t of index.lessons){
  const l=g.lessons[t.id],page=read(t.url)
  const [speed]=g.tradeoffs[t.id]
  assert(page.includes('href="../learn/'+speed+'.html"')&&read("learn/"+speed+".html").includes('href="../'+t.url+'"'),"missing return path "+t.id)
  assert(page.includes(g.esc(t.metric))&&page.includes(g.esc(t.guard))&&page.includes(g.esc(t.test)),t.id)
  assert(l.refs.length>=2&&l.refs.every((k:string)=>page.includes(g.esc(g.references[k][1]))))
  const examples=["value","edge","min","max"].map(k=>g.values(l,k))
  for(const [i,k] of l.knobs.entries()){
    for(let v=k.min;v<=k.max;v+=k.step)examples.push(examples[0].map((a:number,j:number)=>j===i?v:a))
  }
  const seen=new Set<string>()
  for(const args of examples){
    const key=args.join(",")
    if(seen.has(key))continue
    seen.add(key)
    assert.equal(g.setupInputs(l,key)?.join(","),key)
    assert.equal(g.setupInputs(l,key+",1"),undefined)
    const initial=l.draw(args,1),totals=pair(initial)
    assert(Number.isSafeInteger(initial.total)&&initial.total>0&&initial.total<100)
    for(let step=1;step<=initial.total;step++){
      const r=l.draw(args,step)
      assert(r.caption&&r.math&&r.art&&r.total===initial.total)
      assert(!/NaN|undefined|Infinity|<foreignObject|<script| (width|r|height)="-/.test(JSON.stringify(r)),l.id+" "+key)
      assert.deepEqual(pair(r),totals)
      frames++
    }
  }
  assert.notEqual(g.picture(l.draw(examples[0],1)),g.picture(l.draw(examples[1],1)),t.id+" indistinguishable presets")
}
const covered=new Set<string>()
function check(id:string,args:number[],a:number,b:number){
  const l=g.lessons[id]
  assert(g.setupInputs(l,args.join(",")),id+" bad example")
  const r=l.draw(args,1)
  assert.deepEqual(pair(r),[a,b],id+" "+args)
  covered.add(id)
}
const K=1024,M=1024*K
// Hand-counted examples around boundaries, including ties and counterexamples.
check("views",[1,8,0],M,8)
check("views",[8,32,1],8*M,8*M+32)
check("slots",[5,2,3],9*M,0)
check("slots",[5,6,3],0,0)
check("arenas",[1,1,2],8*K,8*K)
check("listeners",[5,2,1],6*K,0)
check("padding",[1,1,3],24*K,16*K)
check("offsets",[1,1,0],8,10)
check("offsets",[3,2,0],24,24)
check("nullable",[0,0,0],14,2)
check("nullable",[12,0,2],14,22)
check("bits",[5,2,0],5,2)
check("bits",[5,2,1],5,3)
check("dictionary",[2,3,2],1024,1024)
check("dictionary",[2,4,2],1024,1538)
check("prefix",[0,0,0],144,168)
check("varints",[3,2,0],12,6)
check("varints",[3,3,0],12,8)
check("rle",[11,9,0],11,8)
check("reserve",[9,9,0],192,72)
check("reserve",[2,7,1],192,448)
check("trim",[8,2,1],8*M,10*M)
check("buckets",[5,3,0],144,72)
check("csr",[0,1,1],384,28)
check("csr",[48,0,2],192,632)
check("stream",[0,1,1],32*M,32*M)
check("scratch",[6,4,2],10*K,10*K)
check("scratch",[6,4,3],10*K,6*K)
check("pressure",[7,2,1],7*M,7*M)
check("pressure",[7,2,0],7*M,2*M)
check("workers",[8,3,1],20*M,15*M)
check("classes",[33,1,1],48*K,32*K)
check("classes",[47,8,1],48*K,48*K)
check("slabs",[8,1,0],32*K,4*K)
check("stacks",[3,1,0],3456,1408)
check("purge",[4,12,0],64*K,48*K)
check("cow",[2,3,0],96*K,56*K)
check("mapped",[2,1,0],64*K,8*K)
check("mapped",[2,1,1],128*K,64*K)
check("hot_pages",[8,0,2],8*K,4*K)
check("hot_pages",[16,16,2],16*K,16*K)
check("page_size",[5,0,1],12*K,6*M)
check("eviction",[5,1,16],20*K,K)
check("pool_cap",[4,3,0],16*M,64*K)
check("lazy",[8,1,2],1536,1408)
check("headroom",[0,0,0],8*M,5*M)
check("weights",[0,0,1],260,325)
check("kv_cache",[3,0,0],64*K,64*K+512)
check("checkpoint",[3,1,0],48*M,24*M)
check("gpu_tiles",[8,1,1],32*M,36*M)
assert.deepEqual([...covered].sort(),Object.keys(g.lessons).sort())
for(const puzzle of m.puzzles){
  const l=g.lessons[puzzle.id]
  assert(g.setupInputs(l,puzzle.args.join(",")))
  assert(puzzle.options[puzzle.right]&&puzzle.step<=l.draw(puzzle.args,1).total)
}
const base=JSON.parse(read("downloads/memory_pgx.json"))
const template=JSON.parse(fs.readFileSync(path.join(root,"memory/study.json"),"utf8"))
assert.doesNotThrow(()=>fp.readTemplate(template))
assert.throws(()=>fp.validate(template))
for(const invalid of [{kind:"archived"},{kind:"illustration"},{samples:[["primary",1,0,1]]},{endpoint:"__proto__"},
  {host:"one\ntwo"},{load:"controlled load"},{costDesign:"paired"},{extra:"unrecognized"}]){
  assert.throws(()=>fp.readTemplate({...template,...invalid}))
}
const data=(opts:object)=>fp.validate({...base,...opts})
for(const opts of [{kind:"verified"},{samples:[]},{endpoint:"resident"},{samples:[["primary",0,3,2]]},
  {samples:[...base.samples,base.samples[0]]},{samples:[...base.samples,["competing_cost",2,2,3]]},
  {samples:[...base.samples,["primary",7,1,Infinity]]},{cost:""},{costDesign:""},{endpoint:"__proto__"},
  {endpoint:"delta",cost:"delta"},{design:"count"},{load:"quiet"},{title:"\n"},{extra:"unrecognized"}])assert.throws(()=>data(opts))
assert.throws(()=>fp.parseCsv("role,sample,base,change\nprimary,1,,3"))
assert.deepEqual(JSON.parse(JSON.stringify(fp.parseCsv(fp.toCsv(base)))),base.samples)
const subject=data({kind:"local",title:'<svg onload="..."> @foo *bold*',samples:[["primary",1,0,1],["primary",2,10,150],["primary",3,100,101],["competing_cost",1,1,2]]})
const [primary,secondary]=fp.statistics(subject)
assert.equal(primary.paired.median,1) // Difference of the separate medians is 91.
assert.equal(secondary.paired,null)
assert.equal(fp.statistics({...subject,design:"separate"})[0].paired,null)
assert.doesNotThrow(()=>data({kind:"local",cost:"latency",samples:[["primary",1,4,3],["competing_cost",1,1073741.932,100.123]]}))
assert.throws(()=>data({kind:"local",cost:"latency",samples:[["primary",1,4,3],["competing_cost",1,.00000000001,100.123]]}))
assert(!fp.graphic(subject).includes("<svg onload")&&!fp.markdown(subject).includes("@foo"))
console.log(covered.size+" memory models · "+frames+" step checks, worked cases and report validation passed.")
