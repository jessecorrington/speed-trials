// Each experiment returns a complete deterministic trace frame. No browser timing enters a model.
namespace Guide {
  export type Input={title:string,min:number,max:number,step:number,value:number,edge:number,suffix:string,options?:string[]}
  export type Metric=[string,string|number]
  export type Frame={total:number,art:string,caption:string,first:Metric,second:Metric,math:string}
  export type Lesson={
    id:string,title:string,lead:string,knobs:Input[],edge:string,draw:(args:number[],frame:number)=>Frame,
    idea:string,limit:string,code:string,quiz:[string,string,string,string],refs:string[]
  }
  export const lessons:Record<string,Lesson>=Object.create(null)
  export function define(l:Lesson){
    if(lessons[l.id])throw Error("Repeated lesson "+l.id)
    lessons[l.id]=l
  }
  export const range=(title:string,min:number,max:number,value:number,edge:number,suffix="",step=1):Input=>({title,min,max,step,value,edge,suffix})
  export const choice=(title:string,options:string[],value:number,edge:number):Input=>({...range(title,0,options.length-1,value,edge),options})
  export const frame=(total:number,art:string,caption:string,first:Metric,second:Metric,math:string):Frame=>({total,art,caption,first,second,math})
  export const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(n,hi))
  export const seq=<T>(n:number,f:(i:number)=>T)=>Array.from({length:n},(_,i)=>f(i))
  export const rep=(n:number,f:(i:number)=>string)=>seq(n,f).join("")
  export const sum=(ns:number[])=>ns.reduce((a,b)=>a+b,0)
  export const fmt=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:2})
  export const plural=(n:number,one:string,many=one+"s")=>fmt(n)+" "+(n===1?one:many)
  export function inputValue(q:Input,n:number){
    if(q.options)return q.options[n]
    const one=q.suffix.replace(/queries$/,"query").replace(/(lines|units|checks|ticks|iterations)$/,(word)=>word.slice(0,-1))
    return n+(n===1?one:q.suffix)
  }
  export const bytes=(n:number)=>n>=1048576?fmt(n/1048576)+" MiB":n>=1024?fmt(n/1024)+" KiB":fmt(n)+" B"
  export const esc=(s:unknown)=>String(s).replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&#39;"}[c]!))
  export const white="#f7fbf8",mint="#98e6c6",orange="#ff865b",sand="#ffda89",ice="#8dd4ff",dim="#abc2cc",
    ink="#102935",ghost="#233f4c",edge="#547481",plum="#cfb9ff",shadow="#0c222d"
  export const palette=[mint,ice,orange,plum,sand,"#80d8db","#ffb4b5","#c4db88"]
  export const box=(x:number,y:number,w:number,h:number,fill=ghost,r=7,stroke="none",sw=1.5)=>
    `<rect x="${x}" y="${y}" width="${Math.max(0,w)}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
  export const line=(x:number,y:number,X:number,Y:number,color=edge,sw=2,dash="")=>
    `<path d="M${x} ${y}L${X} ${Y}" stroke="${color}" stroke-linecap="round" stroke-width="${sw}" fill="none" stroke-dasharray="${dash||"none"}"/>`
  export const path=(d:string,color: string=edge,sw=2,fill="none")=>`<path d="${d}" stroke="${color}" stroke-width="${sw}" fill="${fill}" stroke-linecap="round" stroke-linejoin="round"/>`
  export const circle=(x:number,y:number,r:number,fill:string,stroke="none",sw=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
  // Central baseline, fixed logical pixels. Supply a width only for labels with dynamic lengths.
  export function text(x:number,y:number,s:unknown,color=white,size=19,align="start",bold=600,limit=0){
    const width=limit&&String(s).length*size*.575>limit?` textLength="${limit}" lengthAdjust="spacingAndGlyphs"`:""
    return `<text x="${x}" y="${y}" dy=".34em" font-size="${size}" font-weight="${bold}" text-anchor="${align}" fill="${color}"${width}>${esc(s)}</text>`
  }
  export const center=(x:number,y:number,s:unknown,color=white,size=19,limit=0)=>text(x,y,s,color,size,"middle",650,limit)
  export const end=(x:number,y:number,s:unknown,color=dim,size=18,limit=0)=>text(x,y,s,color,size,"end",600,limit)
  export const note=(x:number,y:number,s:string,color=dim,size=16)=>text(x,y,s,color,size,"start",500)
  export const tag=(x:number,y:number,w:number,s:unknown,color=mint,h=33)=>box(x,y,w,h,color,6)+center(x+w/2,y+h/2,s,ink,17,w-10)
  export function arrow(x:number,y:number,X:number,Y:number,color=mint,width=3){
    const angle=Math.atan2(Y-y,X-x),c=Math.cos(angle),s=Math.sin(angle)
    return line(x,y,X-c*4,Y-s*4,color,width)+path(`M${X-c*10-s*6} ${Y-s*10+c*6}L${X} ${Y}L${X-c*10+s*6} ${Y-s*10-c*6}`,color,width)
  }
  export function tiles(x:number,y:number,w:number,h:number,n:number,color:(i:number)=>string,words?:(i:number)=>string|number,active=-1,gap=4){
    const d=w/n
    return rep(n,i=>{
      const fill=color(i)
      const label=words?String(words(i)):""
      const fg=[ghost,shadow,ink,edge,"none"].includes(fill)?white:ink
      return box(x+i*d+gap/2,y,d-gap,h,fill,Math.min(6,d/6),active===i?white:"none",2.5)
        +(label?center(x+d*(i+.5),y+h/2,label,fg,Math.min(19,h*.54),d-gap-6):"")
    })
  }
  export const meter=(x:number,y:number,w:number,h:number,ratio:number,c=mint)=>
    box(x,y,w,h,ghost,4)+box(x,y,w*clamp(ratio,0,1),h,c,4)
  export const heading=(y:number,title:string,aside:string,color=mint)=>text(26,y,title,white,21)+end(634,y,aside,color,19)
  export const legend=(y:number,items:[string,string][])=>{
    const w=620/items.length
    return items.map(([s,c],i)=>box(24+w*i,y-6,13,13,c,3)+text(46+w*i,y,s,dim,16,"start",500,w-29)).join("")
  }
  export function node(x:number,y:number,w:number,h:number,title:string,value:string,c=mint,on=false){
    return box(x,y,w,h,on?c:ghost,10,on?"none":edge)+center(x+w/2,y+22,title,on?ink:dim,17,w-16)+center(x+w/2,y+h-23,value,on?ink:c,22,w-16)
  }
  export function journey(x:number,y:number,X:number,Y:number,ratio:number,c=mint,timing:"all"|"request"|"reply"="all"){
    const route=arrow(x,y,X,Y,c,2)
    if(c===edge)return route
    const dx=X-x,dy=Y-y
    const motion=`--from-x:${-ratio*dx}px;--from-y:${-ratio*dy}px;--to-x:${(1-ratio)*dx}px;--to-y:${(1-ratio)*dy}px`
    return route+`<g class="transit ${timing}" style="${motion}">${box(x+dx*ratio-10,y+dy*ratio-8,20,16,c,3,ink,2)}</g>`
  }
  export function waveform(values:number[],x:number,y:number,w:number,h:number,maximum:number,color:string,at:number){
    const px=(i:number)=>x+i*w/(values.length-1),py=(v:number)=>y+h-h*v/maximum
    const d=values.map((v,i)=>(i?"L":"M")+px(i)+" "+py(v)).join(" ")
    return path(d,color,3)+rep(values.length,i=>circle(px(i),py(values[i]),i===at?6:2.6,color,i===at?white:"none"))
  }
  // Fully associative least-recently-used cache. Each trace element is a line or page identifier.
  export function lru(trace:number[],slots:number){
    const live:number[]=[]
    let misses=0
    return trace.map(key=>{
      const at=live.indexOf(key),hit=at>=0
      if(hit)live.splice(at,1)
      else misses++
      live.unshift(key)
      const evicted=live.length>slots?live.pop():undefined
      return {hit,key,live:[...live],misses,evicted}
    })
  }
  export function cellTrace(x:number,y:number,w:number,trace:number[],slots:number,at:number){
    const info=lru(trace,slots),current=info[at]
    let art=tiles(x,y,w,38,trace.length,i=>i>at?ghost:info[i].hit?mint:orange,i=>trace[i],at)
    art+=text(x,y+72,"Most recent",dim,17)+tiles(x+119,y+52,w-254,38,slots,i=>i<current.live.length?ice:ghost,i=>current.live[i]??"–")
    art+=end(x+w,y+72,plural(current.misses,"miss","misses"),orange)
    return art
  }
}
