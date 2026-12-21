// The CLI and the site use the same parser, summaries, comparisons and artwork.
namespace Footprint {
  export const format="speed-trials/memory-study-1"
  export const endpoints={
    backing:"Reachable backing payload",stride:"Array stride",capacity:"Reserved capacity",overlap:"Peak live payload",
    requested:"Peak requested live heap",volume:"Cumulative allocation requests in bytes",active:"Allocator active bytes",
    live:"Live heap at checkpoint",delta:"Heap change from warm baseline",frame:"Compiler frame size",
    object:"Size per object",resident:"Process RSS",rssPeak:"Peak process RSS",pss:"Proportional set size",
    anonymous:"Resident anonymous pages",group:"Memory cgroup charge",groupPeak:"Memory cgroup peak",
    device:"Device allocations in use",devicePool:"Device pool reserved",storage:"Encoded representation"
  }
  export const costs={...endpoints,requests:"Allocation request count",faults:"Page fault count",misses:"Cache miss count",latency:"Time per operation"}
  export const loads=["unverified","busy","interrupted","idle observed","controlled load"]
  export const fields={
    title:"Study",scope:"What is counted",phase:"Observation point",host:"Machine and OS",builds:"Versions and build flags",
    instrument:"Instrument and sampling",workload:"Dataset and concurrency",order:"Schedule and load observations",
    correctness:"Correctness checks",control:"Control workload",competing:"Competing cost or reason missing",limits:"Limitations"
  }
  export const roles=["primary","competing_cost"] as const
  export type Role=typeof roles[number]
  export type Row=[Role,number,number,number]
  export type Study=Record<keyof typeof fields,string>&{
    format:typeof format,kind:"illustration"|"archived"|"local",endpoint:keyof typeof endpoints,cost:keyof typeof costs|"",
    load:string,design:"paired"|"separate"|"count",costDesign:"paired"|"separate"|"count"|"",samples:Row[]
  }
  export const own=(o:object,key:string)=>Object.prototype.hasOwnProperty.call(o,key)
  export const amount=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:4})
  const unit=(key:string)=>key==="latency"?"ns/op":["requests","faults","misses"].includes(key)?"count":"B"
  export const name=(key:keyof typeof costs)=>costs[key]+" ("+unit(key)+")"
  export const origin=(s:Study)=>s.kind==="illustration"?"Illustration · no performance measurement":s.kind==="archived"?
    "Archive · "+s.load+" conditions":"Local record · "+s.load+" conditions"
  const requireThat=(ok:unknown,why:string)=>{if(!ok)throw Error(why)}
  export const header="role,sample,base,change"
  export function parseCsv(csv:string):Row[]{
    const lines=csv.replace(/^\uFEFF/,"").trim().split(/\r?\n/)
    requireThat(lines.shift()===header,"Use the four-column samples header "+header+".")
    return lines.map((line,i)=>{
      const cols=line.split(",")
      requireThat(cols.length===4&&cols.slice(1).every(c=>/^-?(0|[1-9]\d*)(\.\d+)?$/.test(c)),"Use plain numeric values in all three numeric columns on line "+(i+2)+".")
      return [cols[0] as Role,Number(cols[1]),Number(cols[2]),Number(cols[3])]
    })
  }
  export const toCsv=(s:Study)=>[header,...s.samples.map(row=>row.join(","))].join("\n")+"\n"
  function checkFields(raw:unknown,template:boolean){
    requireThat(raw&&typeof raw==="object"&&!Array.isArray(raw),"Expected one memory study.")
    const s=raw as Study
    const keys=[...Object.keys(fields),"format","kind","endpoint","cost","load","design","costDesign","samples"]
    requireThat(s.format===format&&Object.keys(s).length===keys.length&&keys.every(k=>own(s,k)),"Use a complete "+format+" record with only the documented fields.")
    for(const k of Object.keys(fields) as (keyof typeof fields)[]){
      requireThat(typeof s[k]==="string"&&(template||s[k].trim())&&s[k].length<=(k==="title"?110:640)&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(s[k]),
        "Fill in “"+fields[k]+"” on one line, up to "+(k==="title"?110:640)+" characters.")
    }
    requireThat(["illustration","archived","local"].includes(s.kind)&&loads.includes(s.load)&&["paired","separate","count"].includes(s.design),"Unknown evidence type, load status or comparison design.")
    requireThat(typeof s.endpoint==="string"&&own(endpoints,s.endpoint),"Choose a byte endpoint.")
    requireThat(typeof s.cost==="string"&&(!s.cost||own(costs,s.cost)&&s.cost!==s.endpoint),"Choose a different competing cost, or explain the missing measurement.")
    requireThat(s.cost?["paired","separate","count"].includes(s.costDesign):s.costDesign==="","Match the cost design to the cost selection.")
    return s
  }
  // A template can populate the form but must never enter a report or saved history.
  export function readTemplate(raw:unknown):Study{
    const s=checkFields(raw,true)
    requireThat(s.kind==="local"&&s.load==="unverified"&&Array.isArray(s.samples)&&!s.samples.length,
      "Use a blank local template with unverified conditions, or supply a complete study.")
    return s
  }
  export function validate(raw:unknown):Study{
    const s=checkFields(raw,false)
    requireThat(Array.isArray(s.samples)&&s.samples.length>0&&s.samples.length<=4096,"Use 1 to 4,096 complete sample rows per study.")
    const seen={primary:new Set<number>(),competing_cost:new Set<number>()}
    for(const row of s.samples){
      requireThat(Array.isArray(row)&&row.length===4&&roles.includes(row[0]),"Use primary or competing_cost and three numbers on each row.")
      const [role,id,x,y]=row,metric=role==="primary"?s.endpoint:s.cost
      requireThat(metric,"Choose a cost metric for the competing_cost rows.")
      requireThat(Number.isSafeInteger(id)&&id>0&&!seen[role].has(id),"Use each positive sample number once per role.")
      seen[role].add(id)
      for(const v of [x,y]){
        requireThat(Number.isFinite(v)&&Math.abs(v)<=1e15&&(metric==="latency"?Number(v.toFixed(3))===v:Number.isInteger(v)),
          "Use whole bytes or counts within 10¹⁵. Times may have up to three decimal places.")
        requireThat(v>=0||metric==="delta","Only change from a warm baseline can be negative.")
      }
    }
    requireThat(seen.primary.size&&!!s.cost===!!seen.competing_cost.size,"Supply primary rows and match the competing cost selection to any cost rows.")
    requireThat((s.design!=="count"||seen.primary.size===1)&&(s.costDesign!=="count"||seen.competing_cost.size===1),"A single observation has one row per metric.")
    return s
  }
  // JSON key order may change in transit. Every field and every row still has to match.
  export function readStudy(raw:unknown,archives:Study[]):Study{
    const s=validate(raw)
    if(s.kind!=="archived")return s
    const keys=Object.keys(s) as (keyof Study)[]
    const original=archives.find(a=>a.kind==="archived"&&keys.every(k=>JSON.stringify(a[k])===JSON.stringify(s[k])))
    if(!original)throw Error("This file differs from the bundled archive. Import your own data as a local study.")
    return original
  }
  export function median(values:number[]){
    const a=values.slice().sort((x,y)=>x-y),m=Math.floor(a.length/2)
    return a.length%2?a[m]:(a[m-1]+a[m])/2
  }
  const spread=(a:number[])=>({median:median(a),min:Math.min(...a),max:Math.max(...a)})
  export function statistics(s:Study){
    return roles.filter(role=>role==="primary"||s.cost).map(role=>{
      const samples=s.samples.filter(t=>t[0]===role),key=role==="primary"?s.endpoint:s.cost as keyof typeof costs
      const a=samples.map(row=>row[2]),b=samples.map(row=>row[3]),diff=b.map((v,i)=>v-a[i])
      const design=role==="primary"?s.design:s.costDesign
      return {role,endpoint:key,label:name(key),unit:unit(key),design,n:a.length,base:spread(a),change:spread(b),
        paired:design==="paired"?{...spread(diff),lower:diff.filter(d=>d<0).length,same:diff.filter(d=>d===0).length,higher:diff.filter(d=>d>0).length}:null}
    })
  }
  export type Result=ReturnType<typeof statistics>[number]
  export const span=(d:Result["base"])=>amount(d.median)+" ["+amount(d.min)+", "+amount(d.max)+"]"
  export const difference=(r:Result)=>r.paired?span(r.paired)+" · "+r.paired.lower+" lower, "+r.paired.same+" equal, "+r.paired.higher+" higher":"No paired inference"
  export const interpretation=(s:Study)=>[
    ...[...new Set([s.design,s.costDesign])].filter(Boolean).map(d=>d==="paired"?"Paired rows match by sample ID. Differences use candidate minus baseline within each pair.":d==="separate"?"Rows align independent series for storage. Only the separate distributions are comparable.":"For a single observation per side, variation is unknown."),
    "Ranges show the smallest and largest observed values. They are not confidence intervals.",
    [s.endpoint,s.cost].includes("delta")?"A signed change uses a warm reference. A negative value does not mean negative memory.":"",
    "Keep costs separate. No net process saving or deployment effect follows from these observations.",
    s.kind==="illustration"?"Use these values to learn the workflow only.":!["controlled load","idle observed"].includes(s.load)?"Exploratory only. Host conditions cannot support a performance claim.":"The recorded conditions are self-reported. Check the raw data and protocol before drawing a conclusion."
  ].filter(Boolean).join(" ")
  const escape=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!))
  const md=(s:string)=>escape(s).replace(/([\\|*_\[\]`~#!@$])/g,c=>"&#"+c.charCodeAt(0)+";")
  export function markdown(s:Study){
    return ["# "+md(s.title),"","> "+origin(s),"",interpretation(s),"",
      "| Endpoint | n per side | Baseline | Candidate | Paired change |","| --- | ---: | ---: | ---: | --- |",
      ...statistics(s).map(r=>"| "+r.label+" · "+r.design+" | "+r.n+" | "+span(r.base)+" | "+span(r.change)+" | "+difference(r)+" |"),
      "","Values show median [minimum, maximum]. Each row has its own unit.","","## Study conditions","",
      ...(Object.keys(fields) as (keyof typeof fields)[]).slice(1).map(k=>"- **"+fields[k]+"** · "+md(s[k])),
      "","## Raw observations","","```csv",toCsv(s).trimEnd(),"```","",
      "Generated locally with Speed Trials · Memory. Review private information and the project’s contribution rules before sharing.",""].join("\n")
  }
  export function graphic(s:Study){
    const rows=statistics(s),w=940,h=194+rows.length*225
    const text=(x:number,y:number,str:string,sz=18,fill="#183442",bold=500,align="start",max=0)=>{
      const fit=max&&str.length*sz*.61>max?' textLength="'+max+'" lengthAdjust="spacingAndGlyphs"':""
      return `<text x="${x}" y="${y}" text-anchor="${align}" font-weight="${bold}" font-size="${sz}" fill="${fill}"${fit}>${escape(str)}</text>`
    }
    const rect=(x:number,y:number,width:number,height:number,fill:string)=>`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}" rx="2"/>`
    let out=rect(0,0,w,h,"#faf9f4")+text(34,36,"SPEED TRIALS   /   MEMORY",15,"#594799",800)
    out+=text(w-34,36,origin(s),16,"#594799",700,"end",537)
    const title=s.title.length>72?s.title.slice(0,71)+"…":s.title
    out+=text(34,79,title,25,"#183442",750,"start",865)
    rows.forEach((r,i)=>{
      const y=106+i*225,lo=Math.min(0,r.base.min,r.change.min),hi=Math.max(0,r.base.max,r.change.max)
      const x=(v:number)=>187+449*(v-lo)/(hi-lo||1)
      out+=rect(32,y,875,1,"#c6cfc7")+text(34,y+31,r.label,20,"#183442",700,"start",632)+text(905,y+31,r.n+" per side · "+r.design,16,"#566975",550,"end",222)
      out+=rect(x(0)-1,y+50,2,102,"#98a9ae")
      ;[r.base,r.change].forEach((d,j)=>{
        const cy=y+76+j*50,c=j?"#16715b":"#bd4d28"
        out+=text(34,cy+6,j?"Candidate":"Baseline",18,c,700)+rect(Math.min(x(0),x(d.median)),cy-10,Math.abs(x(d.median)-x(0)),20,c)
          +rect(x(d.min),cy-1,x(d.max)-x(d.min),2,"#122d39")+rect(x(d.min)-1,cy-7,2,14,"#122d39")+rect(x(d.max)-1,cy-7,2,14,"#122d39")
          +text(905,cy+6,amount(d.median)+" "+r.unit,19,c,700,"end",250)
      })
      out+=text(34,y+184,r.paired?"Paired Δ "+difference(r):"Observed ranges · "+span(r.base)+"  →  "+span(r.change),16,"#445d66",550,"start",860)
    })
    out+=text(34,h-45,"Bars show medians from zero. Whiskers show observed ranges. Each endpoint has its own scale.",16,"#445d66",500,"start",860)
    out+=text(34,h-18,[s.endpoint,s.cost].includes("delta")?"Signed heap changes use a warm reference. Never add endpoints. Read the study conditions.":"Read alongside the workload, host and limitations. These endpoints cannot be added together.",16,"#445d66",500,"start",860)
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" font-family="Arial, sans-serif"><title>${escape(s.title+" · "+origin(s))}</title><desc>${escape(rows.map(r=>r.label+" "+span(r.base)+" to "+span(r.change)).join(". "))}</desc>${out}</svg>`
  }
}
