// This model runs unchanged in the offline page and in the standalone command.
// The schema and the technique IDs always come from the trusted build.
namespace Scan {
  export type Goal="speed"|"memory"
  export type Depth="quick"|"standard"|"deep"
  export type Rank="high"|"medium"|"low"
  export type Topic={key:string,name:string,group:string,look:string,guard:string,page:string}
  type Schema={type:string,properties?:Record<string,Schema>,items?:Schema,enum?:string[],
    minimum?:number,maximum?:number,minItems?:number,maxItems?:number,minLength?:number,maxLength?:number,pattern?:string}
  export type Definition={schema:Schema,topics:Topic[]}
  export type Library={id:string,name:string,repo:string,note:string,url:string,speed:string[],memory:string[]}
  export type Config=Definition&{libraries:Library[],demo:Report,prior:Report,kit:string|null}
  export type Finding={id:string,title:string,technique:string,priority:Rank,confidence:Rank,
    basis:"source"|"profile"|"syntax",file:string,line:number,evidence:string,hypothesis:string,
    preserve:string,cost:string,counterexample:string,test:string}
  export type Project={id:string,revision:string,status:"reviewed"|"partial"|"blocked"|"pending",
    scope:string,languages:string[],examined:string[],checks:string[],gaps:string[],dismissed:string[],findings:Finding[]}
  export type Report={format:"speed-trials/scan-1",goals:Goal[],depth:Depth,projects:Project[],patterns:string[]}
  export type Entry={project:Project,finding:Finding}

  export const maxBytes=4*1024*1024
  export const maxProjects=100
  export const ranks:Rank[]=["high","medium","low"]
  export const depths:Depth[]=["quick","standard","deep"]
  export function expect(ok:unknown,message:string):asserts ok{
    if(!ok)throw Error(message)
  }
  export const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
  export const unsafeText=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/
  const owns=(obj:object,key:string)=>Object.prototype.hasOwnProperty.call(obj,key)
  function shape(value:unknown,s:Schema,path:string){
    switch(s.type){
      case "object":{
        expect(plain(value),path+" must be an object.")
        const properties=s.properties!
        for(const field of Object.keys(properties)){
          expect(owns(value,field),path+" is missing "+field+".")
          shape(value[field],properties[field],path+"."+field)
        }
        expect(Object.keys(value).length===Object.keys(properties).length,path+" contains extra fields. Use only the scan schema.")
        break
      }
      case "array":
        expect(Array.isArray(value)&&value.length>=s.minItems!&&value.length<=s.maxItems!,
          path+" must be an array with "+s.minItems+"–"+s.maxItems+" entries.")
        value.forEach((v,i)=>shape(v,s.items!,path+"["+i+"]"))
        break
      case "integer":
        expect(typeof value==="number"&&Number.isSafeInteger(value)&&value>=s.minimum!&&value<=s.maximum!,
          path+" must be a positive source line number.")
        break
      case "string":
        expect(typeof value==="string"&&value.trim().length>0&&!unsafeText.test(value),path+" needs plain, nonempty text.")
        if(s.enum)expect(s.enum.includes(value),path+(s.enum.length>12?" needs a catalog ID such as speed/allocation.":" must be one of "+s.enum.join(", ")+"."))
        if(s.maxLength)expect(Array.from(value).length<=s.maxLength,path+" exceeds "+s.maxLength+" characters.")
        if(s.pattern)expect(new RegExp(s.pattern).test(value)&&!value.includes("//")&&!value.endsWith("/")&&!value.split("/").some(s=>s==="."||s===".."),path+" needs a stable ID, such as cart/worker or parse-copy.")
        break
      default: throw Error("Unsupported schema type.")
    }
  }
  export function checkProjectId(id:string,def:Definition){
    shape(id,def.schema.properties!.projects.items!.properties!.id,"Project ID (try my-project=FOLDER)")
  }
  const unique=(values:string[],path:string)=>expect(new Set(values).size===values.length,"Duplicate "+path+".")
  export function fileName(value:string){
    return value.trim()===value&&!/[:\\\r\n\t]/.test(value)&&value.split("/").every(p=>p!==""&&p!=="."&&p!==".."&&p!=="~")
  }
  export function validate(data:unknown,def:Definition):Report{
    expect(plain(data)&&data.format==="speed-trials/scan-1","Expected a speed-trials/scan-1 report. Use the scan prompt or the local scan kit.")
    shape(data,def.schema,"Report")
    const r=data as Report
    unique(r.goals,"goal")
    unique(r.projects.map(p=>p.id.toLowerCase()),"project ID")
    let n=0
    for(const p of r.projects){
      const where="Project "+p.id
      unique(p.findings.map(f=>f.id),where+" finding ID")
      unique(p.examined,where+" technique")
      for(const key of p.examined)expect(r.goals.includes(key.split("/")[0] as Goal),where+" has a technique outside the selected goals.")
      if(p.status!=="reviewed")expect(p.gaps.length,where+" needs a reason in gaps for incomplete coverage.")
      if(p.status==="pending"||p.status==="blocked"){
        expect(!p.findings.length&&!p.examined.length,where+" has no source review. Mark it partial to keep reviewed work.")
      }
      if(p.status==="reviewed")expect(p.examined.length,where+" needs at least one technique examined, or a partial status.")
      for(const f of p.findings){
        const id=where+" / "+f.id
        expect(fileName(f.file),id+" needs a relative file name using forward slashes.")
        expect(p.examined.includes(f.technique),id+" uses a technique missing from examined.")
        if(f.basis==="syntax")expect(f.confidence==="low",id+" is a syntax match. Set confidence to low until reviewed.")
      }
      n+=p.findings.length
    }
    expect(n<=1000,"Split the report into files of up to 1,000 findings.")
    return r
  }
  export function parse(text:string,def:Definition):Report{
    expect(text.length<=maxBytes&&new TextEncoder().encode(text).length<=maxBytes,"Choose a report up to 4 MiB.")
    const body=text.trim()
    const fenced=body.match(/^```(?:json)?\s*\n([\s\S]*)\n```$/i)
    let data:unknown
    try{data=JSON.parse(fenced?fenced[1]:body)}
    catch{throw Error("Invalid JSON. Paste only the complete report object or one JSON code block.")}
    return validate(data,def)
  }
  export function entries(report:Report):Entry[]{
    return report.projects.flatMap(project=>project.findings.map(finding=>({project,finding})))
      .sort((a,b)=>ranks.indexOf(a.finding.priority)-ranks.indexOf(b.finding.priority)
        ||ranks.indexOf(a.finding.confidence)-ranks.indexOf(b.finding.confidence)
        ||a.project.id.localeCompare(b.project.id))
  }
  export const identity=({project,finding}:Entry)=>project.id.toLowerCase()+":"+finding.id
  export function compare(current:Report,prior:Report){
    const before=entries(prior),now=entries(current)
    const old=new Map(before.map(r=>[identity(r),r]))
    const projects=new Map(current.projects.map(p=>[p.id.toLowerCase(),p]))
    const was=new Map(prior.projects.map(p=>[p.id.toLowerCase(),p]))
    const gone=new Set(old.keys())
    const changes=new Map<string,string>()
    const edits=new Map<string,(keyof Finding)[]>()
    let added=0,again=0,changed=0
    for(const row of now){
      const id=identity(row),then=old.get(id)
      gone.delete(id)
      if(!then){added++;changes.set(id,"New to report");continue}
      const a=row.finding,b=then.finding
      const fields=(Object.keys(a) as (keyof Finding)[]).filter(k=>a[k]!==b[k])
      if(fields.length){changed++;edits.set(id,fields)}
      else again++
      changes.set(id,fields.length?"Updated":"Repeated")
    }
    const missing=before.filter(e=>gone.has(identity(e))).map(row=>{
      const p=projects.get(row.project.id.toLowerCase())
      const reason=!p?"Project absent":p.status!=="reviewed"?"Incomplete rescan":
        !p.examined.includes(row.finding.technique)?"Technique outside coverage":"Not observed again"
      return {row,reason}
    })
    const overlap=current.projects.filter(p=>was.has(p.id.toLowerCase()))
    const scopeChanged=current.depth!==prior.depth||current.goals.slice().sort().join()!==prior.goals.slice().sort().join()||
      overlap.length!==projects.size||overlap.length!==was.size||overlap.some(p=>{
        const earlier=was.get(p.id.toLowerCase())!
        return p.scope!==earlier.scope||p.examined.slice().sort().join()!==earlier.examined.slice().sort().join()||
               p.status!==earlier.status
      })
    return {old,was,added,changed,again,changes,edits,missing,scopeChanged,overlap:overlap.length}
  }
}
