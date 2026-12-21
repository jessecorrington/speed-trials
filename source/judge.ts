type Channel = "base" | "candidate" | "control"
type Reading = { ops: number, ns: number, check: string, bytes?: number }
type Row = Record<Channel, Reading> & { workload: string, block: number, half: number, seed: number, order: Channel[] }
type Workload = { id: string, label: string, role: "target" | "guard" }
type Spec = {
  format: "speed-trials/case-1", project: string, revision: string, goal: string, contract: string,
  workloads: Workload[], min_save_pct: number, max_slowdown_pct: number, limit_bytes: boolean,
  topics: string[], prior: string, credit: {problem: string, benchmark: string, test?: string}
}
type Trial = {
  format: "speed-trials/result-1", label: string, author: string, case: Spec, host: string, environment: string,
  seed: number, note: string, timestamp: string, binaries: {base: string,candidate: string}, sources: Record<string,string>,
  checked: string, rows: Row[]
}
const channels: Channel[] = ["base","candidate","control"]
const slug = /^[a-z][a-z0-9_-]{0,31}$/
const hashPattern = /^[0-9a-f]{64}$/
function requireThat(condition: unknown, why: string): asserts condition {
  if(!condition) throw new Error(why)
}
function objectOf(x: unknown, fields: string[]) {
  return !!x && typeof x === "object" && !Array.isArray(x) &&
    Object.keys(x).length === fields.length && fields.every(k => Object.prototype.hasOwnProperty.call(x,k))
}
function readable(x: unknown, max: number, blank = false) {
  return typeof x === "string" && x.length<=max && (blank || x.trim().length>0) && !/[\x00-\x1F\x7F]/.test(x)
}
function integerIn(x: number, lo=1, hi=Number.MAX_SAFE_INTEGER) { return Number.isSafeInteger(x) && x>=lo && x<=hi }
function validateSpec(s: Spec) {
  requireThat(objectOf(s,["format","project","revision","goal","contract","workloads","min_save_pct",
    "max_slowdown_pct","limit_bytes","topics","prior","credit"]) && s.format==="speed-trials/case-1","Unsupported case file.")
  requireThat(readable(s.project,96) && readable(s.revision,96) && readable(s.goal,500) &&
    readable(s.contract,500) && readable(s.prior,500,true),"Fill in project, revision, goal and behavior.")
  requireThat(Array.isArray(s.topics) && s.topics.length<=20 && s.topics.every(t=>typeof t==="string" && slug.test(t)),"Invalid topics.")
  requireThat((objectOf(s.credit,["problem","benchmark"]) || objectOf(s.credit,["problem","benchmark","test"])) &&
    Object.values(s.credit).every(v=>readable(v,100,true)),"Check contributor names.")
  requireThat(integerIn(s.min_save_pct,1,95) && integerIn(s.max_slowdown_pct,0,50) && typeof s.limit_bytes==="boolean","Check the performance budgets.")
  requireThat(Array.isArray(s.workloads) && integerIn(s.workloads.length,2,8),"Provide one target and at least one guard.")
  const seen = new Set(["verify"])
  for(const [i,w] of s.workloads.entries()){
    requireThat(objectOf(w,["id","label","role"]) && typeof w.id==="string" && slug.test(w.id) && !seen.has(w.id) &&
      readable(w.label,160) && w.role===(i===0?"target":"guard"),"Each workload needs a unique short lowercase ID and description.")
    seen.add(w.id)
  }
  return s
}
function validateTrial(t: Trial) {
  requireThat(objectOf(t,["format","case","label","author","note","host","environment","timestamp","binaries","sources","seed","checked","rows"]) &&
    t.format==="speed-trials/result-1","Choose a JSON result produced by trial.py or play.py.")
  const s=validateSpec(t.case)
  requireThat(readable(t.host,150) && readable(t.label,80) && readable(t.author,100,true) && readable(t.note,500,true) &&
    readable(t.environment,160,true) && integerIn(t.seed,1,4294967295) && readable(t.checked,128) &&
    readable(t.timestamp,50) && Number.isFinite(Date.parse(t.timestamp)),"Unsupported run details.")
  requireThat(objectOf(t.binaries,["base","candidate"]) && t.sources && typeof t.sources==="object" &&
    !Array.isArray(t.sources) && Object.keys(t.sources).length<=32 &&
    Object.keys(t.sources).every(k=>readable(k,120)) &&
    [...Object.values(t.binaries),...Object.values(t.sources)].every(v=>typeof v==="string" && hashPattern.test(v)),"Missing file identifiers.")
  requireThat(Array.isArray(t.rows) && t.rows.length===16*s.workloads.length,"Expected 8 complete pairs for each workload.")
  const groups=new Map<string,Row>()
  for(const r of t.rows){
    requireThat(objectOf(r,["workload","block","half","seed","order",...channels]) &&
      s.workloads.some(w=>w.id===r.workload) && integerIn(r.block,0,7) && integerIn(r.half,0,1) &&
      integerIn(r.seed,1,4294967295) && Array.isArray(r.order) && r.order.length===3 &&
      channels.every(role=>r.order.includes(role)),"Bad schedule.")
    const key=[r.workload,r.block,r.half].join("/")
    requireThat(!groups.has(key),"Duplicate observation.")
    groups.set(key,r)
    for(const role of channels){
      const v = r[role]
      requireThat(objectOf(v,s.limit_bytes?["check","ns","ops","bytes"]:["check","ns","ops"]) &&
        integerIn(v.ns) && integerIn(v.ops) && readable(v.check,128) && (!s.limit_bytes || integerIn(v.bytes!,0)) &&
        v.ops === r.base.ops && v.check === r.base.check,"Invalid measurement or mismatched work and output.")
    }
  }
  for(const w of s.workloads){
    for(let b=0;b<8;b++){
      const left=groups.get([w.id,b,0].join("/"))!, right=groups.get([w.id,b,1].join("/"))!
      requireThat(left.order.every((key,i)=>right.order[2-i]===key),"Missing reverse-order pair.")
    }
  }
  return t
}
function median(xs:number[]){
  const sorted=[...xs].sort((a,b)=>a-b), mid=sorted.length>>1
  return sorted.length%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2
}
function evaluate(t:Trial){
  validateTrial(t)
  const s=t.case
  const metrics=s.workloads.map(w=>{
    const rows=t.rows.filter(r=>r.workload===w.id)
    const paired=(key:Channel)=>Array.from({length:8},(_,i)=>{
      const [a,b]=rows.filter(r=>r.block===i)
      return 100*(1-(a[key].ns/a.base.ns+b[key].ns/b.base.ns)/2)
    })
    const diff=paired("candidate")
    const cost=(c:Channel,k:"ns"|"bytes")=>median(rows.map(r=>r[c][k]!/r[c].ops))
    return {
      work:w, saved:median(diff), noise:median(paired("control").map(Math.abs)), wins:diff.filter(d=>d>0).length,
      before:cost("base","ns"), after:cost("candidate","ns"), over:s.limit_bytes && rows.some(r=>r.candidate.bytes!>r.base.bytes!),
      oldBytes:s.limit_bytes?cost("base","bytes"):0, newBytes:s.limit_bytes?cost("candidate","bytes"):0,
      short:rows.some(r=>channels.some(k=>r[k].ns<1e6))
    }
  })
  const lead=metrics[0]
  const budget=metrics.filter(g=>g.over || (g.work.role==="guard" && g.saved < -s.max_slowdown_pct))
  const noisy=metrics.filter(g=>g.noise>5 || g.short)
  let outcome = "Meets brief", reason = "Meets the local time and resource thresholds in this run."
  if(budget.length){
    outcome="Over budget"
    reason=budget.map(g=>g.work.id+" exceeds the "+[g.over?"byte":"",g.work.role==="guard" && g.saved < -s.max_slowdown_pct?"time":""].filter(Boolean).join(" and ")+" budget.").join(" ")
  } else if(noisy.length || lead.saved<=2*lead.noise || lead.wins<7){
    outcome="Inconclusive"
    reason=noisy.length ? noisy.map(g=>g.work.id+" has "+(g.short?"a timing under 1 ms.":"over 5% baseline variation.")).join(" "):
      lead.wins<7?"The candidate led in fewer than seven of the eight pairs.":"The target saving is too small relative to baseline variation."
  } else if(lead.saved<s.min_save_pct) {
    outcome="Below target"
    reason="The saving falls short of the "+s.min_save_pct+"% target."
  }
  return {metrics,outcome,reason}
}
