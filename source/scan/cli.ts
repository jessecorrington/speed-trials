// The kit is a self-contained Node command. Never run code from a target.
namespace ScanCommand {
  declare const require:(name:string)=>any
  declare const __dirname:string
  declare const process:any
  const fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process")
  const crypto=require("node:crypto"),os=require("node:os")
  const usage="node scan.cjs check REPORT.json  |  node scan.cjs scan [--speed|--memory] [id=]LOCAL_FOLDER ...\n"+
    "Reuse an agent's project ID with owner/repo=../checkout. Prefix literal paths containing '=' with ./."
  function check(path:string,c:Scan.Definition){
    const stat=fs.lstatSync(path)
    Scan.expect(stat.isFile()&&stat.size<=Scan.maxBytes,"Give a regular local report file up to 4 MiB.")
    const r=Scan.parse(fs.readFileSync(path,"utf8"),c)
    const leads=Scan.entries(r).length
    console.log(`Valid scan structure · ${r.projects.length} project${r.projects.length===1?"":"s"} · ${leads} lead${leads===1?"":"s"}. Source claims were not checked.`)
  }
  function revision(location:string){
    const env={...process.env,GIT_CONFIG_NOSYSTEM:"1",GIT_CONFIG_GLOBAL:os.devNull,GIT_TERMINAL_PROMPT:"0",GIT_OPTIONAL_LOCKS:"0"}
    for(const key of Object.keys(env))if(key.startsWith("GIT_")&&!["GIT_CONFIG_NOSYSTEM","GIT_CONFIG_GLOBAL","GIT_TERMINAL_PROMPT","GIT_OPTIONAL_LOCKS"].includes(key))delete env[key]
    const git=cp.spawnSync("git",["-c","core.hooksPath="+os.devNull,"-c","core.fsmonitor=false","rev-parse","--verify","HEAD"],
      {cwd:location,env,timeout:5000,encoding:"utf8",windowsHide:true})
    return git.status===0&&/^[0-9a-f]{40,64}$/.test(git.stdout.trim())?
      git.stdout.trim()+" · working files, local edits unknown":"working files · revision unavailable"
  }
  function target(raw:string,c:Scan.Definition){
    const parts=raw.match(/^([A-Za-z0-9][A-Za-z0-9._/-]*)=(.*)$/s)
    const folder=parts?parts[2]:raw
    Scan.expect(folder,"Supply a local folder after the project ID, such as owner/repo=../checkout.")
    const dir=path.resolve(folder)
    const id=parts?parts[1]:path.basename(dir)
    Scan.checkProjectId(id,c)
    // A nested folder can contain '='. Never silently scan a different tree.
    if(parts&&id.includes("/")&&fs.existsSync(raw)){
      throw Error("Ambiguous project argument. Prefix a literal path with ./ or use ID=ABSOLUTE_PATH.")
    }
    return {dir,id}
  }
  type Tool={goal:Scan.Goal,bin:string}
  function prepare(goals:Scan.Goal[],where:string):Tool[]{
    const env={...process.env,GOWORK:"off",GOENV:"off",GOTOOLCHAIN:"local",GOPROXY:"off",
      GOSUMDB:"off",GOFLAGS:"",GOTELEMETRY:"off",CGO_ENABLED:"0",GO111MODULE:"off"}
    return goals.map(goal=>{
      const bin=path.join(where,goal+(process.platform==="win32"?".exe":""))
      const r=cp.spawnSync("go",["build","-o",bin,path.join(__dirname,goal,"scan.go")],
        {cwd:__dirname,env,timeout:180000,encoding:"utf8",windowsHide:true})
      Scan.expect(r.status===0,"Cannot build the bundled "+goal+" checker. Verify the kit, local Go 1.22+ and a writable Go cache. "+(r.stderr||"").slice(0,400))
      return {goal,bin}
    })
  }
  function inspect(input:{dir:string,id:string},tools:Tool[],c:Scan.Definition,limit:number){
    const {dir,id}=input
    const project:Scan.Project={id,status:"blocked",scope:"Local Go syntax review",revision:"unavailable",languages:[],
      examined:[],checks:[],gaps:[],dismissed:[],findings:[]}
    try{
      if(!fs.lstatSync(dir).isDirectory()||fs.realpathSync(dir)===path.parse(fs.realpathSync(dir)).root){
        project.gaps.push("Supply a project folder. Symlink roots, files and filesystem roots are excluded.")
        return project
      }
    }catch{project.gaps.push("Folder missing or inaccessible.");return project}
    project.revision=revision(dir)
    const counts=new Map<string,number>(),snapshots:string[]=[]
    // Save bounded queues per rule. A prolific rule early in a large project
    // should not crowd every other kind of evidence out of a portable report.
    const buckets:Scan.Finding[][][]=[]
    const omitted={speed:0,memory:0}
    for(const {goal,bin} of tools){
      const run=cp.spawnSync(bin,["-json","-snapshot",dir],{cwd:__dirname,encoding:"utf8",timeout:120000,maxBuffer:32*1024*1024,windowsHide:true})
      if(run.status!==0){project.gaps.push(goal+" checker failed or exceeded its time or output limit. Inspect the source and retry this project separately.");continue}
      const result=JSON.parse(run.stdout),leads=result.Leads??[]
      Scan.expect(/^[a-f0-9]{64}$/.test(result.Snapshot),"The "+goal+" checker returned an invalid snapshot.")
      snapshots.push(goal+"="+result.Snapshot)
      project.checks.push(`Go ${goal} · ${result.Files} file${result.Files===1?"":"s"} · ${leads.length} syntax match${leads.length===1?"":"es"} · Input SHA-256 ${result.Snapshot}`)
      if(!result.Files){project.gaps.push("No eligible Go files for "+goal+".");continue}
      project.status="partial"
      project.languages=["Go"]
      // Only map the syntax patterns we actually ran. Neither pass covers the whole catalog.
      const covered=goal==="speed"?["cpu_copy","copies","allocation","algorithm","queues"]:
        ["views","slots","pressure","reserve","buckets","stream","pool_cap","trim","workers"]
      for(const key of covered)project.examined.push(goal+"/"+key)
      omitted[goal]=leads.length
      const rules=new Map<string,Scan.Finding[]>()
      for(const lead of leads){
        const key=goal+"/"+(lead.Topic||lead.Lesson),topic=c.topics.find(t=>t.key===key)
        Scan.expect(topic&&project.examined.includes(key),"Unknown bundled rule for "+key)
        const queue=rules.get(lead.Rule)||[]
        if(queue.length>=limit||!Scan.fileName(lead.File)||lead.File.length>300||Scan.unsafeText.test(lead.File))continue
        rules.set(lead.Rule,queue)
        const match=JSON.stringify([key,lead.File,lead.Rule,lead.Function||""])
        const order=1+(counts.get(match)||0)
        counts.set(match,order)
        const code=crypto.createHash("sha256").update(match).digest("hex").slice(0,16)
        const caller=lead.Function?" in "+lead.Function:""
        const constraint=lead.Build&&!Scan.unsafeText.test(lead.Build)?" Build constraint · "+lead.Build:""
        queue.push({id:lead.Rule+"-"+code+"-"+order,title:topic.name+" · "+lead.Rule,
          technique:key,priority:"low",confidence:"low",basis:"syntax",file:lead.File,line:lead.Line,
          evidence:("Go parser matched "+lead.Rule+caller+"."+constraint).slice(0,1200),
          hypothesis:topic.look,preserve:"Trace the caller and establish the behavior contract before editing.",
          cost:goal==="speed"?"Check code complexity, allocations and retained memory.":"Check throughput, extra copies and temporary peak memory.",
          counterexample:topic.guard,test:lead.Test||lead.Inspect})
      }
      buckets.push([...rules.values()])
    }
    // Alternate tracks, then rules within each track, preserving source order
    // within each rule. IDs remain stable when the sampling limit changes.
    while(project.findings.length<limit&&buckets.some(q=>q.length)){
      for(const track of buckets){
        if(!track.length||project.findings.length===limit)continue
        const queue=track.shift()!,item=queue.shift()!
        project.findings.push(item)
        omitted[item.technique.startsWith("speed/")?"speed":"memory"]--
        if(queue.length)track.push(queue)
      }
    }
    if(snapshots.length)project.revision+=" · inputs "+crypto.createHash("sha256").update(snapshots.join("|")).digest("hex").slice(0,16)
    for(const {goal} of tools)if(omitted[goal])project.gaps.push(omitted[goal]+" "+goal+" matches omitted due to the report limit or unsuitable file names. Narrow the scan.")
    if(project.status==="partial")project.gaps.push("Syntax only. Verify the caller, type, build constraints, ownership and frequency. IDs depend on the file, rule and occurrence. No code execution or timing of the target.")
    return project
  }
  export function run(c:Scan.Definition){
    const args:string[]=process.argv.slice(2)
    try{
      const command=args.shift()
      if(command==="check"&&args.length===1)return check(args[0],c)
      const goals:Scan.Goal[]=args[0]==="--speed"||args[0]==="--memory"?[args.shift()!.slice(2) as Scan.Goal]:["speed","memory"]
      Scan.expect(command==="scan"&&args.length>0&&args.length<=Scan.maxProjects&&!args.some(s=>!s||s.startsWith("--")||s.includes("://")),usage)
      const targets=args.map(raw=>target(raw,c))
      Scan.expect(new Set(targets.map(t=>t.id.toLowerCase())).size===targets.length,"Use unique IDs, such as one=app/web two=admin/web.")
      const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"speed-trials-"))
      try{
        const tools=prepare(goals,tmp)
        const projects=targets.map(t=>inspect(t,tools,c,Math.min(100,Math.floor(1000/targets.length))))
        const report=Scan.validate({format:"speed-trials/scan-1",depth:"quick",goals,projects,patterns:[]},c)
        const json=JSON.stringify(report,null,2)+"\n"
        Scan.expect(new TextEncoder().encode(json).length<=Scan.maxBytes,"Split the scan into smaller groups.")
        process.stdout.write(json)
        if(projects.some(p=>p.status==="blocked")){
          console.error("One or more projects were blocked. Review the report for details.")
          process.exitCode=2
        }
      }finally{fs.rmSync(tmp,{recursive:true,force:true})}
    }catch(e){console.error(e instanceof Error?e.message:"Could not read the input.");process.exitCode=1}
  }
}
