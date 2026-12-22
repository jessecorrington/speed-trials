// Headless handbook rehearsal. All requested URLs must map to generated files.
const {chromium,webkit}=require("playwright-core")
const fs=require("node:fs")
const path=require("node:path")
const assert=require("node:assert/strict")
const {pathToFileURL}=require("node:url")
const root=path.resolve(__dirname,"..")
const docs=path.resolve(process.argv[2]==="--preview"?process.argv[3]:path.join(root,"docs"))
const browserName=process.argv.includes("--webkit")?"WebKit":"Chrome"
const url=JSON.parse(fs.readFileSync(path.join(docs,"feed.json"),"utf8")).home_page_url
const base=url||pathToFileURL(docs+"/").href
const pages=JSON.parse(fs.readFileSync(path.join(root,"source/catalog.json"),"utf8"))
const issues:string[]=[]
const addr=(part:string)=>new URL(part,base).href
async function check(){
  const browser=browserName==="WebKit"?await webkit.launch({headless:true}):
    await chromium.launch({headless:true,chromiumSandbox:true,executablePath:process.env.CHROME||"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      args:["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--host-resolver-rules=MAP * ~NOTFOUND"]})
  let layouts=0
  try{
    async function profile(scripts=true){
      const c=await browser.newContext({offline:true,serviceWorkers:"block",javaScriptEnabled:scripts,reducedMotion:"reduce",viewport:{width:1280,height:950}})
      await c.route(/^https?:/,async(route:any)=>{
        const u=new URL(route.request().url())
        const rel=u.href.slice(base.length).split(/[?#]/)[0]
        if(!url||!u.href.startsWith(base)||!/^([a-z0-9_-]+\/)*[a-z0-9_-]+\.[a-z0-9]+$/.test(rel)){
          issues.push("External request "+u.href.slice(0,120))
          return route.abort()
        }
        return route.fulfill({path:path.join(docs,rel)})
      })
      const page=await c.newPage()
      page.on("pageerror",(err:Error)=>issues.push(err.message))
      page.on("console",(msg:any)=>{if(msg.type()==="error")issues.push(msg.text().slice(0,280))})
      page.setDefaultTimeout(5000)
      return page
    }
    const p=await profile()
    await p.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
      writeText:async(text:string)=>{(window as any).promptText=text}
    }}))
    const get=(s:string)=>p.locator(s)
    const visit=async(part:string)=>{
      await p.goto(addr(part),{waitUntil:"load"})
      if(part.includes("#"))await p.waitForFunction((s:string)=>document.getElementById("main")?.dataset.view===s,part.split("#")[1].split("?")[0])
    }
    const layout=async(w:number)=>{
      await p.setViewportSize({width:w,height:920})
      const overflow=await p.evaluate(()=>{
        const nodes=Array.from(document.querySelectorAll<HTMLElement>(".book,.console,.lab-controls,.model-result,.lab-stats div,.device-input,.instrument-top,.plate,.pin-pair figure,.lesson-details>div,.self-test,.book-ends,#nav,.top"))
        const bad=nodes.filter(n=>n.scrollWidth-n.clientWidth>2).map(n=>n.className||n.tagName)
        if(document.documentElement.scrollWidth>window.innerWidth)bad.push("page")
        return bad
      })
      assert.deepEqual(overflow,[],p.url()+" at "+w+" · "+overflow.join(","))
      layouts++
    }
    async function exerciseModel(){
      return p.evaluate(()=>{
        const g=(window as any).Guide
        const l=g.lessons[document.querySelector<HTMLElement>("[data-model]")!.dataset.model!]
        const bad:string[]=[]
        const get=(s:string)=>document.querySelector<HTMLElement>(s)!
        for(const param of get(".console").querySelectorAll<HTMLInputElement|HTMLSelectElement>("[data-input]")){
          const value=Number(param.value)
          const val=param.tagName==="SELECT"?(value===0?1:0):Number((param as HTMLInputElement).min)===value?Number((param as HTMLInputElement).max):Number((param as HTMLInputElement).min)
          param.value=String(val)
          param.dispatchEvent(new Event("input",{bubbles:true}))
          if(!(get("[data-state]") as HTMLAnchorElement).href.includes("inputs="))bad.push("setup")
        }
        for(const key of ["value","edge"]){
          get(key==="value"?"[data-reset]":"[data-edge]").click()
          const values=l.knobs.map((q:any)=>q[key])
          if(!get("[data-state]").getAttribute("href")!.includes("inputs="+values.join(",")))bad.push("preset")
          const seek=get("[data-seek]") as HTMLInputElement
          const total=Number(seek.max)
          for(const step of (g.memoryBook?Array.from({length:total},(_,i)=>i+1):[1,Math.ceil(total/2),total])){
            seek.value=String(step)
            seek.dispatchEvent(new Event("input"))
            const f=l.draw(values,step)
            if(get(".lab-caption").textContent!==f.caption||get(".lab-math p").textContent!==f.math)bad.push("step "+step)
            if(get(".lab-art svg").getAttribute("aria-label")!==f.caption)bad.push("alt text")
            const words=Array.from(get(".lab-art svg").querySelectorAll("text")).map(t=>({b:t.getBBox(),s:t.textContent}))
            for(const [i,a] of words.entries()){
              if(a.b.x<-.1||a.b.x+a.b.width>660.1||a.b.y<-.1||a.b.y+a.b.height>300.1)bad.push("outside · "+a.s)
              for(const b of words.slice(i+1)){
                const overlap=(d:"x"|"y",w:"width"|"height")=>Math.min(a.b[d]+a.b[w],b.b[d]+b.b[w])-Math.max(a.b[d],b.b[d])
                if(overlap("x","width")>2&&overlap("y","height")>4)bad.push(a.s+" over "+b.s)
              }
            }
          }
          if(!(get("[data-next]") as HTMLButtonElement).disabled)bad.push("last")
        }
        get("[data-choice='2']").click()
        if(!get("[data-answer]").textContent?.startsWith("Try again"))bad.push("wrong answer")
        get("[data-choice='1']").click()
        if(!get("[data-answer]").textContent?.startsWith("Correct"))bad.push("right answer")
        return bad
      })
    }
    if(process.argv.includes("--scan")){
      await require("./scan_browser.ts").checkScan({p,get,profile,layout,docs,addr,issues,url,browserName})
      return
    }
    if(process.argv.includes("--project")){
      await require("./project_browser.ts").checkProject({p,get,profile,layout,docs,addr,issues,url,browserName})
      return
    }
    if(process.argv.includes("--memory")){
      await require("./memory_browser.ts").checkMemory({p,get,profile,layout,exerciseModel,docs,addr,issues,url,browserName})
      return
    }
    const staticPage=await profile(false)
    await staticPage.goto(addr("learn/index.html"))
    assert.equal(await staticPage.locator("[data-lesson]").count(),pages.length)
    await staticPage.goto(addr("learn/gpu_transfer.html"))
    assert(await staticPage.locator(".lab-art svg").isVisible())
    assert(await staticPage.locator(".lab-math").isVisible())
    await staticPage.locator(".self-test summary").click()
    assert(await staticPage.locator(".self-test details p").isVisible())
    await staticPage.close()
    await visit("index.html#learn")
    for(const w of [320,360,390,535,616,700,768,816,920,921,960,1024,1200,1440])await layout(w)
    assert.equal(await get("[data-lesson]").count(),pages.length)
    await get("[data-search]").fill("GPU upload")
    assert(await get("[data-lesson=gpu_transfer]").isVisible())
    await get("[data-search]").fill("no-such-section")
    assert.equal(await get("[data-lesson]:visible").count(),0)
    await get("[data-search]").fill("")
    await get("[data-lesson=gpu_transfer]").click()
    await get("[data-model=gpu_transfer]").waitFor()
    await get("[data-next]").focus()
    await p.keyboard.press("Enter")
    assert.equal(await get("[data-seek]").inputValue(),"2")
    await get("[data-play]").click()
    await p.waitForFunction(()=>document.querySelector<HTMLInputElement>("[data-seek]")!.value==="3")
    await get("[data-play]").click()
    await get("[data-choice='1']").click()
    await get(".book-bar a").click()
    await get("[data-lesson=gpu_transfer].solved").waitFor()
    await get("[data-clear]").click()
    assert.equal(await get(".solved").count(),0)
    await visit("index.html#tools")
    assert.equal(await get(".topic a[href^='#technique/'].primary").count(),pages.length)
    for(const [id,area,title,idea] of pages){
      await visit("learn/"+id+".html")
      const model=get('[data-model="'+id+'"]')
      await model.waitFor()
      assert.equal(await get(".lesson-name").textContent(),title)
      const original=await get(".lab-art svg").innerHTML()
      const originalStats=await get(".lab-stats").textContent()
      for(const width of [320,390,796,1280])await layout(width)
      const problems=await exerciseModel()
      assert.deepEqual(problems,[],id+" · "+problems.join(", "))
      const permalink=await get("[data-state]").getAttribute("href")
      const caption=await get(".lab-caption").textContent()
      await visit("learn/"+permalink)
      assert.equal(await get(".lab-caption").textContent(),caption)
      await get("[data-reset]").click()
      assert.equal(await get(".lab-art svg").innerHTML(),original)
      assert.equal(await get(".lab-stats").textContent(),originalStats)
      await visit("index.html#technique/"+id)
      await get('[data-model="'+id+'"]').waitFor()
      assert.equal(await get(".lab-stats").textContent(),originalStats)
      assert.equal(await get(".lab-art svg").innerHTML(),original)
      if(id==="pointers"){
        await layout(390)
        await get(".lab-zoom").click()
        assert(await get(".lab-art").evaluate((n:HTMLElement)=>n.scrollWidth>n.clientWidth))
        await get(".lab-zoom").click()
        await get("[data-next]").click()
        await get("[data-prompt]").click()
        const copied=await p.evaluate(()=>(window as any).promptText)
        assert(copied.includes("step=2")&&copied.includes("hypothetical")&&copied.includes(idea))
        assert(!copied.includes("file:///")&&!copied.includes("/Users/"))
        await get("#new-tech").click()
        await get("#subject").waitFor()
        assert.equal(await get("#subject").inputValue(),id)
        assert.equal(await get("input[name=goal]").inputValue(),idea)
        assert((await get("input[name=prior]").inputValue()).includes("learn/pointers.html?inputs="))
      }
    }
    await visit("learn/gpu_transfer.html?inputs=5,8,8&step=5")
    assert((await get(".lab-caption").textContent()).includes("existing device copy"))
    const [fig]=await Promise.all([p.waitForEvent("download"),get("[data-save]").click()])
    assert.equal(fig.suggestedFilename(),"speed_trials_gpu_transfer_5.svg")
    const svg=fs.readFileSync(await fig.path(),"utf8")
    assert(svg.includes("Illustrative model")&&svg.includes("existing device copy"))
    await get("[data-pin]").click()
    assert.equal(await get(".pin-pair figure").count(),2)
    await get("#knob-2").focus()
    await p.keyboard.press("Home")
    const compareUrl="learn/gpu_transfer.html?inputs=5,8,1&step=5&compare=5,8,8"
    assert.equal(await get("[data-state]").getAttribute("href"),compareUrl.slice(6))
    await visit(compareUrl)
    for(const w of [320,390,778,800,1120,1440])await layout(w)
    assert.equal(await get(".pin-pair mark").count(),2)
    const result=async()=>get(".pin-pair .lab-stats div+div b").allTextContents()
    assert.deepEqual(await result(),["8.39 MiB","40.39 MiB"])
    await get("[data-swap]").click()
    assert.deepEqual(await result(),["40.39 MiB","8.39 MiB"])
    await get("[data-prompt]").click()
    assert((await p.evaluate(()=>(window as any).promptText)).includes("Pinned comparison"))
    await get("#new-tech").click()
    await get("#subject").waitFor()
    assert((await get("input[name=prior]").inputValue()).includes("&compare=5,8,1"))
    await visit("index.html#technique/allocation?inputs=9,8,1&step=10&compare=6,8,1")
    assert((await get(".pin-pair figcaption").first().textContent()).includes("Step 7 of 7"))
    await get("[data-swap]").click()
    assert.equal(await get("[data-seek]").inputValue(),"7")
    await get("[data-pin]").click()
    assert(!await get(".pinboard").isVisible())
    assert(!String(await get("[data-state]").getAttribute("href")).includes("compare="))
    await visit("learn/gpu_transfer.html?inputs=99999,8,8&step=-10&compare=4,5,10000")
    assert(!await get(".pinboard").isVisible())
    assert.equal(await get("[data-seek]").inputValue(),"1")
    assert.equal(await get("#knob-0").inputValue(),"5")
    await visit("index.html#technique/__proto__")
    assert.equal(await get("[data-lesson]").count(),pages.length)
    assert.deepEqual(issues,[])
    console.log(browserName+" · "+pages.length+" lessons, "+layouts+" layouts, standalone/SPA parity, controls, diagrams, permalinks, self-checks, offline reading, exercise handoff and export passed.")
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e,issues.slice(0,4));process.exitCode=1})
