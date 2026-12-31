namespace Memory {
  export type Topic={id:string,name:string,chapter:string,test:string,guard:string,metric:string}
  export type Project={id:string,name:string,languages:string[],platforms:string[],upstream:string,area:string,reach:number|null,lesson:string,test:string,guard:string}
  export type Brief={id:"pgx"|"hiredis",name:string,base:string,repo:string,file:string,sha256:string,route_label:string,focus:string,path:"patch"|"discuss"|"coordinate",next:string,invariant:string,date:string,title:string}
  export type Pair=[number|string,number,number]
  export type Context={
    kits:Guide.LessonKit[],chapters:[string,string,[string,string,string,string,string][]][],topics:Topic[],projects:Project[],
    briefs:Record<Brief["id"],Brief>,studies:Record<Brief["id"],Footprint.Study>,
    controls:Record<"small"|"idle"|"full"|"narrow"|"trace",Pair[]>,
    own:string,origin:string,checksum:string,example:Footprint.Study,
    snapshot:{date:string,submissions:number,debian:string,scope:string},scan:unknown,fixture:string
  }
  export type Page={title:string,description:string,body:string}
  export const e=Guide.esc,number=Footprint.amount
  export const Page=(title:string,description:string,body:string)=>({title,description,body})
  export const data=(key:string,value:unknown)=>`<script type="application/json" id="${key}">${JSON.stringify(value).replaceAll("<","\\u003c")}</script>`
  export const btn=(url:string,label:string,primary=false,download=false)=>`<a class="button${primary?" primary":""}" href="${e(url)}"${download?" download":""}>${e(label)}</a>`
  export const title=(kicker:string,name:string,info:string)=>`<div class="mem-intro"><span class="eyebrow"><i></i> ${e(kicker)}</span><h1>${e(name)}</h1><p class="lede">${e(info)}</p></div>`
  export const lesson=(c:Context,id:string)=>c.topics.find(t=>t.id===id)!
  export const goLesson=(c:Context,id:string)=>`<a href="${id}.html">${e(lesson(c,id).name)} →</a>`
  export const count=(x:number,label:string)=>Guide.plural(x,label)
  export const hash=(v:string)=>`<div class="mem-hash"><span>SHA-256</span><code>${e(v)}</code></div>`
  export const note=(text:string)=>`<div class="mem-note">${e(text)}</div>`
  export const pack=(c:Context)=>`<div class="mem-offer"><div><span class="eyebrow">Offline kit · MIT</span><h3>Memory tools</h3><p>Go scanner, Python exercise, Node reporter, ${c.topics.length} techniques, ${c.projects.length} proposals and both archived studies. No package install.</p></div>
    <div>${btn("../downloads/memory.zip","Download toolkit ↓",true,true)}<a href="llms.txt">Read the agent guide →</a></div></div>${hash(c.checksum)}`
  export const prompt=(value:string,label:string)=>`<div class="mem-prompt">
    <button class="button needs-js" data-copy>Copy ${e(label)}</button>
    <details><summary>Read prompt</summary><textarea rows="9" readonly aria-label="${e(label)}" spellcheck="false">${e(value)}</textarea></details>
    <span class="mem-status needs-js" role="status">Paste into Codex or Claude Code with the project open.</span></div>`
  export function archiveURL(c:Context,file:string,sha:string){
    return (c.origin?"Download "+c.origin+"downloads/"+file:"Ask me for "+file+" or use the supplied Speed Trials downloads folder")+
      " and verify SHA-256 "+sha+" before extracting into a fresh directory. Read the instructions and inspect the source before any authorized check."
  }
  export const chapters=(c:Context):[string,string,string][]=>c.chapters.map(([name,lead,entries])=>[name,lead,entries.map(row=>row[0]).join(" ")])
  function practice(c:Context,id:string){
    const t=lesson(c,id),n=c.projects.filter(p=>p.lesson===id).length
    const [speed,question]=Guide.tradeoffs[id]
    const related=Object.values(c.briefs).filter(b=>(b.id==="pgx"?["views","slots","classes","headroom","padding"]:["stacks","reserve","scratch","classes"]).includes(id))
    return `<section class="book-try">
      <div class="book-project" data-topic-name="${e(t.name)}" data-metric="${e(t.metric)}"><div class="eyebrow">In a real project</div><h2>Design a memory test</h2>
        <p>${e(t.test)}</p><p><b>What could reverse the result?</b> ${e(t.guard)}</p>
        <p><b>Track</b> ${e(t.metric)}.</p>
        <div class="buttons">${btn("toolkit.html?lesson="+id,"Design this test →",true).replace("<a ","<a id=\"new-tech\" ")}
          <button class="button" data-prompt hidden>Copy investigation prompt</button>
          <a class="button" href="../scan.html?tech=memory/${id}">Find this in my code →</a></div>
        <details class="learn-brief" hidden><summary>Review the agent prompt</summary>
          <textarea readonly rows="8" aria-label="Investigation prompt" spellcheck="false"></textarea></details>
        <span class="learn-message" role="status"></span></div>
      <div class="book-links"><h3>Take it further</h3>
        ${c.kits.filter(k=>k.lessons.includes("memory/"+id)).map(k=>Guide.patchLink(k,"../index.html")).join("")}
        ${related.map(b=>`<a class="patch-link" href="patches.html#${b.id}">Inspect the ${b.name} memory study →${memoryResult(c,b.id)}</a>`).join("")}
        ${n?`<a href="libraries.html?lesson=${id}">${count(n,"proposed investigation")} →</a>`:""}
        <a href="toolkit.html#scan">Scan an existing project →</a>
        <a href="methods.html">Choose the right memory counter →</a>
        <a href="runs.html">Compare your own observations →</a>
        <h3 class="cross-book">Consider speed</h3><a href="../learn/${speed}.html">${e(question)} →</a>
      </div></section>`
  }
  export function render(c:Context){
    Guide.addReadings()
    Guide.useMemoryBook(chapters(c),id=>practice(c,id))
    if(c.topics.length!==Object.keys(Guide.lessons).length)throw Error("Catalog and examples disagree")
    for(const study of [c.example,...Object.values(c.studies)])Footprint.validate(study)
    const {index,...lessons}=Guide.pages({catalog:c.topics.map(t=>[t.id,t.chapter,t.name,t.test,t.guard]),libraries:[],notes:[],kits:c.kits})
    return {...lessons,index:home(c),learn:Page("The memory handbook","Follow storage, lifetime and residency with interactive illustrations and counterexamples.",index.body),
      libraries:libraries(c),patches:patches(c),methods:methods(c),toolkit:toolkit(c),runs:runs(c),play:play(c)}
  }

  export const get=<T extends HTMLElement=HTMLElement>(s:string,root:ParentNode=document)=>root.querySelector<T>(s)!
  export const all=<T extends HTMLElement=HTMLElement>(s:string,root:ParentNode=document)=>Array.from(root.querySelectorAll<T>(s))
  export const embedded=<T>(id:string):T=>JSON.parse(get("#"+id).textContent!)
  export const localRead=<T>(key:string,fallback:T):T=>{
    try{return JSON.parse(localStorage.getItem("speed-trials.memory."+key)||"null")??fallback}catch{return fallback}
  }
  export function localWrite(key:string,value:unknown){
    try{localStorage.setItem("speed-trials.memory."+key,JSON.stringify(value));return true}catch{return false}
  }
  export function save(name:string,content:string|Blob,mime="text/plain"){
    const link=document.createElement("a")
    link.href=URL.createObjectURL(typeof content==="string"?new Blob([content],{type:mime+";charset=utf-8"}):content)
    link.download=name
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  export async function copy(value:HTMLTextAreaElement,status:HTMLElement){
    try{
      if(!navigator.clipboard)throw Error("No clipboard")
      await navigator.clipboard.writeText(value.value)
      status.textContent=value.closest(".mem-prompt")?"Copied. Paste into Codex or Claude Code with the project open.":"Copied. Review before sharing."
    }catch{
      const details=value.closest("details")
      if(details)details.open=true
      value.focus();value.select()
      status.textContent="Text selected. Use your usual Copy shortcut."
    }
  }
  export function mount(root:HTMLElement){
    Guide.addReadings()
    Guide.useMemoryBook([])
    AgentStart.bind(root,save)
    if(document.getElementById("offline-files")){
      const assets=embedded<Record<string,string>>("offline-files")
      // The report and its toolkit link can be replaced after a file import.
      root.addEventListener("click",ev=>{
        const link=ev.target instanceof Element?ev.target.closest<HTMLAnchorElement>("a[download]"):null
        if(!link||ev.defaultPrevented)return
        const path=link.getAttribute("href")!
        if(!Footprint.own(assets,path))return
        ev.preventDefault()
        const type=path.endsWith(".zip")?"application/zip":path.endsWith(".json")?"application/json":"text/markdown"
        save(path.split("/").pop()!,new Blob([Uint8Array.from(atob(assets[path]),c=>c.charCodeAt(0))],{type}))
      })
    }
    if(root.dataset.view==="learn")Guide.bind(root,true)
    const binder:Record<string,()=>void>={index:bindHome,libraries:bindLibraries,patches:bindPatches,toolkit:bindToolkit,runs:bindRuns,play:bindPlay,methods:bindMethods}
    binder[root.dataset.view!]?.()
    for(const area of all(".mem-prompt",root))get("[data-copy]",area).onclick=()=>copy(get("textarea",area),get(".mem-status",area))
  }
}
