// A queue travels between Speed and Memory. Only known project IDs cross the
// boundary. Never render or follow names, proposals or links from the file.
async function readQueue(file:File,known:(id:string)=>boolean){
  if(!file.size||file.size>512*1024)throw Error("Choose a scan queue of at most 512 KiB.")
  const data=JSON.parse(await file.text())
  if(data?.format!=="speed-trials/queue-1"||!Array.isArray(data.libraries)||!data.libraries.every((r:unknown)=>
    !!r&&typeof r==="object"&&"id" in r&&typeof r.id==="string"))throw Error("Choose a Speed Trials queue file.")
  const keys=new Set<string>(data.libraries.map((r:{id:string})=>r.id))
  const ids=[...keys].filter(known)
  return {ids,missing:keys.size-ids.length}
}
