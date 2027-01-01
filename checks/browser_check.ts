// Run with Node 24+ and playwright-core available to require(). No running server needed.
const {chromium}=require("playwright-core")
const fs=require("node:fs")
const path=require("node:path")
const {pathToFileURL}=require("node:url")
const assert=require("node:assert/strict")
const {tmpdir}=require("node:os")
const {createHash}=require("node:crypto")
const root=path.resolve(__dirname,"..")
const docs=path.resolve(process.argv[2]==="--preview"?process.argv[3]:path.join(root,"docs"))
const read=(name:string)=>JSON.parse(fs.readFileSync(name.startsWith("docs/")?path.join(docs,name.slice(5)):path.join(root,name),"utf8"))
const origin:string|undefined=read("docs/feed.json").home_page_url
const browserFile=(rel:string)=>origin?new URL(rel,origin).href:pathToFileURL(path.join(docs,rel)).href
const copy=(x:any)=>JSON.parse(JSON.stringify(x))
const url=browserFile("index.html")
const chrome=process.env.CHROME||"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const scratch=fs.mkdtempSync(path.join(tmpdir(),"trials_browser_"))
const problems:string[]=[]
const digest=(p:string)=>createHash("sha256").update(fs.readFileSync(p)).digest("hex")
const requests:string[]=[]
async function serveFromDisk(client:any,base:string){
  // Both contexts are offline. No request falls through to the network.
  await client.route(/^https?:/,async (route:any)=>{
    const request=route.request().url().split("#")[0]
    const rel=request.slice(base.length)||"index.html"
    if(!request.startsWith(base)||!/^([a-z0-9-]+\/)*[a-z0-9_-]+\.[a-z0-9]+$/.test(rel)){
      problems.push("Outside preview "+request.slice(0,140))
      return route.abort()
    }
    requests.push(rel)
    return route.fulfill({path:path.join(docs,rel)})
  })
}
async function main(){
 const driver=await chromium.launch({executablePath:chrome,chromiumSandbox:true,headless:true,args:["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--host-resolver-rules=MAP * ~NOTFOUND"]})
 try{
  const context=await driver.newContext({offline:true,serviceWorkers:"block",acceptDownloads:true,viewport:{width:1366,height:900}})
  if(origin)await serveFromDisk(context,origin)
  const mockClipboard=()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
    writeText:async(t:string)=>{(window as any).lastCopy=t}
  }})
  await context.addInitScript(mockClipboard)
  const page=await context.newPage()
  // The browser's native HTTP downloads bypass page routing. Inspect their targets without leaving the offline preview.
  if(origin)await page.addInitScript(()=>document.addEventListener("click",event=>{
    const a=(event.target as Element)?.closest<HTMLAnchorElement>("a[download]")
    if(a&&/^https?:/.test(a.href)){
      event.preventDefault()
      ;(window as any).downloadTarget=a.href
    }
  },true))
  page.setDefaultTimeout(4500)
  page.on("console",(msg:any)=>{if(msg.type()==="error")problems.push(msg.text().slice(0,300))})
  page.on("pageerror",(err:Error)=>problems.push(err.message))
  if(!origin)page.on("request",(req:any)=>{if(/^https?:/.test(req.url()))problems.push(req.url().slice(0,160))})
  const $=(s:string)=>page.locator(s)
  const jump=async (hash:string)=>{
   await page.goto(url+"#"+hash)
   await page.waitForFunction((route:string)=>document.querySelector("main")?.getAttribute("data-view")===route,hash.split("?")[0])
   await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>done())))
  }
  let lastDownload=0
  const grab=async (s:string,file:string,compare=true)=>{
   if(origin&&compare){
     await page.evaluate(()=>delete (window as any).downloadTarget)
     await $(s).first().click()
     const rel=file==="feed.json"?file:"downloads/"+file
     assert.equal(await page.evaluate(()=>(window as any).downloadTarget),browserFile(rel))
     const source=path.join(docs,rel)
     fs.copyFileSync(source,path.join(scratch,file))
     return fs.readFileSync(source,"utf8")
   }
   // Pace synthetic clicks so Chromium does not drop a burst of blob downloads.
   const delay=lastDownload+130-Date.now()
   if(delay>0)await page.waitForTimeout(delay)
   const [dl]=await Promise.all([page.waitForEvent("download"),$(s).first().click()])
   lastDownload=Date.now()
   assert.equal(dl.suggestedFilename(),file)
   const dest=path.join(scratch,file)
   await dl.saveAs(dest)
   if(compare)assert.equal(digest(dest),digest(path.join(docs,file==="feed.json"?file:"downloads/"+file)))
   return fs.readFileSync(dest,"utf8")
  }
  await jump("home")
  assert(await $(".brand img").evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0))
  assert.equal(await page.getByRole("link",{name:"Speed Trials",exact:true}).count(),1)
  if(origin)assert(!requests.some(item=>item.startsWith("downloads/")))
  // Both lead examples should be in the archive when filtering, without duplicating them on first load.
  const homeTitle=await page.title()
  const leads=".dns-evidence a, .featured-note .primary"
  assert.deepEqual(await $(leads).evaluateAll((links:HTMLAnchorElement[])=>links.map(a=>a.getAttribute("href"))),["notes/zones.html","notes/command.html"])
  const archiveLinks=()=>$(".row").evaluateAll((links:HTMLAnchorElement[])=>links.map(a=>a.hash))
  const more=await archiveLinks()
  assert.equal(more.at(-1),"#read/url-encode")
  await $("#filter").selectOption("Promising")
  const promising=await archiveLinks()
  assert.deepEqual(promising.sort(),["#read/command","#read/zones"])
  const articles=read("docs/feed.json").items.map((n:any)=>n.id.replace("speed-trials/","#read/"))
  assert.deepEqual([...more,...promising].sort(),articles.sort())
  await $("#filter").selectOption("all")
  // Viewing the homepage or the text alternative should not download the movie.
  if(origin)assert(!requests.some(file=>file.startsWith("walkthrough.")))
  await $(".watch").click()
  await $("video").waitFor()
  assert.equal(page.url(),browserFile("walkthrough.html"))
  const film=$("video")
  assert.equal(await film.getAttribute("preload"),"none")
  assert(await film.evaluate((v:HTMLVideoElement)=>v.paused&&!v.autoplay))
  assert.equal(await film.getAttribute("poster"),"walkthrough.png")
  assert.equal(await $(".tourhead a[download]").getAttribute("href"),await $("video source").getAttribute("src"))
  await $('.tourhead a[href="#steps"]').click()
  assert(await $("#steps").isVisible())
  if(origin)assert(!requests.includes("walkthrough.mp4"))
  for(const width of [320,1024]){
    await page.setViewportSize({width,height:800})
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),0)
  }
  await page.setViewportSize({width:1366,height:900})
  await film.scrollIntoViewIfNeeded()
  await film.evaluate((v:HTMLVideoElement)=>{v.muted=true})
  await page.getByRole("button",{name:"Play video"}).click()
  await page.waitForFunction(()=>document.querySelector("video")!.currentTime>0,null,{timeout:12000})
  assert(await film.evaluate((v:HTMLVideoElement)=>v.controls))
  await film.evaluate((v:HTMLVideoElement)=>{v.pause();v.currentTime=v.duration/2})
  await page.waitForFunction(()=>{
    const v=document.querySelector("video")!
    return v.videoWidth>0&&!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-v.duration/2)<0.2
  },null,{timeout:12000})
  // A chapter link is also a first-play control, including on static hosts without range support.
  for(const [stamp,seconds] of [["00:44",44],["00:50",50]] as const){
    if(seconds===50){
      await page.reload()
      await film.evaluate((v:HTMLVideoElement)=>{v.muted=true})
    }
    await page.getByRole("button",{name:"Play from "+stamp}).click()
    await page.waitForFunction((s:number)=>{
      const v=document.querySelector("video")!
      return !v.paused&&!v.seeking&&v.readyState>=2&&v.currentTime>s&&v.currentTime<s+2
    },seconds,{timeout:12000})
    await film.evaluate((v:HTMLVideoElement)=>v.pause())
  }
  await page.getByRole("link",{name:"Explore patches →"}).click()
  await $(".kitlist").waitFor()
  await jump("home")
  await $(".go-puzzle").click()
  await $("#result").waitFor()
  assert.equal(page.url(),browserFile("copy.html"))
  assert.equal(await $("#result strong").first().isVisible(),false)
  await $("#result summary").click()
  assert.deepEqual(await $("#result strong").allTextContents(),["AB","AC"])
  await grab("a[download]","array_copy.zip")
  await $("a[href='index.html#technique/cpu_copy']").click()
  await page.waitForSelector("[data-view='technique/cpu_copy']")
  await jump("home")
  await $('.row[href="#read/url-encode"]').click()
  await grab('[data-get="url-encode.zip"]',"url-encode.zip")
  await jump("home")
  await grab('[data-get="feed.json"]',"feed.json")
  await $("#search").fill("prometheus")
  assert.equal(await $(".row").count(),2)
  await $("#filter").selectOption("Promising")
  assert.equal(await $(".row").count(),0)
  await $("#search").fill("")
  await $("#filter").selectOption("all")
  const indexed=read("docs/downloads/library_index.json")
  const all=indexed.libraries
  const directory=read("docs/downloads/pickups.json")
  const projects=directory.pickups
  const pickupIds=projects.map((k:any)=>k.id)
  const noScript=await driver.newContext({offline:true,javaScriptEnabled:false,serviceWorkers:"block"})
  if(origin)await serveFromDisk(noScript,origin)
  const staticPage=await noScript.newPage()
  // The projected side faces extend beyond the fronts of the Go puzzle's slots.
  await staticPage.goto(browserFile("buckets.svg"))
  const slots=await staticPage.locator("#row > *").evaluateAll((nodes:SVGElement[])=>nodes.map(node=>{
    const {left,right,top}=node.getBoundingClientRect()
    return {left,right,top}
  }))
  assert.equal(slots.length,4)
  for(const [i,slot] of slots.entries()){
    assert(slot.right>slot.left)
    if(i)assert(slots[i-1].right<slot.left,"Overlapping Go puzzle slots at "+i)
  }
  const bottom=await staticPage.locator("#replacement").evaluate((node:SVGElement)=>node.getBoundingClientRect().bottom)
  assert(slots.every(slot=>slot.top>bottom),"Replacement cube touches the row")
  await staticPage.goto(browserFile("index.html"))
  // Every kit remains reachable from the landing page even if the app never loads.
  await staticPage.locator("#browse-patches").click()
  await staticPage.locator("#contribute").waitFor()
  const guideLinks=await staticPage.locator("#contribute a").evaluateAll((links:HTMLAnchorElement[])=>links.map(link=>link.getAttribute("href")))
  for(const id of pickupIds)assert(guideLinks.includes(id+".html"))
  assert(guideLinks.includes("../downloads/patch_kits.zip"))
  // A result must follow the patch even when a different lesson leads to it.
  const highlights=new Map<string,string>(await staticPage.locator(".kitrow").evaluateAll((rows:HTMLAnchorElement[])=>
    rows.map(row=>[row.getAttribute("href")!.replace(/\.html$/,""),row.querySelector("h2 + .patch-result")?.textContent])))
  assert.deepEqual([...highlights.keys()],pickupIds)
  for(const result of highlights.values())assert(result&&result.includes("→"))
  await staticPage.goto(browserFile("patches/techniques.html"))
  const leadsByLesson=await staticPage.locator(".technique-row").evaluateAll((rows:HTMLElement[])=>rows.map(row=>({
    lesson:row.dataset.lead,href:row.querySelector("h2 a")?.getAttribute("href"),
    result:row.querySelector("h2 + .patch-result")?.textContent
  })))
  assert.equal(leadsByLesson.length,Object.keys(directory.lesson_kits).length)
  for(const {lesson,href,result} of leadsByLesson){
    const id=directory.lesson_kits[lesson]
    assert.equal(href,id+".html")
    assert.equal(result,highlights.get(id))
  }
  await staticPage.goto(browserFile("index.html"))
  for(const lead of leads.split(", ")){
    await staticPage.locator(lead).click()
    assert(await staticPage.locator("article table").first().isVisible())
    if(lead.startsWith(".dns-")){
      await staticPage.locator('a[href="../linux.html#results"]').click()
      assert(await staticPage.locator('#results [download="ten_changes.zip"]').isVisible())
    }else{
      await staticPage.locator('a[href="../patches/hiredis.html"]').click()
      assert(await staticPage.locator('a[href="hiredis-contribute.md"]').isVisible())
    }
    await staticPage.goto(browserFile("index.html"))
  }
  await staticPage.locator(".go-puzzle").click()
  await staticPage.locator("#result summary").click()
  assert.deepEqual(await staticPage.locator("#result strong").allTextContents(),["AB","AC"])
  await staticPage.goto(browserFile("walkthrough.html"))
  assert(await staticPage.locator("video[controls]").isVisible())
  assert(await staticPage.locator("#steps").isVisible())
  assert(!await staticPage.locator(".tourplayer button").isVisible())
  const evidence=new Map<string,string[]>()
  for(const k of projects){
    await staticPage.goto(browserFile("patches/"+k.id+".html"))
    assert.equal(await staticPage.locator("h1").textContent(),k.title)
    assert.equal(await staticPage.locator("h1 + .patch-result").textContent(),highlights.get(k.id))
    assert.equal(await staticPage.locator("tbody tr").count(),k.summary.length)
    evidence.set(k.id,await staticPage.locator(".measurements tbody tr").allTextContents())
    for(const [i,series] of k.summary.entries()){
      const cell=await staticPage.locator(".measurements tbody tr").nth(i).locator("td").last().textContent()
      if(series.method==="paired")assert(cell.includes("Lower in "+series.lower+" / "+series.n))
      else assert(!cell.includes("Lower in"))
    }
    assert((await staticPage.locator("article").textContent()).includes(k.sha256))
    assert.equal(await staticPage.locator(".buttons a").first().getAttribute("href"),"../index.html#pickup/"+k.id)
    assert.equal(await staticPage.locator("a[download]").first().getAttribute("href"),"../downloads/pickup_"+k.id+".zip")
    for(const width of [320,1024]){
      await staticPage.setViewportSize({width,height:800})
      assert.equal(await staticPage.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth),0)
      if(width===320)assert.equal(await staticPage.locator(".observations").evaluate((e:HTMLElement)=>e.scrollWidth-e.clientWidth),0)
    }
  }
  await noScript.close()
  await jump("home")
  assert.equal(await page.title(),homeTitle,"returning from a subpage preserves the homepage title")
  await $("#browse-patches").click()
  await $(".kitlist").waitFor()
  assert.equal(await $(".kitrow").count(),projects.length)
  assert.deepEqual(await $(".kitrow h2 + .patch-result").allTextContents(),[...highlights.values()])
  assert.equal(await $(".kitcontrols a").getAttribute("href"),"downloads/patch_kits.zip")
  assert((await $(".kit-digest").textContent()).includes(directory.collection.sha256))
  for(const language of new Set<string>(projects.map((k:any)=>k.language))){
    await $("#kit-language").selectOption(language)
    const shown=projects.filter((k:any)=>k.language===language)
    assert.deepEqual(await $(".kitrow:visible").evaluateAll((links:HTMLAnchorElement[])=>links.map(link=>link.getAttribute("href"))),
      shown.map((k:any)=>"#pickup/"+k.id))
  }
  await $("#kit-language").selectOption("")
  assert.equal(await $(".kitrow:visible").count(),projects.length)
  const catalog=await context.newPage()
  await catalog.goto(browserFile("patches/index.html")+"#track=memory")
  const memoryIds=projects.filter((k:any)=>k.lessons.some((t:string)=>t.startsWith("memory/"))).map((k:any)=>k.id)
  assert.deepEqual(await catalog.locator(".kitrow:visible").evaluateAll((a:HTMLAnchorElement[])=>a.map(x=>x.getAttribute("href"))),
    memoryIds.map((id:string)=>id+".html"))
  await catalog.locator("#kit-clear").click()
  assert.equal(await catalog.locator(".kitrow:visible").count(),projects.length)
  await catalog.close()
  await $("#kit-track").selectOption("memory")
  assert.equal(await $(".kitrow:visible").count(),memoryIds.length)
  await $("#kit-route").selectOption("patch")
  await $("#kit-language").selectOption("JavaScript")
  await $("#kit-search").fill("unregistering callbacks")
  assert.equal(await $(".kitrow:visible").getAttribute("href"),"#pickup/abort-cleanup")
  assert((await $("#kit-total").textContent()).startsWith("1 of "))
  await page.reload()
  assert.equal(await $(".kitrow:visible").getAttribute("href"),"#pickup/abort-cleanup")
  await $("#kit-search").fill("no-such-library-xyz")
  assert.equal(await $(".kitrow:visible").count(),0)
  assert(await $(".kitempty").isVisible())
  await $("#kit-clear").click()
  assert.equal(await $(".kitrow:visible").count(),projects.length)
  await grab('[data-get="pickups.json"]',"pickups.json")
  assert.equal(await grab("[data-suggest]","suggestion.md",false),fs.readFileSync(path.join(root,"suggestion.md"),"utf8"))
  // An offline page may lack clipboard access. Verify both outcomes without touching the user's clipboard.
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:undefined}))
  await $(".kitrow").first().click()
  const action="[data-agent-copy]",active=".agent-preview textarea:not([hidden])"
  const choose=(mode:string)=>$('.agent-modes input[value="'+mode+'"]').check()
  const selected=async()=>{
    await $(action).click()
    await $(active).waitFor()
    assert(await $(active).evaluate((node:HTMLTextAreaElement)=>node===document.activeElement&&node.selectionStart===0&&node.selectionEnd===node.value.length))
    return $(active).inputValue()
  }
  const instructions=await selected()
  assert(instructions.includes(projects[0].sha256))
  const manualStart=(await $(".contribution-start code").innerText()).split("\n").find((s:string)=>s.includes("take.py start "))
  assert(manualStart?.endsWith(" ../work --current")&&instructions.includes(manualStart),"The manual and agent routes must test the same revision in the workspace used by the next step")
  await choose("explain")
  assert(!(await selected()).includes(projects[0].sha256))
  await jump("home")
  const first=await selected()
  assert(first.includes("pickup_hiredis.zip")&&!first.includes("file:"))
  assert(first.includes("11 → 1 allocator calls")&&first.includes("160 → 288 bytes"))
  if(!origin)assert(first.includes("docs/downloads/"))
  await choose("explain")
  const explain=await selected()
  assert(explain.includes("11 → 1 allocator calls")&&explain.includes("160 → 288 bytes")&&explain.includes("unverified"))
  assert(!explain.includes("take.py")&&!explain.includes(".zip"))
  // A permission dialog can finish after a visitor has changed the task.
  await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
    writeText:()=>new Promise<void>(resolve=>{(window as any).finishCopy=resolve})
  }}))
  await $(action).click()
  await choose("work")
  await page.evaluate(()=>(window as any).finishCopy())
  assert(!await $(action).evaluate((n:HTMLElement)=>n.hasAttribute("data-copied")))
  assert.equal(await $(active).inputValue(),first)
  await page.evaluate(mockClipboard)
  // Model an HTTPS subdirectory offline. A copied prompt must survive outside the browser.
  const hosted=await context.newPage()
  const prefix=origin||"https://example.invalid/projects/speed-trials/"
  if(!origin)await serveFromDisk(hosted,prefix)
  const copyHosted=async (route:string,selector:string)=>{
    await hosted.goto(prefix+"#"+route)
    await hosted.locator(selector).click()
    return hosted.evaluate(()=>(window as any).lastCopy)
  }
  const starter=await copyHosted("home?private=demo-secret",action)
  assert(!starter.includes("demo-secret"))
  const fixture=projects.find((item:any)=>item.id==="hiredis")
  assert(starter.includes(prefix+"downloads/pickup_hiredis.zip")&&starter.includes(fixture.sha256))
  assert(!requests.some(item=>item.startsWith("downloads/")&&item.endsWith(fixture.id+".zip")))
  const contribution=await copyHosted("pickup/hiredis",action)
  assert.equal(starter,contribution)
  assert(contribution.includes(prefix+"downloads/pickup_hiredis.zip")&&contribution.includes(fixture.sha256))
  assert(contribution.includes("take.py start")&&contribution.includes("take.py finish")&&contribution.includes("explicit permission"))
  for(const route of ["tools","library/chi","library/arrowrs"]){
    const text=await copyHosted(route,".scanagent [data-brief]")
    assert(text.includes(prefix+"downloads/toolkit.zip")&&text.includes(directory.toolkit.sha256))
  }
  await hosted.close()
  for(const k of projects){
    await jump("pickup/"+k.id)
    assert.equal(await $("h1").textContent(),k.title)
    assert.equal(await $(".kitintro h1 + .patch-result").textContent(),highlights.get(k.id))
    assert.equal(await $(".measurements tbody tr").count(),k.summary.length)
    assert.deepEqual(await $(".measurements tbody tr").allTextContents(),evidence.get(k.id))
    assert((await $(".disclose").textContent()).includes(k.disclosure))
    if(k.probe){
      assert((await $(".count-command").innerText()).includes("probe.py ../work ../counts"))
      assert((await $(".kitmain").innerText()).includes("--evidence ../counts/measured.json"))
    }
    const file="pickup_"+k.id+".zip"
    await grab('[data-get="'+file+'"]',file)
    assert.equal(digest(path.join(scratch,file)),k.sha256)
    await $(action).click()
    const local=await page.evaluate(()=>(window as any).lastCopy)
    assert(local.includes("take.py start")&&local.includes("take.py finish")&&local.includes(k.sha256)&&!local.includes("file:"))
    assert(local.includes(k.repo)&&local.includes(k.base)&&local.includes(file)&&local.includes("Stop on mismatch"))
    if(k.probe)assert(local.includes("probe.py ../work ../counts")&&local.includes("measured.json"))
    assert(local.includes("Do not benchmark")&&local.includes("Stop for my review")&&local.includes(k.next))
    assert((await $(".agent-status").textContent()).includes("Copied"))
    await $(".agent-preview summary").click()
    assert.equal(await $(active).inputValue(),local)
    assert.equal(await grab(".agent-save","contribute_"+k.id+".md",false),local)
    await choose("explain")
    assert(await $('.handoff-path[data-path=explain]').isVisible())
    assert(!await $('#kit-draft').isVisible())
    assert(!(await $(".agent-status").textContent()).includes("Copied"))
    assert(!await $(".agent-file").isVisible())
    await $(action).click()
    const text=await page.evaluate(()=>(window as any).lastCopy)
    const facts=k.agent.split("\n## Review scope")[0].trim()
    assert(text.includes(facts)&&local.includes(facts)&&text.includes("Do not open links")&&!text.includes("file:"))
    assert(!text.includes("take.py")&&!text.includes(file)&&!text.includes(k.sha256))
    assert.equal(await grab(".agent-save","review_"+k.id+".md",false),text)
    await choose("maintain")
    assert(await $('.handoff-path[data-path=maintain]').isVisible())
    assert(!await $('.comparebox').isVisible())
    assert((await $('.kitmain').innerText()).includes('--revision FULL_COMMIT_SHA'))
    assert(!(await $('.kitmain').innerText()).includes('take.py finish'))
    await $(action).click()
    const owner=await page.evaluate(()=>(window as any).lastCopy)
    assert(owner.includes(k.repo)&&owner.includes(k.base)&&owner.includes(k.sha256)&&owner.includes(file))
    assert(owner.includes("--source <local-checkout> --revision <full-commit>")&&!owner.includes("start ../work --current"))
    assert(owner.includes("decline")&&owner.includes("read-only")&&owner.includes("No PR")&&!owner.includes("file:"))
    assert.equal(await grab(".agent-save","evaluate_"+k.id+".md",false),owner)
    if(k.path==="patch"||k.id==="dns"){
      assert.equal(await $(".comparebox a").first().getAttribute("href"),k.id==="dns"?
        "https://codeberg.org/miekg/dns/issues":"https://github.com/"+k.repo+"/fork")
    }else{
      assert.equal(await $(".comparebox").count(),0)
      assert.equal(await $("#fork-owner").count(),0)
    }
    await choose("work")
    assert(await $('.handoff-path[data-path=work]').isVisible())
    assert.equal(await $('.comparebox').isVisible(),k.path==="patch"||k.id==="dns")
    assert.equal(await $(active).inputValue(),local)
    const svg=await grab("#kit-svg",k.id+"_archive.svg",!!origin)
    assert(svg.includes(k.repo)&&svg.includes("Archived observations")&&svg.includes(k.base.slice(0,12)))
    await grab("#kit-png",k.id+"_archive.png",false)
    const png=fs.readFileSync(path.join(scratch,k.id+"_archive.png"))
    assert(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))
    assert.equal(png.readUInt32BE(16),1120)
    const src=path.join(root,"pickups",k.id)
    for(const {patch} of read("pickups/"+k.id+"/study.json").steps){
      const btn=$('[data-patch="'+patch+'"]')
      if(!await btn.isVisible())await btn.locator("..").locator("summary").click()
      assert.equal(await grab('[data-patch="'+patch+'"]',patch,false),fs.readFileSync(path.join(src,patch),"utf8"))
    }
    assert.equal(await grab("#kit-csv",k.id+"_samples.csv",false),fs.readFileSync(path.join(src,"samples.csv"),"utf8"))
    const proposal=await grab("#kit-draft",k.id+"_proposal.md",false)
    assert(proposal.includes(k.base))
    if(k.path==="local"||k.repo==="msiemens/tinydb"){
      assert(proposal.includes("Do not submit generated text")&&!proposal.includes("Proposed approach"))
    }else assert(proposal.includes("Competing cost")&&proposal.includes("AI assistance"))
    if(k.path!=="patch"&&k.id!=="dns")continue
    await $(".comparebox summary").click()
    if(k.id==="dns"){
      assert((await $(".comparebox").innerText()).includes("Codeberg"))
      assert.equal(await $("#fork-owner").count(),0)
      assert.equal(await $('a[href^="https://github.com/miekg/dns/compare"]').count(),0)
      continue
    }
    await $("#fork-owner").fill("demo-user")
    await $("#fork-branch").fill("test/topic.1")
    assert.equal(await $("#compare-link a").count(),0)
    await $("#fork-ready").check()
    const link=new URL(await $("#compare-link a").getAttribute("href"))
    assert.equal(link.origin,"https://github.com")
    assert.equal(link.pathname,"/"+k.repo+"/compare/"+k.branch+"...demo-user:test/topic.1")
    assert.equal(link.searchParams.get("title"),k.title)
    assert.deepEqual([...link.searchParams.keys()],["quick_pull","title"])
    for(const bad of ["../other","x?title=override","branch#url","a.lock/b","a//b","--orphan","x:<img>"]){
      await $("#fork-branch").fill(bad)
      assert.equal(await $("#compare-link a").count(),0)
    }
    await $("#fork-branch").fill("trial-"+k.id)
    for(const owner of ["bad@owner",k.repo.split("/")[0].toUpperCase(),"bad.example/evil"]){
      await $("#fork-owner").fill(owner)
      assert.equal(await $("#compare-link a").count(),0)
    }
  }
  await jump("pickup/unknown")
  assert.equal(await $(".kitrow").count(),projects.length)
  await jump("libraries")
  assert.equal(await $(".dirrow").count(),all.length)
  await $('[data-scope="patch"]').click()
  // Ranked scanner libraries and handoff kits have independent scopes.
  assert.equal(await $(".dirrow").count(),all.filter((l:any)=>pickupIds.includes(l.id)).length)
  await $("#lib-clear").click()
  assert.deepEqual(JSON.parse(await grab('[data-get="library_index.json"]',"library_index.json")),indexed)
  await $("#lib-language").selectOption("Go")
  await $("#go-order").click()
  const go=all.filter((l:any)=>l.go).sort((a:any,b:any)=>b.go.modules-a.go.modules)
  assert.deepEqual(await $(".libname strong").allTextContents(),go.map((l:any)=>l.name))
  assert((await $(".libscore").first().textContent()).includes("modules"))
  await $("#lib-clear").click()
  await $("#lib-try").selectOption("gpu_transfer")
  await $("#lib-platform").selectOption("CUDA")
  assert.deepEqual(await $(".libname strong").allTextContents(),["Faiss"])
  await $(".liblink").click()
  await $("#make-plan").waitFor()
  assert.equal(await $("h1").textContent(),"Faiss")
  assert.equal(await $(".unscored h2").textContent(),"Unrated")
  await $(".backlink").click()
  assert.equal(await $("#lib-platform").inputValue(),"CUDA")
  await $("#lib-clear").click()
  await $("#lib-uses").selectOption("simd")
  await $("#lib-try").selectOption("cpu_copy")
  assert((await $(".libname strong").allTextContents()).includes("GNU libc"))
  await $("#lib-search").fill("<b>no such library</b>")
  assert.equal(await $(".dirrow").count(),0)
  await $("#show-all").click()
  await $("#lib-sort").selectOption("observations")
  assert.deepEqual((await $(".libname strong").allTextContents()).slice(0,4),
    all.filter((l:any)=>l.score).sort((a:any,b:any)=>b.score.data_only-a.score.data_only||a.name.localeCompare(b.name,"en")).slice(0,4).map((l:any)=>l.name))
  await $("#lib-clear").click()
  await $('[data-queue="chi"]').click()
  await page.reload()
  await $('[data-scope="queue"]').click()
  assert.equal(await $(".libname strong").textContent(),"chi")
  const queue=JSON.parse(await grab("#export-queue","scan_queue.json",false))
  assert.deepEqual(queue.libraries.map((l:any)=>l.id),["chi"])
  await $(".liblink").click()
  await $("#make-plan").waitFor()
  await $('[data-queue="chi"]').click()
  assert.equal(await $('[data-queue="chi"]').getAttribute("aria-pressed"),"false")
  await $("#make-plan").click()
  assert.equal(await $("#subject").inputValue(),"cpu_copy")
  assert.equal(await $('[name="project"]').inputValue(),"chi")
  assert.equal(await $('[name="revision"]').inputValue(),"")
  await $('[name="revision"]').fill("verified-source")
  const libraryCase=JSON.parse(await grab('[value="case"]',"case.json",false))
  assert.equal(libraryCase.workloads[1].label,all.find((l:any)=>l.id==="chi").test.guard)
  const plan=await grab('[value="plan"]',"experiment.md",false)
  assert(plan.includes("confirmed free window")&&plan.includes("logical bytes copied"))
  await jump("libraries?tab=queue")
  const restore=async (payload:any,expected:string)=>{
    await $("#queue-file").setInputFiles({name:"saved.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(payload))})
    await page.waitForFunction((prefix:string)=>document.querySelector("#status")?.textContent?.startsWith(prefix),expected)
  }
  await restore({libraries:[{id:"zlib"}]},"Choose a Speed Trials queue")
  assert.equal(await $(".libname").count(),0)
  const foreign=copy(queue)
  foreign.libraries[0].name="<b>different name</b>"
  foreign.libraries.push({id:"retired"})
  await restore(foreign,"Restored 1 new entries. 1 unknown")
  assert.deepEqual(await $(".libname strong").allTextContents(),["chi"])
  await restore(queue,"Restored 0 new entries.")
  assert.equal(await $(".libname").count(),1)
  await $('[data-queue="chi"]').click()
  await jump("impact")
  await $("#example-lib").selectOption("chi")
  assert((await $("#worked").textContent()).includes("known importing modules"))
  await $("#example-lib").selectOption("zlib")
  assert((await $("#worked").textContent()).includes("Survey presence"))
  await jump("estimate")
  assert.equal(await $("#est-number").count(),0)
  await $("#est-example").click()
  assert.equal(await $("#est-number").textContent(),"1.2")
  await $("#est-adopt").fill("0")
  assert.equal(await $("#est-number").textContent(),"0")
  await $("#est-cut").fill("101")
  assert.equal(await $("#est-number").count(),0)
  await $("#est-clear").click()
  assert.equal(await $("#est-cpu").inputValue(),"")
  await jump("gpu")
  assert((await $(".disclose").textContent()).includes("busy Mac"))
  await $("#gpu-width").selectOption("128")
  await $("#gpu-batch").selectOption("32")
  await $("#gpu-run").selectOption("Replay6493519")
  assert.equal(await $("#gpu-view tbody tr").count(),4)
  assert.equal(await $("tr.picked td").nth(0).textContent(),"Replay")
  assert.equal(await $("tr.picked td").nth(1).textContent(),"6493519")
  assert.equal(await $(".series").count(),3)
  await grab('[data-get="gpu_offload.zip"]',"gpu_offload.zip")
  for(const entry of all){
   await jump("library/"+entry.id)
   assert.equal(await $("h1").textContent(),entry.name)
   assert.equal(await $(".references a").first().getAttribute("href"),entry.evidence.url)
   assert.equal(await $(".brief dd").first().textContent(),entry.test.primary)
   const prompt=await $(".scanagent textarea").inputValue()
   assert(prompt.startsWith(directory.scan_briefs[entry.id])&&prompt.includes("toolkit.zip")&&prompt.includes(directory.toolkit.sha256))
   assert(!prompt.includes("file:///"))
   assert.equal(await $(".kitreference a").count(),pickupIds.includes(entry.id)?1:0)
   assert.equal(await $(".basishead").count(),entry.score?1:0)
   if(entry.score)assert((await $(".basishead strong").textContent()).startsWith(""+entry.score.total))
  }
  for (const note of read("docs/feed.json").items){
   const id=note.id.split("/")[1]
   await jump("read/"+id)
   assert.equal(await $("article h1").textContent(),note.title)
   await $(".note-agent [data-brief]").click()
   const explanation=await page.evaluate(()=>(window as any).lastCopy)
   assert(explanation.includes(note.title)&&explanation.includes(note.content_text)&&explanation.includes("Do not open links"))
   assert(!explanation.includes("take.py")&&!explanation.includes("file:"))
   if(id==="decode")assert((await $(".note-agent a").textContent()).includes("separate"))
   if(id!=="url-encode")await grab("article button[data-get]",id+".json")
   await page.goto(browserFile("notes/"+id+".html"))
   assert.equal(await $("article h1").textContent(),note.title)
   assert.equal(await $('article a[href*="#read/"]').getAttribute("href"),"../index.html#read/"+id)
  }
  await jump("tools")
  await grab('[data-get="toolkit.zip"]',"toolkit.zip")
  const ownBrief=await grab("[data-brief-file]","scan_project.md",false)
  assert(ownBrief.startsWith(directory.own_scan)&&ownBrief.includes(directory.toolkit.sha256))
  assert.equal(await $(".topic").count(),read("source/catalog.json").length)
  await $("#tech").fill("reclamation")
  assert.equal(await $(".topic").count(),1)
  await $(".topic summary").first().click()
  await $(".topic button").first().click()
  assert.equal(await $("#subject").inputValue(),"atomics")
  await $("#example").click()
  await $("#add").click()
  await $('input[name="label3"]').fill("Zero fields")
  await $('input[name="test"]').fill("another contributor")
  const draft=JSON.parse(await grab('[value="case"]',"case.json",false))
  assert.equal(draft.workloads[3].label,"Zero fields")
  assert.equal(draft.credit.test,"another contributor")
  assert((await grab('[value="plan"]',"experiment.md",false)).includes("Zero fields"))
  await $("#remove").click()
  await $('input[name="id1"]').fill("set")
  await $('[value="case"]').click()
  assert((await $("#errors").textContent()).includes("unique"))
  await jump("tools/code")
  await grab('[data-get="starter.zip"]',"starter.zip")
  await jump("play")
  for(const p of read("source/puzzles.json")){
   await jump("play/"+p.id)
   await $('[data-pick="'+p.correct+'"]').click()
   assert.equal(await $("#outcome").textContent(),p.reveal)
  }
  await page.reload()
  assert((await $(".strip").textContent()).includes("6 / 6 correct"))
  await $("#reset").click()
  await page.waitForTimeout(100)
  assert.equal(await $(".answer").count(),3)
  await jump("runs")
  for(const g of ["go","game","pilot"]){
   await $('[data-group="'+g+'"]').click()
   const n=await $(".entry").count()
   assert.equal(n,g==="go"?4:6)
   for(let i=0;i<n;i++){
    await $(".entry").nth(i).click()
    assert((await $("#detail .tag").textContent())?.length)
    assert.equal(await $("#detail .tablewrap").count(),2)
   }
  }
  const file=read("checks/rehearsal/encode_761823.json")
  const upload=async (x:any)=>{
    await $("#files").setInputFiles({name:"local.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(x))})
    await page.waitForTimeout(120)
  }
  const bad=copy(file)
  bad.rows[0].candidate.check="wrong-output"
  await upload(bad)
  assert((await $("#importerror").textContent()).includes("mismatched"))
  const missing=copy(file);missing.rows.pop()
  await upload(missing)
  assert((await $("#importerror").textContent()).includes("complete"))
  const data=copy(file)
  data.label="<b>Plain text label</b>"
  await upload(data)
  assert.equal(await $("#detail h2 b").count(),0)
  assert.equal(await $("#detail h2").textContent(),data.label)
  assert.equal(await $("#detail .tag").textContent(),"Meets brief")
  await upload(data)
  assert((await $("#importerror").textContent()).includes("already open"))
  assert.deepEqual(JSON.parse(await grab("#raw","run_761823.json",false)),data)
  await $("#extend").click()
  assert((await $('[name="prior"]').inputValue()).includes(data.binaries.candidate))
  await jump("runs")
  await upload(read("checks/rehearsal/http_761823.json"))
  assert.equal(await $("#detail .tag").textContent(),"Inconclusive")
  let viewports=0
  for(const width of [320,390,674,768,1024,1440]){
   await page.setViewportSize({width,height:840})
   for(const route of ["home","tools","tools/create","tools/code","runs","play","read/url-encode","methods","libraries","libraries?language=Go&sort=go","library/arrowrs","library/protobufgo","library/openblas","impact","estimate","gpu","technique/cpu_copy","pickups",...pickupIds.map((id:string)=>"pickup/"+id)]){
     await jump(route)
     viewports++
     if(route.startsWith("pickup/"))await page.evaluate(()=>{for(const d of document.querySelectorAll("details"))d.open=true})
     assert.equal(await $("h1").count(),1,route)
     if(route==="home"){
       assert(await $(action).isVisible())
       // The primary contribution action must fit on the first screen.
       assert(await $(".highlight .primary").evaluate((b:HTMLElement)=>b.getBoundingClientRect().bottom<=innerHeight))
       assert(await $(".go-puzzle img").evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0))
     }
     if(route==="pickups"){
       assert(await $('.kithead a[href="patches/techniques.html"]').isVisible())
       assert(await $("#kit-clear").isVisible())
     }
     if(route.startsWith("pickup/"))assert(await $('.agent-modes input[value="explain"] + span').isVisible(),route)
     const spill=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)
     if(spill>0)problems.push(width+"px "+route+" overflow "+spill)
     if(width<600&&route.startsWith("pickup/")){
       assert.equal(await $(".observations").evaluate((e:HTMLElement)=>e.scrollWidth-e.clientWidth),0)
     }
     if(route==="libraries" && width<690){
       assert(!(await $("#lib-choices").isVisible()))
       await $("#refine").click()
       assert(await $("#lib-choices").isVisible())
       await $("#lib-language").selectOption("Rust")
       assert((await $(".dirrow").count())>0)
       await $("#refine").click()
       await $("#lib-clear").click()
     }
   }
  }
  assert.deepEqual(problems,[])
  console.log("Passed offline. Walkthrough playback and seek, all "+all.length+" library pages, "+projects.length+" patch kits and static pages, briefs, comparisons, filters, queue, plans, score model, estimator, GPU data, articles, downloads, puzzles, run viewer, invalid imports and "+(viewports+2+2*projects.length)+" viewport checks.")
  await context.close()
 }finally{ await driver.close(); fs.rmSync(scratch,{recursive:true,force:true}) }
}
main().catch((error:Error)=>{console.error(error,problems);process.exitCode=1})
