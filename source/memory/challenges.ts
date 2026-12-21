namespace Memory {
  type Puzzle={id:string,args:number[],step:number,question:string,options:string[],right:number,why:string}
  export const puzzles:Puzzle[]=[
    {id:"views",args:[4,64,1],step:2,question:"You copy a 64 B key from a 4 MiB response. A second consumer keeps the entire response. What does the copy do to retained payload?",
     options:["Saves nearly 4 MiB","Adds 64 B","Changes nothing"],right:1,why:"The original is still reachable. Its owner and the new 64 B allocation both count."},
    {id:"bits",args:[11,2,0],step:3,question:"Eleven events can each have five states. How many bytes does a continuous packed representation need?",
     options:["4 B","11 B","5 B"],right:2,why:"Five states need three bits each. Thirty-three bits cross the boundary into a fifth byte."},
    {id:"dictionary",args:[2,4,2],step:1,question:"A column of 512 two-byte values has 257 distinct entries. Can an unsigned dictionary with one- or two-byte codes save space?",
     options:["No, the codes alone fill 1,024 B","Yes, nearly half the values repeat","Yes, one byte is enough for each code"],right:0,why:"A 257th value forces every index to two bytes. The dictionary then adds 514 B."},
    {id:"reserve",args:[9,9,0],step:1,question:"An empty vector doubles from one slot. It grows by moving. What is the maximum number of simultaneous slots while appending nine elements?",
     options:["9","16","24"],right:2,why:"The last move needs a new 16-slot buffer while all eight old slots are still live."},
    {id:"pressure",args:[7,2,1],step:2,question:"Seven producers each build 1 MiB before sending. The queue holds two messages. The consumer has stopped. How much payload can be live?",
     options:["7 MiB","2 MiB","5 MiB"],right:0,why:"Two admitted messages and five waiting messages all own their payloads."},
    {id:"classes",args:[47,8,1],step:1,question:"An allocator rounds to multiples of 16 B. You reduce 1,024 live requests from 47 B to 39 B each. How much occupied slot capacity disappears?",
     options:["8 KiB","0 B","16 KiB"],right:1,why:"Both requests round up to the same 48 B slot. The extra internal slack is still reserved."},
    {id:"cow",args:[2,3,0],step:2,question:"A parent maps eight 4 KiB pages. Two children each write the first three pages after fork. What physical storage do the three processes need for this range?",
     options:["96 KiB","56 KiB","32 KiB"],right:1,why:"Keep eight originals and add two sets of three private copies. Fourteen pages at 4 KiB each require 56 KiB."},
    {id:"lazy",args:[8,1,2],step:1,question:"Twelve instances can build a 128 B index. The lazy approach adds 32 B per instance. Eight build it. Which costs less?",
     options:["Eager by 128 B","They tie","Lazy by 128 B"],right:2,why:"Eager costs 1,536 B. Lazy costs 1,024 B of indexes plus 384 B of holders, or 1,408 B."},
    {id:"gpu_tiles",args:[8,1,1],step:1,question:"Process a 16-row image in two simultaneous eight-row tiles. Each has one input halo row on each side. At 1 MiB per row, which reserves less device space?",
     options:["Whole image by 4 MiB","Two tiles by 8 MiB","They tie"],right:0,why:"The whole input and output total 32 MiB. Two slots of ten input and eight output rows total 36 MiB."}
  ]
  export function play(c:Context){
    return Page("Memory challenges","Predict when a small change shrinks the working set or makes it larger.",
      `<div class="mem-reader">${title("Play / 9 challenges","Predict the footprint.","One puzzle per chapter. Make a prediction, check the arithmetic, then open that exact setup in the handbook. All values are illustrative.")}
      <div class="mem-puzzles needs-js"><div class="mem-bar"><span id="puzzle-score"></span>
        <button id="puzzle-reset" class="text">Start over</button></div>
      <div id="puzzle-meter" aria-label="Questions"></div><div id="puzzle" tabindex="-1"></div></div>
      <noscript>${puzzles.map(p=>`<details class="mem-fold"><summary>${e(p.question)}</summary><p>${e(p.why)}</p>${goLesson(c,p.id)}</details>`).join("")}</noscript>
      <p id="play-store" class="mem-dim">First answers stay in this browser when available. The handbook has its own progress.</p>
      <div class="mem-tail"><a href="learn.html">Explore all lessons →</a><a href="toolkit.html">Design a test →</a></div>
      </div>`)
  }
  export function bindPlay(){
    const box=get("#puzzle"),meter=get("#puzzle-meter"),key="challenges.v1"
    const history=localRead<unknown>(key,[])
    const answers=puzzles.map((p,i)=>Array.isArray(history)&&Number.isInteger(history[i])&&history[i]>=0&&history[i]<p.options.length?Number(history[i]):-1)
    let at=Math.max(0,answers.indexOf(-1))
    function store(){
      if(!localWrite(key,answers))get("#play-store").textContent="Storage unavailable. Answers last until you leave this page."
    }
    function draw(move=false){
      const p=puzzles[at],l=Guide.lessons[p.id],answered=answers[at]!==-1,correct=answers[at]===p.right
      const n=answers.filter(v=>v>=0).length,wins=answers.filter((v,i)=>v===puzzles[i].right).length
      const frame=l.draw(p.args,answered?l.draw(p.args,1).total:p.step)
      get("#puzzle-score").textContent=n+" of "+puzzles.length+" answered · "+wins+" correct"
      meter.innerHTML=puzzles.map((v,i)=>`<button aria-label="Question ${i+1}${answers[i]===-1?"":answers[i]===v.right?", correct":", review"}" ${i===at?'aria-current="step"':""}
        class="${answers[i]===-1?"":answers[i]===v.right?"is-right":"is-wrong"}">${i+1}</button>`).join("")
      all("button",meter).forEach((b,i)=>b.onclick=()=>{at=i;draw(true)})
      const diagram=`<div class="plate-art">${Guide.picture(frame)}</div>`
      box.innerHTML=`<div class="eyebrow">Question ${at+1} / ${puzzles.length}</div><h2>${e(p.question)}</h2>
        <div class="mem-answers">${p.options.map((option,i)=>`<button class="${answered?(i===p.right?"is-right":i===answers[at]?"is-wrong":""):""}" ${answered?"disabled":""}>
          <b>${["A","B","C"][i]}</b> ${e(option)}${answered&&i===answers[at]?" · Your answer":""}</button>`).join("")}</div>
        ${answered?`<div class="mem-explain" role="status" tabindex="-1">
          <div><h3>${correct?"Correct":"Check the other cost"}</h3><p>${e(p.why)}</p>
            <a href="${p.id}.html?inputs=${p.args.join(",")}&amp;step=${frame.total}">Try this setup →</a></div>${diagram}</div>
            ${n===puzzles.length?`<p>Done · ${wins} correct on the first try. Select any question to revisit the example.</p>`:`<button class="button primary" id="puzzle-next">Next question →</button>`}`:""}`
      if(!answered)all(".mem-answers button",box).forEach((btn,i)=>btn.onclick=()=>{
        answers[at]=i;store();draw()
        get(".mem-explain").focus({preventScroll:true})
      })
      if(answered&&n<puzzles.length)get("#puzzle-next").onclick=()=>{
        do{at=(at+1)%puzzles.length}while(answers[at]!==-1)
        draw(true)
      }
      if(move)box.focus({preventScroll:true})
    }
    get("#puzzle-reset").onclick=()=>{answers.fill(-1);at=0;store();draw(true)}
    draw()
  }
}
