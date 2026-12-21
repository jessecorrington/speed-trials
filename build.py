#!/usr/bin/env python3
"""Build local static files. No publishing, checkout or network operations."""
import argparse
import base64
import csv
import datetime
import hashlib
import html
import json
import os
from pathlib import Path
import re
import statistics
import subprocess
import sys
import tempfile
from urllib.parse import urlparse
import zipfile

ROOT=Path(__file__).resolve().parent
SRC=ROOT/"source"
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT/"starter"))
import trial
import study
import handoff
sys.path.insert(0,str(ROOT/"library-index"))
import index as library_index

TIMING_NOTE = ("Exploratory Mac timings. Quiet conditions were not verified. "
               "Wait for a free machine and document background load before collecting performance evidence.")

def read(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))

def dump(o):
    return json.dumps(o,ensure_ascii=False,allow_nan=False,separators=(",",":"))

def escape(s):
    return html.escape(str(s),quote=True)

def check(ok,why):
    if not ok: raise ValueError(why)

def https(s):
    u=urlparse(s)
    check(u.scheme=="https" and u.hostname and not u.username and not u.password, "expected an HTTPS source")
    return s

def member(root,name):
    check(bool(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,99}",name)), "bad filename")
    p=root/name
    check(not p.is_symlink() and p.is_file() and root.resolve() in p.resolve().parents,"missing local file")
    return p

def pack(target,files):
    # Each standalone download keeps its provenance and the project terms.
    files={**files,"SOURCES.md":member(ROOT,"SOURCES.md")}
    if (ROOT/"LICENSE").is_file():
        files["LICENSE"]=member(ROOT,"LICENSE")
    with zipfile.ZipFile(target,"w") as z:
        for k,p in sorted(files.items()):
            info=zipfile.ZipInfo(k)
            info.external_attr=0o100644<<16
            z.writestr(info,p.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)

def file_table(root,folder,files):
    return {folder+"/"+name:member(root,name) for name in files}

def badge(text):
    return '<span class="tag">'+escape(text)+'</span>'

def link(url,text):
    return '<a href="'+escape(https(url))+'" target="_blank" rel="noreferrer">'+escape(text)+' ↗</a>'

def table(headers,rows):
    return ('<div class="tablewrap" tabindex="0"><table><thead><tr>'+
        ''.join('<th scope="col">'+escape(h)+'</th>' for h in headers)+'</tr></thead><tbody>'+
        ''.join('<tr>'+''.join('<td>'+escape(x)+'</td>' for x in row)+'</tr>' for row in rows)+'</tbody></table></div>')

def section(title,body):
    return '<section><h3>'+escape(title)+'</h3><p>'+escape(body)+'</p></section>'

def title(n):
    return ('<div class="eyebrow">'+escape(n["project"])+' &nbsp; / &nbsp; '+escape(n["tag"])+' &nbsp; / &nbsp; '+escape(n["date"])+
        '</div><h1>'+escape(n["title"])+'</h1><p class="lede">'+escape(n["summary"])+'</p>')

def line(meta):
    return '<p class="small muted">'+escape(meta)+'</p>'

def gpu_example(downloads):
    """Package only reviewed files. This reads the existing observations and never runs a benchmark."""
    root=ROOT/"field-notes"/"gpu-offload"
    expected={"README.md","plan.md","analyze.py","host.json","search.m","replay.py","replay/host.json"}
    for sub in ("data","wide","replay/data","replay/wide"):
        expected.update(sub+"/"+s for s in ("first.csv","repeat.csv","comparisons.csv"))
        if sub.startswith("replay/"):
            expected.update(sub+"/"+s for s in ("first.log","repeat.log"))
    manifest=member(root,"SHA256SUMS")
    files={"gpu-offload/SHA256SUMS":manifest}
    for item in manifest.read_text().splitlines():
        digest,rel=item.split("  ",1)
        check(rel in expected, "unreviewed GPU file")
        expected.remove(rel)
        src=study.safe(root,rel)
        check(hashlib.sha256(src.read_bytes()).hexdigest()==digest, "GPU evidence changed")
        files["gpu-offload/"+rel]=src
    check(not expected,"GPU files missing")
    host=read(root/"host.json")
    check(host["timing_status"]=="exploratory_busy_host","GPU host disclosure")
    result=[]
    for session in ("","replay/"):
        for sub,width in (("data",128),("wide",768)):
            with (root/session/sub/"comparisons.csv").open() as f:
                rows=list(csv.DictReader(f))
            check(len(rows)==48,"incomplete GPU table")
            for seed in (819127,6493519):
                for b in (1,8,32,64,128,256):
                    match={(r["baseline"],r["candidate"]):r for r in rows if int(r["seed"])==seed and int(r["batch"])==b}
                    check(len(match)==4, "missing GPU comparison")
                    par=match["parallel","metal"]
                    result.append(dict(session="Replay" if session else "Initial",seed=seed,width=width,batch=b,
                        cpu=float(par["cpu_us"]), device=float(par["device_us"]), wall=float(par["gpu_us"]),
                        copy=float(match["parallel","metal_copy"]["gpu_us"]), saving=float(par["saved_pct"]),
                        wins=int(par["faster_blocks"]), noise=float(par["aa_pct"])))
    pack(downloads/"gpu_offload.zip",files)
    return result

def proof_url(n):
    return link(n["source"],n["project"]+" · "+n["version"])


def experiment_page(m):
    machine=m["machine"]
    info=""
    info+='<section class="contextbox"><h3>What was measured</h3>'+table(["Context","Conditions"],[
      ["Hardware",machine["model"]+" · "+machine["cores"]+" · "+machine["memory"]],
      ["System",machine["os"]+" · "+machine["arch"]],
      ["Build",machine["runtime"]],["Control",machine["conditions"]],
      ["Replication","One physical host · no independent rerun"],
      ["Measurement",m["units"]]])+'</section>'
    return info

def disclosure(m):
    page=section("Decision rule",m["plan"])+section("Variation",m["uncertainty"])
    page+=section("Excluded work",m["omissions"])+section("Limits",m["risk"])
    for d in m["datasets"]:
        page+=section(d["label"],d["construction"]+" "+d["sampling"])
        page+='<p>'+(link(d["source"],"Dataset source") if d["source"].startswith("https://") else escape(d["source"]))+'</p>'
    profile=m["profiling"]
    return page+section("Profiling",profile["tool"]+". "+profile["scope"]+" "+profile["caution"]+" "+profile["data"])+section("Attribution",m["credit"])

def spread(traces):
    r=[]
    for j,t in enumerate(traces,1):
        _,stats=study.check_run(t)
        for x in stats:
            r.append([f'{x["id"]} · {j}',f'{x["saved"]:+.1f}%',f'{x["low"]:+.1f} to {x["high"]:+.1f}%',f'{x["aa"]:.1f}%',f'{x["wins"]} of 8'])
    return ('<details><summary>Check all block ranges and baseline variation</summary>'+
        table(["Case · run","Saved","Observed range","A/A","Faster"],r)+line("A/A measures variation between two stock runs. These ranges span the eight observed block effects. They are not confidence intervals.")+'</details>')

def public_corpus(root,folder,n,files,records):
    more=root/"corpus"
    files.update(file_table(more,folder+"/corpus",["README.md","dataset.json","case.json","http.go","airports.json","derive.py","repeat.py"]))
    copies=n["corpus_runs"]+["profiles.json"]+[v+"_"+w+".txt" for v in ["stock","estimate"] for w in ["http","rewrite"]]
    files.update(file_table(more/"results",folder+"/corpus/results",copies))
    pair=[read(member(more/"results",f)) for f in n["corpus_runs"]]
    records.extend(pair)
    study.check_corpus(more,pair[0])
    rows=[]
    s=[study.check_run(t)[1] for t in pair]
    for i,w in enumerate(pair[0]["case"]["workloads"]):
        a,b=s[0][i],s[1][i]
        rows.append([w["label"],f'{a["saved"]:+.1f}%',f'{b["saved"]:+.1f}%',f'{a["aa"]:.1f}% / {b["aa"]:.1f}%'])
    return ('<h3>Does this reach an HTTP request?</h3><p>We built search requests from 1,024 public OurAirports records. A single client sends GET requests to a local HTTP/1.1 server over TCP. Both run in one process with one Go execution slot. The clock includes reading and checking each response. There is no TLS, remote network or production traffic.</p>'+
       table(["Public values · synthetic traffic","Saved · 1","Saved · 2","A/A · 1 / 2"],rows)+
       line("Positive values mean less elapsed time. A/A shows stock-to-stock variation. In the HTTP row it exceeds the estimated change in both runs.")+
       spread(pair)+'<p>For this separate test, open the corpus folder in the replay pack. The command starts a server limited to 127.0.0.1 and also records the optional CPU profiles.</p><pre><code>python3 repeat.py --out fresh --profiles</code></pre>')

def new_article(folder,downloads,records):
    root=ROOT/"field-notes"/folder
    n=read(root/"note.json")
    check(n["visibility"]=="preview" and n["id"]==folder and re.fullmatch("[a-z][a-z0-9-]+",folder),"preview selection")
    datetime.date.fromisoformat(n["date"])
    study.check_note(n)
    m=read(root/"study.json")
    used=study.validate(root,m)
    check(used==n["runs"]+["corpus/"+x for x in n.get("corpus_runs",[])],"unreported data")
    files={folder+"/"+name:study.safe(root,name) for name in n["files"]+["note.json","study.json"]}
    check(set(m.get("attachments",{}))<=set(n["files"]),"missing replay materials")
    files[folder+"/trial.py"]=ROOT/"starter"/"trial.py"
    inputs=n["runs"]+n.get("resources",[])+n.get("extra",[])
    files.update(file_table(root/"results",folder+"/results",inputs))
    check(len(n["runs"])==2,"two timing records required for a feature")
    data=[read(member(root/"results",f)) for f in n["runs"]]
    spec=trial.manifest(data[0]["case"])
    check(spec==read(root/"case.json")==data[1]["case"],"case mismatch")
    check(data[0]["seed"]!=data[1]["seed"],"use different schedules")
    for k in ["binaries","environment","host","sources","format","label"]:
        check(data[0][k]==data[1][k],f"mixed {k}")
    for filename,digest in data[0]["sources"].items():
        if folder+"/"+filename in files:
            check(trial.digest(files[folder+"/"+filename])==digest,f"changed {filename}")
    offset=len(records)
    records.extend(data)
    reports=[trial.summarize(spec,t["rows"])[1] for t in data]
    readings=[read(member(root/"results",p)) for p in n.get("resources",[])]
    check(not readings or [m["seed"] for m in readings]==[r["seed"] for r in data],"memory seeds")
    if readings:study.memory_check(readings,data)
    rows=[]
    for i,w in enumerate(spec["workloads"]):
        a,b=[rep[i] for rep in reports]
        row=[w["label"],f'{a["saved"]:+.1f}%',f'{b["saved"]:+.1f}%',f'{b["before"]:.0f} → {b["after"]:.0f}']
        if readings:
            obs=[r for r in readings[1]["rows"] if r["id"]==w["id"]]
            for kind in ["mallocs","allocated"]:
                row.append(' → '.join(str(round(statistics.median(r[k][kind]/r[k]["ops"] for r in obs))) for k in ["base","candidate"]))
        rows.append(row)
    caller=public_corpus(root,folder,n,files,records) if n.get("corpus_runs") else ""
    pack(downloads/(folder+".zip"),files)
    body=title(n)+line(n["scope"])+section("Hypothesis",m["theory"])+section("What changed",n["approach"])+section(*n["sections"][0])
    body+='<h3>First test · '+escape(m["datasets"][0]["label"])+'</h3>'+table(["Workload","Saved · 1","Saved · 2","ns/op · 2"]+(["Allocs · 2","B/op · 2"] if readings else []),rows)
    body+=line("Positive savings mean less elapsed time. Cost columns show baseline → candidate medians from the second schedule. The percentages use paired ratios. They can differ from a ratio of medians.")
    body+=spread(data)+section(*n["sections"][1])+caller+''.join(section(*pair) for pair in n["sections"][2:])
    body+=section("Correctness checks",n["checks"])+experiment_page(m)+disclosure(m)
    body+='<p>'+proof_url(n)+'</p><section class="callout"><h3>Run it locally</h3><p>'+escape(n["requires"])+'</p><pre><code>'+escape(n["replay"])+'</code></pre></section>'
    short={k:n[k] for k in ("id","project","title","summary","stat","unit","date","topic","tag","status")}
    return dict(**short,runIDs=list(range(offset,len(records))),scope=n["scope"],
                host=m["machine"]["model"]+" · "+m["machine"]["os"]+" · "+m["machine"]["arch"],source=n["source"],body=body,pack=folder+".zip",details=n["scope"]+"\n\n"+n["approach"]+"\n\n"+"\n\n".join(p[1] for p in n["sections"]))

def archive(puzzles,proofs,downloads):
    notes=[]
    methods=read(SRC/"archive_methods.json")
    for key,meta in read(SRC/"archive.json").items():
        p=next(r for r in puzzles if r["id"]==key)
        title_text,tag,status,summary,stat,unit=meta
        n=dict(id=key,date="2026-12-17",title=title_text,summary=summary,stat=stat,unit=unit,project=p["project"],
               version=p["pin"][:8],status=status,topic=p["topic"],tag=tag,source=p["source"])
        rows=[]
        for j,(r,metric,scale,u) in enumerate(zip(proofs[key],[p["metric"],p["second"]],[p["scale"],p["scale2"]],[p["unit"],p["unit2"]])):
            rows.append([metric,f'{r["before"]/scale:,.3g} {u}',f'{r["after"]/scale:,.3g} {u}'])
        body=title(n)+line(methods[key][0]+" · One M4 Pro · macOS arm64 · No production traffic")+section("Setup",p["setup"])+table(["Test","Baseline","Variant"],rows)
        body+=line("Medians from an Apple M4 Pro on macOS arm64. The second row changes the input, caller or metric. Paired percentages can differ from ratios of medians.")
        body+=section("What happened",p["why"])+section("What to test next",p["lesson"])+section("Limits",p["limit"])+section("Dataset and method",methods[key][1])
        body+='<p>'+proof_url(n)+(" · "+link(p["prior"],"Earlier discussion") if p.get("prior") else "")+'</p>'
        body+=line("Archive excerpt. The download contains the two measurements and the filters used to select them from the local study. The full harness is outside this edition.")
        fname=key+".json"
        (downloads/fname).write_text(json.dumps(dict(puzzle=p,method=methods[key],comparisons=proofs[key],host="Apple M4 Pro / macOS arm64",scope=TIMING_NOTE+" Archived summary. Times in nanoseconds in the raw before and after fields. Positive saved values mean less cost."),indent=2,ensure_ascii=False)+"\n")
        notes.append(dict(**n,body=body,pack=fname,details=methods[key][0]+" · One Apple M4 Pro, macOS arm64 · No production traffic. "+methods[key][1]+"\n\n"+p["setup"]+"\n\n"+p["why"]+"\n\n"+p["limit"]))
    return notes

def pages_target(slug, origin):
    if origin:
        u=urlparse(https(origin))
        check(not u.query and not u.fragment and not re.search(r"[\s\\?#]",origin), "use a clean HTTPS base URL")
    if not slug:
        return (origin.rstrip("/")+"/" if origin else ""), ""
    check(re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?/[A-Za-z0-9_-][A-Za-z0-9._-]{0,99}",slug),
          "expected a GitHub owner/repository")
    owner,repo=slug.split("/")
    domain=owner.lower()+".github.io"
    default="https://"+domain+("/" if repo.lower()==domain else "/"+repo+"/")
    return (origin.rstrip("/")+"/" if origin else default), "https://github.com/"+slug

def preview_tags(title,description,canonical=""):
    tags=[('<meta name="description" content="'+escape(description)+'">'),
          '<meta name="twitter:card" content="summary">',
          '<meta property="og:type" content="article">',
          '<meta property="og:site_name" content="Speed Trials">',
          '<meta property="og:title" content="'+escape(title)+'">',
          '<meta property="og:description" content="'+escape(description)+'">']
    if canonical:
        tags.extend(['<link rel="canonical" href="'+escape(canonical)+'">',
                     '<meta property="og:url" content="'+escape(canonical)+'">'])
    return ''.join(tags)

def copy_example(downloads):
    root=ROOT/"examples"/"array-copy"
    files=file_table(root,"array-copy",["README.md","copy.go","copy_test.go","darwin_arm64.txt","linux_amd64.txt"])
    check(trial.digest(root/"copy.go")=="f241fa6405e7a6d67aab06f413746464bd9017b47868dc537fe5d52c1cfd689d",
          "example changed, regenerate and review the compiler output")
    pack(downloads/"array_copy.zip",files)
    body=(SRC/"array_copy.html").read_text()
    for token,name,pattern,count in [("{ARM}","darwin_arm64","FLDPQ|FSTPQ",6),
                                     ("{AMD}","linux_amd64","MOVUPS",12)]:
        original,view=(root/(name+".txt")).read_text().split("\nView\n")
        moves=[line for line in original.splitlines() if re.search(pattern,line) or ".autotmp_3" in line]
        check(token in body and len(moves)==count+1 and not re.search(pattern,view),"review array copy evidence")
        body=body.replace(token,escape("\n".join(moves)))
    return body

def patch_pages(out,static,logo,pickups,origin,credit):
    """Give each project its own shareable address without JavaScript or a server."""
    folder=out/"patches"
    folder.mkdir(exist_ok=True)
    written=set()
    for k in pickups["kits"]:
        key=k["id"]
        page=folder/(key+".html")
        agent=folder/(key+".md")
        package="downloads/"+k["file"]
        public=origin+"patches/"+key+".html" if origin else ""
        agent.write_text(k["agent"]+"\nPackage · "+(origin+package if origin else k["file"])+
                         "\nSHA-256 · "+k["sha256"]+"\n",encoding="utf-8")
        name=k["name"]+" · "+k["title"]
        meta=preview_tags(name,k["point"]+" "+k["route_label"]+". Exploratory evidence.",public)
        actions=('<div class="buttons"><a class="button primary" href="../'+package+'" download>Download ZIP ↓</a>'
                 '<a class="button" href="'+key+'.md" download>Agent brief ↓</a>'
                 '<a class="button" href="../index.html#pickup/'+key+'">Review the diff →</a></div>')
        evidence=table(["Case","Unit","N per side","Baseline","Candidate"],[
            [s["case"],s["unit"],s["n"],format(s["base"],",.3f").rstrip("0").rstrip("."),
             format(s["change"],",.3f").rstrip("0").rstrip(".")] for s in k["summary"]])
        info=(static+meta+'<title>'+escape(name)+' · Speed Trials</title><body>'
              '<header class="top standalone"><a class="brand" href="../index.html">'+logo+'</a>'+credit+'</header>'
              '<main class="page"><article class="reader story"><a class="back" href="../index.html#pickups">← All patches</a>'
              '<div class="eyebrow">'+escape(k["name"])+' &nbsp; / &nbsp; '+escape(k["route_label"])+'</div>'
              '<h1>'+escape(k["title"])+'</h1><p class="lede">'+escape(k["pitch"])+'</p>'+actions+
              '<p class="small">ZIP SHA-256 &nbsp; <code>'+k["sha256"]+'</code></p>'
              '<p>'+link(k["pinned"],k["repo"]+" @ "+k["base"][:10])+' · '+link(k["guide_url"],"Project guidance")+'</p>'+
              section("What to check",k["invariant"])+section("What could get worse?",k["cost"])+
              '<h3>Archived observations</h3><div class="disclose">'+escape(pickups["disclosure"])+'</div>'
              '<p>'+escape(k["machine"]+" "+k["dataset"])+'</p>'+evidence+
              line("Medians or individual counts. The ZIP includes the selected observations, design and ranges. "+
                   "Use a new comparison to test this in your own caller.")+
              section("Previous checks",k["verified"])+section("Next question",k["first"])+
              '<p>'+escape(k["next"])+'</p><p>'+link(k["work"],"Search issues")+' · '+link(k["pulls"],"Search pull requests")+'</p>'
              '<section class="callout"><h3>Start locally</h3><p>Inspect the ZIP, read its README and review the scripts first. '
              'Run these offline checks from the unpacked folder with Python 3.10 or newer.</p>'
              '<pre><code>python3 -B take.py verify\npython3 -B take.py stats</code></pre>'
              '<p>Use the interactive review to inspect the patch, prepare separate checkouts and draft a contribution.</p>'
              '</section>'+actions+'</article></main></body></html>')
        page.write_text(info,encoding="utf-8")
        written.update({page,agent})
    return written

def make():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin",default="",help="optional HTTPS site root for feed and canonical links")
    parser.add_argument("--pages",default="",help="GitHub owner/repository for a local Pages build, never uploads")
    parser.add_argument("--out",type=Path,default=ROOT/"docs")
    args=parser.parse_args()
    out=args.out.resolve()
    origin,repo=pages_target(args.pages,args.origin)
    if repo:
        check((ROOT/"LICENSE").is_file() and member(ROOT,"LICENSE").read_text().strip(),
              "add the chosen project LICENSE before preparing a Pages release")
    out.mkdir(parents=True,exist_ok=True)
    downloads=out/"downloads"
    articles=out/"notes"
    for d in [downloads,articles]:d.mkdir(exist_ok=True)
    tools=file_table(ROOT/"starter","starter",["case.json","codec.h","driver.c","baseline.c","candidate.c","trial.py","play.py","README.md"])
    tools.update(file_table(ROOT/"starter"/"examples","starter/examples",["exact.c","reserve.c"]))
    pack(downloads/"starter.zip",tools)
    tools.update(file_table(ROOT/"scanner","scanner",["scan.go","scan_test.go","README.md"]))
    tools["prepare.py"]=ROOT/"prepare.py"
    tools["study.py"]=ROOT/"study.py"
    tools["catalog.json"]=SRC/"catalog.json"
    tools["study_example.json"]=ROOT/"field-notes/url-encode/study.json"
    tools["README.md"]=ROOT/"TOOLKIT.md"
    tools["AGENTS.md"]=ROOT/"AGENTS.md"
    tools["suggestion.md"]=ROOT/"suggestion.md"
    tools["measurement_policy.md"]=ROOT/"measurement_policy.md"
    tools.update(file_table(ROOT/"library-index","library-index",["index.py","registry.json","go_imports.py","go_counts.json","README.md"]))
    tools.update(file_table(ROOT/"library-index"/"snapshot","library-index/snapshot",["observations.json","dependencies.csv.gz"]))
    pack(downloads/"toolkit.zip",tools)
    catalog=read(SRC/"catalog.json")
    puzzles=read(SRC/"puzzles.json")
    proofs=read(SRC/"evidence.json")
    records=[]
    selected=read(SRC/"selection.json")
    check(selected and all(re.fullmatch("[a-z][a-z0-9-]{0,60}",slug) for slug in selected),"bad selection")
    notes=[new_article(slug,downloads,records) for slug in selected]
    notes+=archive(puzzles,proofs,downloads)
    directory=library_index.load_index(catalog,{n["id"] for n in notes})
    library_index.write(downloads/"library_index.json",directory)
    pickups=handoff.make(ROOT,downloads,directory,catalog,origin,pack)
    gpu=gpu_example(downloads)
    check(len({n["id"] for n in notes})==len(notes),"duplicate note")
    check(all(n["topic"] in {x[0] for x in catalog} for n in notes),"unknown topic")
    feed={"version":"https://jsonfeed.org/version/1.1","title":"Speed Trials · Performance notes","items":[]}
    if origin:feed.update(home_page_url=origin,feed_url=origin+"feed.json")
    css=(SRC/"style.css").read_text()
    logo='<span class="symbol" aria-hidden="true"><i></i><i></i><i></i></span><span>Speed Trials</span>'
    head='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light"><link rel="icon" href="data:,">'
    restrictions="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none';"
    static=head+'<meta http-equiv="Content-Security-Policy" content="'+restrictions+'"><style>'+css+'</style>'
    credit=link(repo,"GitHub") if repo else "Field notes"
    report=link(repo+"/issues","Corrections") if repo else ""
    extra_pages=patch_pages(out,static,logo,pickups,origin,credit)
    headline="What does a 96-byte copy protect?"
    snippet="A three-character change removes a stack copy from a Go loop. Predict when the output changes, then check both compiler targets."
    meta=preview_tags(headline,snippet,origin+"copy.html" if origin else "")
    example=static+meta+'<title>'+headline+' · Speed Trials</title><body><header class="top standalone"><a class="brand" href="index.html">'+logo+'</a>'+credit+'</header><main class="page"><article class="reader story">'+copy_example(downloads)+'</article></main><footer><a href="index.html">More Speed Trials</a>'+report+'</footer></body></html>'
    (out/"copy.html").write_text(example)
    (out/".nojekyll").write_text("")
    for n in notes:
        aid=n["id"]
        n["body"]=line(TIMING_NOTE)+n["body"]
        item=dict(id="speed-trials/"+aid,title=n["title"],summary=n["summary"],content_text=n["summary"]+"\n\n"+n["details"],tags=[n["project"],n["tag"],n["status"]],_study_date=n["date"])
        item["content_text"]=TIMING_NOTE+"\n\n"+item["content_text"]
        item["summary"]="Exploratory · idle state unverified. "+item["summary"]
        item["_timing_status"]="exploratory_unverified_host"
        if origin:item["url"]=origin+"notes/"+aid+".html"
        feed["items"].append(item)
        is_full=n["pack"].endswith(".zip")
        cta="Get the replay pack" if is_full else "Get the evidence"
        page=static+'<title>'+escape(n["title"])+' · Speed Trials</title><body><header class="top standalone"><a class="brand" href="../index.html">'+logo+'</a><a href="../index.html">All findings ↗</a></header><main class="page"><article class="reader">'+n["body"]+'<div class="buttons"><a class="button primary" download href="../downloads/'+escape(n["pack"])+'">'+cta+' ↓</a><a class="button" href="../index.html#tools">Explore the toolkit</a></div></article></main></body></html>'
        meta=preview_tags(n["title"],item["summary"],item.get("url",""))
        page=page.replace("<title>",meta+"<title>",1)
        if aid=="command":
            page=page.replace("</article>",'<p><a href="../index.html#pickup/hiredis">Inspect the hiredis patch and tests →</a></p></article>',1)
        if repo:page=page.replace("</article>",'<p class="small">'+credit+' · '+report+'</p></article>',1)
        (articles/(aid+".html")).write_text(page)
    (out/"feed.json").write_text(json.dumps(feed,indent=2,ensure_ascii=False)+"\n")
    names={n["pack"] for n in notes}|{"starter.zip","toolkit.zip","library_index.json","gpu_offload.zip","pickups.json"}
    names.update(k["file"] for k in pickups["kits"])
    assets={name:base64.b64encode((downloads/name).read_bytes()).decode() for name in sorted(names)}
    assets["feed.json"]=base64.b64encode((out/"feed.json").read_bytes()).decode()
    for sub in ["","pilot"]:
        files=sorted((ROOT/"samples"/sub).glob("*_*.json"),key=lambda p:read(p)["timestamp"])
        records.extend(read(p) for p in files)
    data=dict(guide=(SRC/"guide.html").read_text(),notes=notes,puzzles=puzzles,proofs=proofs,catalog=catalog,records=records,assets=assets,spec=read(ROOT/"starter/case.json"),directory=directory,gpu=gpu,disclosure=TIMING_NOTE,
              pickups=pickups,suggestion=(ROOT/"suggestion.md").read_text(),repo=repo)
    with tempfile.TemporaryDirectory() as tmp:
        js=Path(tmp)/"app.js"
        subprocess.run([os.getenv("TSC","tsc"),"--strict","--target","es2021","--module","none","--lib","es2021,dom,dom.iterable","--outFile",str(js),*[str(SRC/p) for p in ("judge.ts","libraries.ts","handoffs.ts","app.ts")]],check=True)
        code='(()=>{"use strict";const DATA='+dump(data).replace("<",r"\u003c")+";\n"+js.read_text()+"\n})();"
        check("</script" not in code.lower(),"invalid script boundary")
        key=base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
        security=restrictions+" script-src 'sha256-"+key+"'"
        final=head+'<meta http-equiv="Content-Security-Policy" content="'+security+'"><title>Speed Trials · Performance notes</title><style>'+css+'</style><body><a class="skip" href="#main">Skip to content</a><header class="top"><a class="brand" href="#home">'+logo+'</a><nav id="nav" aria-label="Sections"></nav><span class="edition">'+credit+'</span></header><main class="page" id="main" tabindex="-1"></main><footer><span>Speed Trials &nbsp; / &nbsp; Experiments</span>'+report+'<button type="button" class="text" data-get="feed.json">JSON feed ↓</button></footer><div role="status" id="status"></div><noscript>Enable JavaScript to use the tools. <a href="notes/'+notes[0]["id"]+'.html">Read the latest finding</a>.</noscript><script>'+code+'</script></body></html>'
        meta=preview_tags("Speed Trials","Reproducible performance experiments, surprising counterexamples and an open library index.",origin)
        meta+='<link rel="alternate" type="application/feed+json" title="Performance notes" href="feed.json">'
        final=final.replace("<title>",meta+"<title>",1)
        (out/"index.html").write_text(final)
    wanted={downloads/name for name in names}|{articles/(n["id"]+".html") for n in notes}|{out/"index.html",out/"feed.json"}
    wanted.update(extra_pages)
    wanted.update({out/".nojekyll",out/"copy.html",out/"llms.txt",downloads/"array_copy.zip"})
    check(wanted=={p for p in out.rglob("*") if p.is_file() and p.name!=".DS_Store"},"unexpected files in output, use --out with a fresh folder")
    print(f"{len(directory['libraries'])} libraries · {len(notes)} notes · {len(records)} run records · {len(catalog)} techniques · {len(final.encode()):,} bytes")

if __name__=="__main__":make()
