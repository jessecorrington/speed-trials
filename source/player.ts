// Native video and the text guide also work without scripting.
(() => {
  const movie=document.querySelector<HTMLVideoElement>(".tourplayer video")!
  const start=document.querySelector<HTMLButtonElement>(".tourplayer button")!
  const label=start.querySelector("span")!
  const source=movie.querySelector("source")!.src
  if(!movie.canPlayType("video/mp4"))return
  start.hidden=false
  movie.controls=false
  const openMovie=async()=>{
    start.disabled=true
    label.textContent="Loading video…"
    if(location.protocol==="http:"||location.protocol==="https:"){
      // Only on request. Hosts with byte ranges can stream directly. Some static hosts
      // return the entire MP4 instead, which Chromium can seek only as a local blob.
      try{
        const result=await fetch(source,{headers:{Range:"bytes=0-0"},mode:"same-origin",
          redirect:"error",signal:AbortSignal.timeout(30000)})
        if(result.status===200&&result.headers.get("content-type")?.startsWith("video/mp4")){
          movie.src=URL.createObjectURL(await result.blob())
        }else await result.body?.cancel()
      }catch{
        // Leave the original media source in place for native playback.
      }
    }
    start.hidden=true
    movie.controls=true
  }
  let opening:Promise<void>|undefined
  async function play(seconds?:number){
    opening??=openMovie()
    await opening
    if(seconds!==undefined){
      movie.currentTime=seconds
      movie.scrollIntoView({block:"center",behavior:"instant"})
    }
    movie.focus({preventScroll:true})
    try{await movie.play()}catch{
      // A browser may require a second user gesture after a network request.
      document.getElementById("sound")!.textContent="Use the player’s play button, download the MP4 or read the steps below."
    }
  }
  start.addEventListener("click",()=>void play(),{once:true})
  for(const time of document.querySelectorAll<HTMLTimeElement>("#steps time")){
    const match=/^PT(\d+)S$/.exec(time.dateTime)
    if(!match)continue
    const button=document.createElement("button")
    button.type="button"
    button.className="seek-chapter"
    button.setAttribute("aria-label","Play from "+time.textContent)
    button.onclick=()=>void play(Number(match[1]))
    time.replaceWith(button)
    button.append(time)
  }
})()
