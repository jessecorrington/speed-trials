// Appended to the compiled reporting library for the downloadable Node CLI.
declare function require(name:string):any
declare const bundledRecords:Footprint.Study[]
declare const process:{argv:string[],stdout:{write(s:string):void},exitCode:number}
try {
  const fs=require("node:fs"),args=process.argv.slice(2)
  const usage="Usage: node report.cjs study.json [samples.csv] [--svg|--stats|--csv|--json]"
  const mode=args[args.length-1]?.startsWith("--")?args.pop():"--markdown"
  if(!mode||!["--markdown","--svg","--stats","--csv","--json"].includes(mode)||args.length<1||args.length>2)throw Error(usage)
  function read(path:string){
    const st=fs.statSync(path)
    if(!st.isFile()||st.size>1024*1024)throw Error("Expected a local file of at most 1 MiB.")
    return fs.readFileSync(path,"utf8").replace(/^\uFEFF/,"")
  }
  const record=JSON.parse(read(args[0]))
  if(args[1]){
    if(!Array.isArray(record.samples)||record.samples.length)throw Error("Leave samples empty for CSV input. Never replace supplied data.")
    record.samples=Footprint.parseCsv(read(args[1]))
  }
  const study=Footprint.readStudy(record,bundledRecords)
  const json=(v:unknown)=>JSON.stringify(v,null,2)+"\n"
  process.stdout.write(mode==="--json"?json(study):mode==="--csv"?Footprint.toCsv(study):
    mode==="--stats"?json({origin:Footprint.origin(study),design:study.design,interpretation:Footprint.interpretation(study),results:Footprint.statistics(study)}):
    mode==="--svg"?Footprint.graphic(study)+"\n":Footprint.markdown(study))
}catch(error){
  console.error(error instanceof Error?error.message:"Invalid study.")
  process.exitCode=1
}
