namespace Guide {
  // All model sizes are logical bytes. Never sample the reader's machine.
  export const Ki=1024,Mi=1024*Ki,Gi=1024*Mi
  // Use the largest exact unit that fits two decimals. Rounding can hide the
  // entire effect of an extra owner or a small piece of metadata.
  export const memorySize=(n:number)=>{
    if(n>=Gi&&100*n%Gi===0)return fmt(n/Gi)+" GiB"
    if(n>=Mi&&100*n%Mi===0)return fmt(n/Mi)+" MiB"
    if(n>=Ki&&100*n%Ki===0)return fmt(n/Ki)+" KiB"
    return fmt(n)+" B"
  }
  export const ceilTo=(n:number,q:number)=>Math.ceil(n/q)*q
  export const stepAt=(step:number,total:number)=>clamp(step,1,total)-1
  export const both=(a:string,x:number,b:string,y:number):[Metric,Metric]=>{
    if(x!==y&&bytes(x)===bytes(y))return [[a,fmt(x)+" B"],[b,fmt(y)+" B"]]
    return [[a,memorySize(x)],[b,memorySize(y)]]
  }
  export const band=(x:number,y:number,w:number,h:number,items:[number,string][],max:number)=>{
    let px=x
    return box(x,y,w,h,ghost,4)+items.map(([amount,c])=>{
      const length=w*amount/Math.max(1,max),mark=length>0?box(px,y,length,h,c,Math.min(3,length/4)):""
      px+=length
      return mark
    }).join("")
  }
  export function cells(x:number,y:number,w:number,h:number,cols:number,rows:number,fill:(i:number)=>string,active=-1,gap=3){
    const dx=w/cols,dy=h/rows
    return rep(cols*rows,i=>box(x+(i%cols)*dx+gap/2,y+Math.floor(i/cols)*dy+gap/2,dx-gap,dy-gap,fill(i),
      Math.min(5,dx/4,dy/4),i===active?white:"none",2))
  }
  export function memoryLines(first:number[],second:number[],at:number,a:string,b:string,y=80,h=130){
    const top=Math.max(1,...first,...second),x=(i:number)=>46+560*i/(first.length-1)
    let s=text(26,25,a,orange,19,"start",650,295)+end(634,25,b,mint,19,295)
    s+=end(634,51,memorySize(second[at]),mint,17)+text(26,51,memorySize(first[at]),orange,17)
    s+=rep(5,i=>line(44,y+i*h/4,610,y+i*h/4,ghost,1.5))
    s+=line(x(at),y-9,x(at),y+h+9,dim,1.5,"4 4")
    return s+waveform(first,46,y,560,h,top,orange,at)+waveform(second,46,y,560,h,top,mint,at)
  }
  export function stepsLabel(labels:string[],at:number,y=248){
    return labels.map((label,i)=>center(46+560*i/(labels.length-1),y,label,at===i?white:dim,15,80)).join("")
  }
  export function memRow(y:number,title:string,values:[number,string][],limit:number){
    return heading(y,title,memorySize(sum(values.map(v=>v[0]))),values[0][1])+band(26,y+22,608,29,values,limit)
  }
  export function tooltipAt(x:number,y:number,label:string,c=mint){
    return center(clamp(x,100,560),y,label,c,16,176)+line(x,y+13,x,y+29,c,2)+circle(x,y+32,3,c)
  }
  export const memLegend=(items:[string,string][])=>legend(278,items)
  export function illustrate(data:Lesson){
    const knobs=data.knobs
    if(knobs.length!==3)throw Error("Three independent controls expected for "+data.id)
    define(data)
  }
  export function addReadings(){
    Object.assign(references,{
      tails:["Go · clearing obsolete slice elements","https://go.dev/blog/generic-slice-functions"],
      clone:["Go · when to clone a string","https://pkg.go.dev/strings#Clone"],
      event:["MDN · unregistering event listeners","https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/removeEventListener"],
      layout:["Rust · type size, field order and alignment","https://doc.rust-lang.org/reference/type-layout.html"],
      vector:["Rust · Vec capacity and reallocation","https://doc.rust-lang.org/std/vec/struct.Vec.html"],
      encoding:["Protocol Buffers · the wire format","https://protobuf.dev/programming-guides/encoding/"],
      blocks:["LevelDB · shared prefixes and block restarts","https://github.com/google/leveldb/blob/main/table/block_builder.cc"],
      swiss:["Abseil · control bytes in Swiss tables","https://abseil.io/about/design/swisstables"],
      csr:["SciPy · compressed sparse rows","https://docs.scipy.org/doc/scipy/reference/generated/scipy.sparse.csr_matrix.html"],
      mpsc:["Tokio · channel capacity and backpressure","https://docs.rs/tokio/latest/tokio/sync/mpsc/index.html"],
      allocator:["glibc · arena, cache and trim settings","https://sourceware.org/glibc/manual/latest/html_node/Memory-Allocation-Tunables.html"],
      slabs:["Linux · slab allocation","https://www.kernel.org/doc/html/latest/mm/slab.html"],
      threads:["POSIX thread stacks on Linux","https://man7.org/linux/man-pages/man3/pthread_attr_setstacksize.3.html"],
      smaps:["Linux · resident, shared and proportional pages","https://docs.kernel.org/filesystems/proc.html"],
      cgroup:["Linux · the cgroup v2 memory controller","https://docs.kernel.org/admin-guide/cgroup-v2.html"],
      fork:["Linux · fork and copy-on-write","https://man7.org/linux/man-pages/man2/fork.2.html"],
      cacheInfo:["Python · caching and argument lifetime","https://docs.python.org/3/library/functools.html"],
      syncPool:["Go · object pool lifetime","https://pkg.go.dev/sync#Pool"],
      kv:["PagedAttention · block-based KV memory","https://arxiv.org/abs/2309.06180"],
      recompute:["PyTorch · activation checkpointing","https://pytorch.org/blog/activation-checkpointing-techniques/"],
      groupQuant:["Hugging Face · quantization overview","https://huggingface.co/docs/transformers/quantization/overview"]
    })
  }
}
