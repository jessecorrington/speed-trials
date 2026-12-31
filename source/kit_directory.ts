// Shared by the offline handbook and the no-script, directly addressable directory.
namespace KitDirectory {
  type Entry={
    id:string,repo:string,name:string,language:string,title:string,point:string,result:Guide.PatchResult,label:string,
    path:string,route_label:string,lessons:string[],probe?:string
  }
  const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
  const unique=(xs:string[])=>[...new Set(xs)].sort()
  const list=(values:string[])=>values.map(s=>`<option>${esc(s)}</option>`).join("")
  export function rows(kits:Entry[],titles:Record<string,string>,staticPage=false){
    return kits.map((k,i)=>{
      const track=unique(k.lessons.map(l=>l.split("/")[0])).join(" ")
      const keywords=[k.id,k.repo,k.point,...k.lessons.map(id=>id.replaceAll("_"," ")+" "+titles[id])].join(" ")
      return `<a class="kitrow" data-language="${esc(k.language)}" data-track="${esc(track)}" data-route="${esc(k.path)}" data-terms="${esc(keywords)}" href="${staticPage?k.id+".html":"#pickup/"+k.id}">
        <div class="kitproject"><span>${String(i+1).padStart(2,"0")}</span><strong>${esc(k.name)}</strong></div>
        <div><small class="kitlanguage">${esc(k.language)} · ${esc(k.label)} · ${track==="memory"?"Memory":track==="speed"?"Speed":"Speed &amp; memory"}</small>
          <h2>${esc(k.title)}</h2>${k.result.html}<p>${esc(k.result.note)}</p></div>
        <span class="routebadge ${esc(k.path)}">${esc(k.route_label)}</span><span class="arrow" aria-hidden="true">→</span></a>`
    }).join("")
  }
  export function bind(root:HTMLElement,staticPage=false){
    const rows=Array.from(root.querySelectorAll<HTMLElement>(".kitrow"))
    const words=rows.map(r=>(r.textContent+" "+r.dataset.terms).toLowerCase().replaceAll("-"," "))
    const controls=root.querySelector<HTMLElement>(".kitcontrols")!
    const languages=unique(rows.map(r=>r.dataset.language!))
    const routes=new Map(rows.map(r=>[r.dataset.route!,r.querySelector(".routebadge")!.textContent!]))
    controls.insertAdjacentHTML("afterbegin",`<div class="kitfilters" role="search" aria-label="Filter patch kits">
       <label>Search<input type="search" id="kit-search" placeholder="Project or technique" autocomplete="off" maxlength="120"></label>
       <label>Language<select id="kit-language"><option value="">All languages</option>${list(languages)}</select></label>
       <label>Handbook<select id="kit-track"><option value="">Both handbooks</option><option value="speed">Speed</option><option value="memory">Memory</option></select></label>
       <label>Next step<select id="kit-route"><option value="">All routes</option>${[...routes].map(([id,title])=>`<option value="${esc(id)}">${esc(title)}</option>`).join("")}</select></label>
      </div>
      <div class="kitmatches"><strong id="kit-total" role="status" aria-live="polite"></strong><button type="button" class="text" id="kit-clear">Clear filters</button></div>`)
    const blank=root.querySelector<HTMLElement>(".kitempty")!
    const get=(id:string)=>controls.querySelector<HTMLInputElement|HTMLSelectElement>("#kit-"+id)!
    const clear=controls.querySelector<HTMLButtonElement>("#kit-clear")!
    const fields={q:get("search"),language:get("language"),track:get("track"),route:get("route")}
    const update=(write=true)=>{
      let n=0
      const parts=fields.q.value.toLowerCase().replaceAll("-"," ").trim().split(/\s+/)
      rows.forEach((row,i)=>{
        row.hidden=!!(fields.language.value && row.dataset.language!==fields.language.value ||
          fields.track.value && !row.dataset.track!.split(" ").includes(fields.track.value) ||
          fields.route.value && row.dataset.route!==fields.route.value ||
          !parts.every(term=>words[i].includes(term)))
        if(!row.hidden)n++
      })
      blank.hidden=n>0
      controls.querySelector("#kit-total")!.textContent=n===rows.length?`${n} kits`:`${n} of ${rows.length} kits`
      const params=new URLSearchParams()
      for(const [name,input] of Object.entries(fields))if(input.value)params.set(name,input.value)
      const query=params.toString()
      clear.disabled=!query
      if(write){
        const fragment=staticPage?(query?"#"+query:"#"):"#pickups"+(query?"?"+query:"")
        // Keep filters shareable without navigating or sending search text to the server.
        try{history.replaceState(history.state,"",fragment)}catch{/* Local files can restrict history. */}
      }
    }
    const restore=()=>{
      const params=new URLSearchParams(staticPage?location.hash.slice(1):location.hash.split("?")[1])
      for(const [name,input] of Object.entries(fields))input.value=(params.get(name)||"").slice(0,120)
      update(false)
    }
    for(const input of Object.values(fields)){
      input.addEventListener(input===fields.q?"input":"change",()=>update())
    }
    clear.onclick=()=>{
      for(const input of Object.values(fields))input.value=""
      update()
      fields.q.focus()
    }
    if(staticPage)window.addEventListener("hashchange",restore)
    restore()
  }
}
