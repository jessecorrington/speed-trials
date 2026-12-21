// Test trusted, locally generated review folders without sending any data off the machine.
// Run with Node 24+ and playwright-core. Use --webkit to exercise a second browser.
const {chromium,webkit}=require("playwright-core")
const fs=require("node:fs")
const path=require("node:path")
const {pathToFileURL}=require("node:url")
const assert=require("node:assert/strict")
const args=process.argv.slice(2)
const useWebKit=args.includes("--webkit")
const folders=args.filter(s=>s!=="--webkit")
async function main(){
  if(!folders.length)throw new Error("Supply at least one trusted local archive or contribution review directory")
  const browser=useWebKit?await webkit.launch({headless:true}):
    await chromium.launch({headless:true,chromiumSandbox:true,executablePath:process.env.CHROME||"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      args:["--no-first-run","--disable-background-networking","--disable-component-update","--disable-sync","--host-resolver-rules=MAP * ~NOTFOUND"]})
  try{
    const problems:string[]=[]
    const context=await browser.newContext({offline:true,serviceWorkers:"block",acceptDownloads:true})
    await context.route(/^https?:/,async(route:any)=>{problems.push("unexpected network request");await route.abort()})
    const page=await context.newPage()
    page.setDefaultTimeout(8000)
    page.on("pageerror",(e:Error)=>problems.push(e.message))
    page.on("console",(m:any)=>{if(m.type()==="error")problems.push(m.text().slice(0,180))})
    await page.addInitScript(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{
      writeText:async(s:string)=>{(window as any).copied=s}
    }}))
    for(const dir of folders){
      const read=(file:string)=>fs.readFileSync(path.join(dir,file),"utf8")
      const meta=JSON.parse(read("stats.json"))
      const local=meta.source==="contributor"
      assert(local||meta.source==="archive","Unrecognized report type")
      await page.goto(pathToFileURL(path.resolve(dir,"preview.html")).href)
      const get=(s:string)=>page.locator(s)
      await get("#plot").evaluate((el:HTMLImageElement)=>el.decode())
      const uri=await get("#plot").getAttribute("src")
      assert.equal(Buffer.from(uri.split(",")[1],"base64").toString("utf8"),read("chart.svg"))
      const file=local?"draft.md":"archive.md"
      await get("#copy").click()
      assert.equal(await page.evaluate(()=>(window as any).copied),read(file))
      assert.equal(await get("#copy-resume").count(),local?1:0)
      if(local){
        await get("#copy-resume").click()
        const prompt=await page.evaluate(()=>(window as any).copied)
        assert.equal(prompt,read("resume.md"))
        assert(prompt.includes(meta.comparison.candidate_tree)&&prompt.includes(meta.revision))
      }
      const [save]=await Promise.all([page.waitForEvent("download"),get("#png").click()])
      assert.equal(save.suggestedFilename(),"chart.png")
      const png=fs.readFileSync(await save.path())
      assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a")
      const size=await get("#plot").evaluate((el:HTMLImageElement)=>[el.naturalWidth,el.naturalHeight])
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],size)
      await save.delete()
      // Clipboard permission may be unavailable on a local file. The user must still get selectable text.
      await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:undefined}))
      await get(local?"#copy-resume":"#copy").click()
      const selected=await page.evaluate(()=>{
        const el=document.activeElement as HTMLTextAreaElement
        return el.tagName==="TEXTAREA"?el.value.slice(el.selectionStart,el.selectionEnd):null
      })
      assert.equal(selected,read(local?"resume.md":file))
      for(const width of [320,390,1280]){
        await page.setViewportSize({width,height:840})
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0)
      }
      assert.deepEqual(problems,[])
      console.log((useWebKit?"WebKit":"Chrome")+" · "+meta.repo+" · "+meta.source+" · Markdown, PNG, clipboard fallback and layout OK")
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
