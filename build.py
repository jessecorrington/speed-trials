#!/usr/bin/env python3
"""Build local static files. No publishing, checkout or network operations."""
import argparse
import base64
import csv
import datetime
import gzip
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
import charts
import memory_track
import scan_site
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
    files={**files,"SOURCES.md":member(ROOT,"SOURCES.md"),"LICENSE":member(ROOT,"LICENSE")}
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
        '</div><h1>'+escape(n["title"])+'</h1><p class="lede">'+escape(n["summary"])+'</p>'+line(TIMING_NOTE))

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

def preview_tags(title,description,canonical="",image="",alt=""):
    card="summary_large_image" if image else "summary"
    tags=[('<meta name="description" content="'+escape(description)+'">'),
          f'<meta name="twitter:card" content="{card}">',
          '<meta property="og:type" content="article">',
          '<meta property="og:site_name" content="Speed Trials">',
          '<meta property="og:title" content="'+escape(title)+'">',
          '<meta property="og:description" content="'+escape(description)+'">']
    if image:
        tags.extend([f'<meta property="og:image" content="{escape(image)}">',
                     f'<meta property="og:image:alt" content="{escape(alt)}">',
                     f'<meta name="twitter:image" content="{escape(image)}">',
                     f'<meta name="twitter:image:alt" content="{escape(alt)}">'])
    if canonical:
        tags.extend(['<link rel="canonical" href="'+escape(canonical)+'">',
                     '<meta property="og:url" content="'+escape(canonical)+'">'])
    return ''.join(tags)

def page_head(prefix=""):
    return ('<!doctype html><html lang="en"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            '<meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light">'
            f'<link rel="icon" type="image/svg+xml" sizes="any" href="{prefix}favicon.svg">'
            f'<link rel="apple-touch-icon" sizes="180x180" href="{prefix}touch_icon.png">'
            f'<link rel="license" href="{prefix}license.txt">')

def script_hash(body):
    return "sha256-"+base64.b64encode(hashlib.sha256(body).digest()).decode()

def script_tag(out,code,hosted):
    """Keep the local edition self-contained. Text clients need only the HTML on a host."""
    path=out/"speed_trials.js"
    if path.exists() or path.is_symlink():
        # Only replace a script that belongs to the previous build in this folder.
        previous=script_hash(member(out,path.name).read_bytes())
        check(f'src="{path.name}" integrity="{previous}"' in member(out,"index.html").read_text(),
              "unrecognized script in output, use --out with a fresh folder")
    if hosted:
        path.write_bytes(code.encode())
        return f'<script src="{path.name}" integrity="{script_hash(code.encode())}"></script>'
    if path.exists():
        path.unlink()
    return "<script>"+code+"</script>"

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

def patch_evidence(summary):
    """Keep the same paired estimates and cautions in both views of a patch."""
    def number(value):
        return format(value,",.3f").rstrip("0").rstrip(".")

    def observed(s, key, label):
        low,high=s[key+"_span"]
        span=f"<small>{number(low)} to {number(high)}</small>" if s["n"]>1 else ""
        return f'<td><span aria-hidden="true">{label}</span>{number(s[key])}{span}</td>'

    rows=[]
    for s in summary:
        delta,lower=handoff.paired_result(s)
        count=f"<small>Lower in {lower}</small>" if s["method"]=="paired" else ""
        rows.append(f'<tr><th scope="row">{escape(s["case"])}</th><td>{escape(s["unit"])}</td>'
                    f'<td>{s["n"]} {escape(s["method"])}<span aria-hidden="true"> per side</span></td>'+
                    observed(s,"base","Baseline")+observed(s,"change","Candidate")+
                    f'<td><span aria-hidden="true">Paired Δ</span>{delta}{count}</td></tr>')
    cautions=''.join('<p class="pairnote">'+escape(note)+'</p>' for note in handoff.direction_notes(summary))
    return (cautions+'<div class="tablewrap observations" tabindex="0" role="region" aria-label="Archived samples">'
            '<table class="measurements"><thead><tr><th>Case</th><th>Unit</th><th>Each side</th>'
            '<th>Baseline</th><th>Candidate</th><th>Paired Δ</th></tr></thead><tbody>'+''.join(rows)+
            '</tbody></table></div>'+line("Baseline and candidate show medians with the observed range, or a single count. "
            "Paired Δ is the median of candidate minus baseline within matched pairs. Lower counts pairs where the "
            "candidate was strictly lower. A dash means the observations were unpaired."))

def technique_menu(path, head, logo, pickups, origin, code):
    """A direct route from every lesson to a different upstream candidate, even without JS."""
    leads={k["primary_lesson"]:k for k in pickups["kits"] if k["primary_lesson"]}
    title=f"{len(leads)} techniques, {len(leads)} patches"
    intro="Choose a lesson, inspect its patch and try the case that could overturn the result."
    rows=[]
    for key,topic in pickups["lesson_titles"].items():
        track,slug=key.split("/")
        kit=leads[key]
        lesson=("../memory/" if track=="memory" else "../learn/")+slug+".html"
        rows.append(
            f'<article class="kitrow technique-row" data-language="{escape(kit["language"])}" data-route="{kit["path"]}" '
            f'data-track="{track}" data-terms="{escape(" ".join([kit["repo"],kit["label"],kit["point"],kit["id"]]))}" data-lead="{key}">'
            f'<div><small class="kitlanguage">{track.title()} · {escape(kit["language"])}</small>'
            f'<a class="tech-topic" href="{lesson}">{escape(topic)}&nbsp;→</a></div>'
            f'<div><h2><a href="{kit["id"]}.html">{escape(kit["name"])} · {escape(kit["title"])}</a></h2>'
            f'{kit["result"]["html"]}<p>{escape(kit["result"]["note"])}</p><p class="tech-guard"><b>Try this too</b> {escape(kit["guard"])}</p></div>'
            f'<span class="routebadge {kit["path"]}">{escape(kit["route_label"])}</span></article>')
    address=origin+"patches/techniques.html" if origin else ""
    path.write_text(head+preview_tags(title,intro,address)+"<title>"+title+" · Speed Trials</title><body>"
                    '<a href="#contribute" class="skip">Skip to content</a>'
                    '<header class="top standalone"><a class="brand" href="../index.html">'+logo+'</a>'
                    '<a href="index.html">All patch kits</a></header>'
                    '<main class="page" id="contribute"><div class="indexhead kithead"><div>'
                    '<p class="eyebrow">Handbook / Try it in a real project</p><h1>'+title+'</h1><p>'+intro+'</p></div>'
                    '<div class="whyindex"><strong>What the numbers mean</strong><p>Each result belongs to its own workload. '
                    'Fewer operations can still take more time. Historical timings are exploratory.</p></div></div>'
                    '<div class="kitcontrols"><a href="index.html">Browse all '+str(len(pickups["kits"]))+' kits →</a></div>'
                    '<p class="kitempty" hidden>No kits match. Clear a filter or try another project.</p>'
                    '<div class="kitlist">'+''.join(rows)+'</div></main><script>'+code+'</script></body></html>',encoding="utf-8")


def patch_pages(out,static,logo,pickups,origin,credit,directory):
    """Give each project its own shareable address without JavaScript or a server."""
    folder=out/"patches"
    folder.mkdir(exist_ok=True)
    kits = pickups["kits"]
    menu = folder/"index.html"
    address = origin+"patches/" if origin else ""
    title = f"{len(kits)} performance patch kits"
    fields=("id","repo","name","language","title","point","result","label","path","route_label","lessons")
    context=dict(kits=[{field:k[field] for field in fields} for k in kits],titles=pickups["lesson_titles"])
    renderer=directory+'\nconst data=JSON.parse(require("node:fs").readFileSync(0,"utf8"));process.stdout.write(KitDirectory.rows(data.kits,data.titles,true))'
    links=subprocess.run(["node","-e",renderer],input=json.dumps(context),text=True,stdout=subprocess.PIPE,check=True).stdout
    code=directory+'\nKitDirectory.bind(document.getElementById("contribute"),true)'
    check("</script" not in code.lower(),"invalid directory script")
    menu_head=static.replace("default-src 'none';","default-src 'none'; script-src '"+script_hash(code.encode())+"';")
    by_lesson=folder/"techniques.html"
    technique_menu(by_lesson,menu_head,logo,pickups,origin,code)
    menu.write_text(menu_head+preview_tags(title,pickups["disclosure"],address)+'<title>'+title+' · Speed Trials</title><body>'
                    '<header class="top standalone"><a class="brand" href="../index.html">'+logo+'</a>'+credit+'</header>'
                    '<main class="page" id="contribute"><div class="indexhead"><div><h1>'+title+'</h1>'
                    f'<p>Pick a project from {len(set(k["repo"] for k in kits))} codebases. Try the patch, check the trade-off and follow its suggested next step. '
                    'Start with <a href="hiredis.html">hiredis</a> for a small C change.</p></div>'
                    '<a class="button" href="../downloads/patch_kits.zip" download>Download all kits ↓</a></div>'
                    '<div class="kitcontrols"><a href="techniques.html">Explore by technique →</a></div><p class="kitempty" hidden>No kits match. Clear a filter or try another project.</p>'
                    '<div class="kitlist">'+links+'</div><p class="small kitcaption">'+escape(pickups["disclosure"])+'</p>'
                    '<p class="small">Combined ZIP SHA-256 · <code>'+pickups["collection"]["sha256"]+'</code></p>'
                    '</main><script>'+code+'</script></body></html>',encoding="utf-8")
    written={menu, by_lesson, out/"downloads/patch_kits.zip"}
    for k in kits:
        key=k["id"]
        page=folder/(key+".html")
        lessons=" · ".join('<a href="'+escape(("../memory/" if key.startswith("memory/") else "../learn/")+
                            key.split("/")[1]+'.html')+'">'+escape(pickups["lesson_titles"][key])+'</a>' for key in k["lessons"])
        related=" · ".join(link(url,label) for label,url in k["related"])
        closing=("Keep these notes private. Do not submit generated text." if k["path"]=="local" or k["repo"]=="msiemens/tinydb"
                 else 'Follow the project’s rules. <a href="../walkthrough.html#upstream">Take your results upstream</a> only when the project welcomes them.')
        agent=folder/(key+".md")
        contribute=folder/(key+"-contribute.md")
        package="downloads/"+k["file"]
        public=origin+"patches/"+key+".html" if origin else ""
        agent.write_text(handoff.linked_brief(k["agent"],k["file"],k["sha256"],origin),encoding="utf-8")
        contribute.write_text(handoff.linked_brief(k["contribute"],k["file"],k["sha256"],origin),encoding="utf-8")
        name=k["name"]+" · "+k["title"]
        meta=preview_tags(name,k["point"]+" "+k["route_label"]+(". Work counts only." if k.get("probe") else ". Exploratory evidence."),public)
        actions=('<div class="buttons"><a class="button primary" href="../index.html#pickup/'+key+'">Work on this patch →</a>'
                 '<a class="button" href="../'+package+'" download>Download ZIP ↓</a>'
                 '<a class="button" href="'+key+'.md" download>Read-only brief ↓</a></div>')
        info=(static+meta+'<title>'+escape(name)+' · Speed Trials</title><body>'
              '<header class="top standalone"><a class="brand" href="../index.html">'+logo+'</a>'+credit+'</header>'
              '<main class="page"><article class="reader story"><a class="back" href="index.html">← All patches</a>'
              '<div class="eyebrow">'+escape(k["name"])+' &nbsp; / &nbsp; '+escape(k["route_label"])+'</div>'
              '<h1>'+escape(k["title"])+'</h1>'+k["result"]["html"]+
              '<p class="lede">'+escape(k["result"]["note"])+'</p>'+actions+
              '<p>'+escape(k["pitch"])+'</p>'
              '<p>Choose <strong>Work locally</strong> to compare two copies of the current upstream commit, '
              'run the project checks and review the results. Copy the prompt into your coding agent '
              'or follow the <a href="'+key+'-contribute.md">manual contribution guide</a>. '
              'Maintainers can choose <strong>Maintainer</strong> to review a local commit.</p>'+
              '<p class="small">ZIP SHA-256 &nbsp; <code>'+k["sha256"]+'</code></p>'
              '<p>'+link(k["pinned"],k["repo"]+" @ "+k["base"][:10])+' · '+link(k["guide_url"],"Project guidance")+'</p>'+
              '<p>Try the lesson · '+lessons+'</p>'+('<p>Related work · '+related+'</p>' if related else '')+
              section("What to check",k["invariant"])+section("What could get worse?",k["cost"])+
              '<h3>Archived observations</h3><div class="disclose">'+escape(k["disclosure"])+'</div>'
              '<p>'+escape(k["machine"]+" "+k["dataset"])+'</p>'+k["evidence_html"]+
              section("Setup",k["extras"])+section("Previous checks",k["verified"])+section("Next question",k["first"])+
              '<p>'+escape(k["next"])+'</p><p>'+link(k["work"],"Search issues")+' · '+link(k["pulls"],"Search pull requests")+'</p>'
              '<section class="callout"><h3>Start locally</h3><p>Inspect the ZIP, read its README and review the scripts first. '
              'Run these offline checks from the unpacked folder with Python 3.10 or newer.</p>'
              '<pre><code>python3 -B take.py verify\npython3 -B take.py archive ../history</code></pre>'
              '<p>Open <code>../history/preview.html</code> to inspect the archived data. To prepare both checkouts, '
              'run <code>python3 -B take.py start ../work --current</code> after reviewing the code and authorizing the fetch. Omit <code>--current</code> to reproduce the pinned revision. '
              'Follow <code>CONTRIBUTE.md</code> for checks, charts and the local draft.</p>'+
              ('<p>To reproduce the count, inspect the code, dependencies and fixture before authorizing execution. '
               'Then run <code>python3 -B probe.py ../work ../counts</code> in the kit. Check both logs and complete '
               '<code>../counts/measured.json</code> before exporting the review.</p>' if k.get("probe") else '')+
              '<p>'+closing+'</p>'
              '</section>'+actions+'</article></main></body></html>')
        page.write_text(info,encoding="utf-8")
        written.update({page,agent,contribute})
    return written

def client_scripts():
    app=("judge","queue","libraries","agent","kit_directory","handoffs","app")
    scan=("model","prompts","workspace","viewer","cli")
    lessons=sorted((SRC/"lessons").glob("*.ts"),key=lambda p:(p.stem!="base",p.stem))
    memory=sorted((SRC/"memory").glob("*.ts"),key=lambda p:(p.stem!="art",p.stem))
    with tempfile.TemporaryDirectory() as tmp:
        target=Path(tmp)/"source"
        # Keep ambient types from unrelated Node workspaces out of the browser code.
        types=Path(tmp)/"types"
        types.mkdir()
        subprocess.run([os.getenv("TSC","tsc"),"--strict","--target","es2021","--module","none",
                        "--typeRoots",str(types),"--lib","es2021,dom,dom.iterable","--outDir",tmp,
                        *[str(SRC/(p+".ts")) for p in (*app,"player","project")],*map(str,lessons),*map(str,memory),
                        *[str(SRC/"scan"/(p+".ts")) for p in scan],
                        str(ROOT/"memory"/"report.ts"),str(ROOT/"memory"/"cli.ts")],check=True)
        guide="\n".join((target/"lessons"/(p.stem+".js")).read_text() for p in lessons)
        main="\n".join((target/(p+".js")).read_text() for p in app)
        player=(target/"player.js").read_text()
        check("</script" not in player.lower(),"invalid player script boundary")
        report=(Path(tmp)/"memory"/"report.js").read_text()
        shared=[target/"lessons"/(p+".js") for p in ("base","references","tradeoffs","reader","interaction")]
        track="\n".join([report,(target/"queue.js").read_text(),*[p.read_text() for p in shared],(target/"agent.js").read_text(),
                        *[(target/"memory"/(p.stem+".js")).read_text() for p in memory]])
        cli=report+"\n"+(Path(tmp)/"memory"/"cli.js").read_text()
        project=(target/"judge.js").read_text()+"\n"+(target/"project.js").read_text()
        model, prompts, workspace, viewer, scan_cli = [(target/"scan"/(p+".js")).read_text() for p in scan]
        scan_scripts=(model,"\n".join([(target/"queue.js").read_text(),prompts,workspace,viewer]),scan_cli)
        return guide+"\n"+main,player,guide,(track,cli),project,scan_scripts,(target/"kit_directory.js").read_text()

def project_page(out,origin,css,restrictions,logo,project):
    """Use the same three instructions in agent prompts, downloads and the plain-text guide."""
    guide=member(ROOT,"PROJECT.md").read_text(encoding="utf-8")
    phases=re.findall(r"^## [123]\. [^\n]+\n\n(.*?)(?=\n## )",guide,re.M|re.S)
    check(len(phases)==3,"expected three stages in PROJECT.md")
    kits={}
    for goal,name in (("speed","toolkit.zip"),("memory","memory.zip")):
        data=member(out/"downloads",name).read_bytes()
        kits[goal]=dict(file=name,sha256=hashlib.sha256(data).hexdigest(),
                        bytes=None if origin else base64.b64encode(data).decode("ascii"))
    info=dict(phases=[s.strip() for s in phases],kits=kits,origin=origin,
              study=json.loads(member(ROOT/"memory","study.json").read_text()))
    code=project+"\nMyProject.mount("+dump(info)+")\n"
    check("</script" not in code.lower(),"unsafe project script boundary")
    policy=restrictions+" script-src '"+script_hash(code.encode())+"'"
    title="Optimize my project · Speed Trials"
    meta=preview_tags(title,"Plan a private speed or memory investigation in your own checkout. Inspect a caller, test one change and review the evidence.",
                      origin+"project.html" if origin else "")
    body=(page_head()+'<meta http-equiv="Content-Security-Policy" content="'+policy+'">'+meta+
          '<link rel="alternate" type="text/markdown" href="project.md" title="Guide for agents">'+
          '<title>'+title+'</title><style>'+css+"\n"+member(SRC,"project.css").read_text()+'</style>'+
          '<body class="own"><a class="skip" href="#main">Skip to content</a>'+
          '<header class="top"><a class="brand" href="index.html">'+logo+'</a>'+
          '<div class="own-links"><a href="scan.html">Scan code</a><a href="project.md">Agent guide</a><a href="index.html#pickups">Patches</a></div></header>'+
          '<main class="page" id="main" tabindex="-1">'+member(SRC,"project.html").read_text()+'</main>'+
          '<footer><a href="index.html">Speed Trials</a><a href="llms.txt">For agents</a><a href="license.txt">MIT License</a></footer>'+
          '<script>'+code+'</script></body></html>')
    files={out/"project.html":body,out/"project.md":guide}
    for path,text in files.items():
        check(not path.is_symlink(),"unexpected project path")
        path.write_text(text,encoding="utf-8")
    return set(files)

def handbook(out,origin,css,restrictions,logo,guide,catalog,libraries,notes,kits):
    """Render the same default frames used by the browser for text clients and offline readers."""
    folder=out/"learn"
    check(not folder.is_symlink(),"unexpected handbook folder")
    folder.mkdir(exist_ok=True)
    def fields(rows,*keys):
        return [{k:r[k] for k in keys} for r in rows]
    context=dict(catalog=catalog,libraries=fields(libraries,"id","name","test","evidence"),
                 notes=fields(notes,"id","title","topic"),
                 kits=fields(kits,"id","name","lessons","primary_lesson","result","route_label","title"))
    with tempfile.TemporaryDirectory() as tmp:
        renderer=Path(tmp)/"render.cjs"
        renderer.write_text(guide+'\nprocess.stdout.write(JSON.stringify(Guide.pages(JSON.parse(require("node:fs").readFileSync(0,"utf8")))))\n')
        pages=json.loads(subprocess.run(["node",str(renderer)],input=dump(context),text=True,
                                        stdout=subprocess.PIPE,check=True).stdout)
    check(set(pages)=={t[0] for t in catalog}|{"index"},"missing or extra interactive lesson")
    def write(name,body):
        path=folder/name
        check(re.fullmatch("[a-z_]+[.](html|js|css)",name) and not path.is_symlink(),"unexpected lesson path")
        path.write_text(body,encoding="utf-8")
        return path
    script=guide+'\nGuide.bind(document.getElementById("main"),true)\n'
    files={write("guide.js",script),write("guide.css",css)}
    integrity=script_hash(script.encode())
    script_src="'"+integrity+"'" if origin else "'self' file:"
    verify=f' integrity="{integrity}"' if origin else ""
    style_src="'self'" if origin else "'self' file:"
    policy=restrictions.replace("style-src ",f"style-src {style_src} ")+f" script-src {script_src}"
    head=(page_head("../")+f'<meta http-equiv="Content-Security-Policy" content="{policy}">'
          '<link rel="stylesheet" href="guide.css">')
    noscript=('<noscript><style>.lab-controls,.lab-share,.knob-preset,.knob-title button,.lab-zoom,.book-find,'
              '.book-local,.choices{display:none!important}.device-input{pointer-events:none}</style>'
              '<p>Showing the first step with default inputs. Enable JavaScript to try different cases.</p></noscript>')
    for name,page in pages.items():
        slug=name+".html"
        canonical=(origin+"learn/"+slug) if origin else ""
        title=page["title"]+" · Speed Trials"
        body=(head+preview_tags(title,page["description"],canonical)+"<title>"+escape(title)+"</title><body>"
              '<a class="skip" href="#main">Skip to content</a><header class="top standalone">'
              '<a class="brand" href="../index.html">'+logo+'</a><a href="../index.html#pickups">Patches ↗</a></header>'
              '<main class="page" id="main" tabindex="-1">'+noscript+page["body"]+'</main>'
              '<footer><a href="index.html">Optimization handbook</a><a href="../memory/learn.html">Memory handbook</a><a href="../index.html#tools">Toolkit</a>'
              '<a href="../license.txt">MIT License</a><a href="../sources.md">Sources</a></footer>'
              f'<script src="guide.js"{verify}></script></body></html>')
        files.add(write(slug,re.sub(r"(?m)^[ \t]+$", "", body)))
    return files

def linux_rerun(out,origin,kit_count):
    # Keep the dated replication independent of new Mac notes and regenerated patch kits.
    root=ROOT/"field-notes"/"linux"
    bundle=member(root,"ten_changes.zip")
    package=out/"downloads"/bundle.name
    payload=bundle.read_bytes()
    digest=hashlib.sha256(payload).hexdigest()
    check(digest=="f40ef620c86d56bf0bd773ec5d19ce8450dd9e85b493eccb74be3ecf2faddf01",
          "Linux starter differs from the tested release")
    with zipfile.ZipFile(bundle) as archive:
        first=archive.read("ten_changes/first_run.py")
    table=member(root,"comparisons.csv").read_bytes()
    meta=preview_tags("Ten changes to try on Linux",
                      "Pick up a patch, verify it against current code and prepare an upstream contribution. Start with 11 allocator calls down to one for a Redis SET.",
                      origin+"linux.html" if origin else "",
                      origin+"share.png" if origin else "",
                      "The Speed Trials motorcycle between two checkered flags.")
    html=member(root,"report.html").read_text()
    for name,value in [("@KIT_COUNT@",str(kit_count)),("@FIRST_RUN@",base64.b64encode(first).decode()),
                       ("@CSV@",base64.b64encode(table).decode()),
                       ("@ZIP_BYTES@",base64.b64encode(payload).decode()),
                       ("@ZIP_SHA256@",digest),("@META@",meta)]:
        check(html.count(name)==1,"unexpected Linux report template")
        html=html.replace(name,value)
    page=out/"linux.html"
    page.write_text(html)
    package.write_bytes(payload)
    return {page,package}

def homepage(proofs, kits, repo):
    # Select by workload so a reordered archive cannot silently change the comparison.
    zones=next(row for row in proofs["zones"] if row["query"]["n"]==4096)
    command=next(row for row in proofs["command"] if row["query"]["case"]=="set_format_64")
    hiredis=next(kit for kit in kits if kit["id"]=="hiredis")
    rows={row["case"]:row for row in hiredis["summary"]}
    calls=rows["SET"]
    depth=int(command["query"]["case"].rsplit("_",1)[1])
    pipeline=rows[f"SET pipeline {depth}"]
    before,after=zones["before"]/1e6,zones["after"]/1e6
    description=(f"Explore {len(kits)} candidate performance patches across {len(set(k['repo'] for k in kits))} open-source projects. "
                 "Pick one, verify it on current code and take the evidence upstream.")
    return description,member(SRC,"welcome.html").read_text().format(
        source_link=" &nbsp; · &nbsp; "+link(repo,"GitHub") if repo else "",
        kit_count=len(kits), project_count=len(set(k["repo"] for k in kits)), lesson_count=len({l for k in kits for l in k["lessons"]}), factor=round(before/after), zones=zones["query"]["n"], before=f"{before:.3g}",
        after=f"{after:.3g}", relative=100*after/before, saved=command["saved"],
        calls_before=int(calls["base"]), calls_after=int(calls["change"]), depth=depth, pairs=pipeline["n"])

def make():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--origin",default="",help="optional HTTPS site root for feed and canonical links")
    parser.add_argument("--pages",default="",help="GitHub owner/repository for a local Pages build, never uploads")
    parser.add_argument("--out",type=Path,default=ROOT/"docs")
    args=parser.parse_args()
    out=args.out.resolve()
    origin,repo=pages_target(args.pages,args.origin)
    terms=member(ROOT,"LICENSE").read_bytes()
    check(terms.strip(),"empty project license")
    out.mkdir(parents=True,exist_ok=True)
    (out/"license.txt").write_bytes(terms)
    (out/"sources.md").write_bytes(member(ROOT,"SOURCES.md").read_bytes())
    media=("favicon.svg","touch_icon.png","walkthrough.mp4","walkthrough.png","buckets.svg","share.png","patches.png","go_puzzle.png")
    for asset in media:
        (out/asset).write_bytes(member(SRC,asset).read_bytes())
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
    tools["PROJECT.md"]=ROOT/"PROJECT.md"
    tools["SCAN.md"]=ROOT/"SCAN.md"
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
    for kit in pickups["kits"]:
        kit["evidence_html"]=patch_evidence(kit["summary"])
        svg=charts.image(kit["repo"],kit["base"],kit["summary"],"unverified",archive=True)
        if origin:
            chart=kit["id"]+"_archive.svg"
            (downloads/chart).write_text(svg,encoding="utf-8")
            kit["chart"]="downloads/"+chart
        else:
            # A file URL would taint the canvas used for PNG exports.
            kit["chart"]="data:image/svg+xml;base64,"+base64.b64encode(svg.encode()).decode("ascii")
    gpu=gpu_example(downloads)
    check(len({n["id"] for n in notes})==len(notes),"duplicate note")
    check(all(n["topic"] in {x[0] for x in catalog} for n in notes),"unknown topic")
    feed={"version":"https://jsonfeed.org/version/1.1","title":"Speed Trials · Performance notes","items":[]}
    if origin:feed.update(home_page_url=origin,feed_url=origin+"feed.json")
    main_js,player,guide,memory_scripts,project,scan_scripts,kit_directory=client_scripts()
    css=(SRC/"style.css").read_text()
    results_css=(SRC/"results.css").read_text()
    handbook_css=css+"\n"+results_css+"\n"+(SRC/"handbook.css").read_text()
    racer=base64.b64encode(member(SRC,"racer.svg").read_bytes()).decode()
    logo=(f'<img class="symbol" width="60" height="30" alt="" src="data:image/svg+xml;base64,{racer}">'
          '<span>Speed Trials</span>')
    head=page_head()
    restrictions="default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; form-action 'none';"
    def page_styles(extra="", additional_css=""):
        return '<meta http-equiv="Content-Security-Policy" content="'+restrictions+extra+'"><style>'+css+additional_css+'</style>'
    styles=page_styles()
    static=page_head("../")+styles
    credit=link(repo,"GitHub") if repo else "Field notes"
    report=link(repo+"/issues","Corrections") if repo else ""
    patch_head=page_head("../")+page_styles(additional_css=results_css)
    extra_pages=patch_pages(out,patch_head,logo,pickups,origin,credit,kit_directory)
    extra_pages.update(handoff.scan_pages(out/"scans",pickups,directory["libraries"],origin))
    extra_pages.update(handbook(out,origin,handbook_css,restrictions,logo,guide,catalog,directory["libraries"],notes,pickups["kits"]))
    app_css=handbook_css+"\n"+(SRC/"agent.css").read_text()
    extra_pages.update(memory_track.make(out,origin,app_css,restrictions,logo,memory_scripts,directory,
                                        pickups,pack,page_head,preview_tags,script_hash))
    extra_pages.update(project_page(out,origin,css,restrictions,logo,project))
    extra_pages.update(scan_site.make(out,origin,css,restrictions,logo,scan_scripts,directory,catalog,
                                      pack,page_head,preview_tags,script_hash))
    headline="What does a 96-byte copy protect?"
    snippet="A three-character change removes a stack copy from a Go loop. Predict when the output changes, then check both compiler targets."
    meta=preview_tags(headline,snippet,origin+"copy.html" if origin else "",
                      origin+"go_puzzle.png" if origin else "","AB or AC? A new slice containing C replaces the second bucket, B.")
    example=head+styles+meta+'<title>'+headline+' · Speed Trials</title><body><header class="top standalone"><a class="brand" href="index.html">'+logo+'</a>'+credit+'</header><main class="page"><article class="reader story">'+copy_example(downloads)+'</article></main><footer><a href="index.html">More Speed Trials</a>'+report+'</footer></body></html>'
    (out/"copy.html").write_text(example)
    title="How Speed Trials works"
    description="Follow a hiredis patch from the first test to a pull request draft. Check correctness, measure the stack cost and prepare evidence for maintainers."
    meta=preview_tags(title,description,origin+"walkthrough.html" if origin else "",
                      origin+"walkthrough.png" if origin else "","A binary SET went from eleven allocator calls to one. What did it cost?")

    video_policy=" media-src 'self' blob:; connect-src 'self'; script-src '"+script_hash(player.encode())+"';"
    tour=(head+page_styles(video_policy)+meta+'<title>'+title+'</title><body>'
          '<header class="top standalone"><a class="brand" href="index.html">'+logo+'</a>'
          '<a href="index.html#pickups">Patches →</a></header>'
          '<main class="page"><article class="reader story tour">'+member(SRC,"walkthrough.html").read_text()+
          '</article></main><footer><a href="index.html">More Speed Trials</a>'
          '<a rel="license" href="license.txt">MIT License</a>'+report+'</footer>'
          '<script>'+player+'</script></body></html>')
    (out/"walkthrough.html").write_text(tour)
    (out/".nojekyll").write_text("")
    # Only these notes have a matching numbered experiment in the Linux starter.
    linux_examples={"zones":6,"url-encode":7,"logger":8,"lookup":9,"gauge":10}
    for n in notes:
        aid=n["id"]
        item=dict(id="speed-trials/"+aid,title=n["title"],summary=n["summary"],content_text=n["summary"]+"\n\n"+n["details"],tags=[n["project"],n["tag"],n["status"]],_study_date=n["date"])
        item["content_text"]=TIMING_NOTE+"\n\n"+item["content_text"]
        item["summary"]="Exploratory · idle state unverified. "+item["summary"]
        item["_timing_status"]="exploratory_unverified_host"
        if origin:item["url"]=origin+"notes/"+aid+".html"
        feed["items"].append(item)
        is_full=n["pack"].endswith(".zip")
        cta="Get the replay pack" if is_full else "Get the evidence"
        page=static+'<title>'+escape(n["title"])+' · Speed Trials</title><body><header class="top standalone"><a class="brand" href="../index.html">'+logo+'</a><a href="../index.html">All findings ↗</a></header><main class="page"><article class="reader">'+n["body"]+'<div class="buttons"><a class="button primary" download href="../downloads/'+escape(n["pack"])+'">'+cta+' ↓</a><a class="button" href="../index.html#read/'+aid+'">Explain with an agent →</a></div></article></main></body></html>'
        meta=preview_tags(n["title"],item["summary"],item.get("url",""))
        page=page.replace("<title>",meta+"<title>",1)
        if aid=="command":
            page=page.replace("</article>",'<p><a href="../patches/hiredis.html">Verify the hiredis patch and prepare a contribution →</a></p></article>',1)
        elif aid=="decode":
            page=page.replace("</article>",'<p><a href="../patches/protobufgo.html">Try a separate Protobuf Go patch and prepare a discussion →</a></p></article>',1)
        elif aid in linux_examples:
            n["linux_case"]=linux_examples[aid]
            page=page.replace("</article>",f'<p><a href="../linux.html#results">Test change {n["linux_case"]} in the Linux starter →</a> '
                              'Check current code and related work before proposing a change upstream.</p></article>',1)
        if repo:page=page.replace("</article>",'<p class="small">'+credit+' · '+report+'</p></article>',1)
        (articles/(aid+".html")).write_text(page)
    (out/"feed.json").write_text(json.dumps(feed,indent=2,ensure_ascii=False)+"\n")
    names={n["pack"] for n in notes}|{"starter.zip","toolkit.zip","library_index.json","gpu_offload.zip","pickups.json"}
    names.update(k["file"] for k in pickups["kits"])
    # The offline edition keeps the same sibling downloads as the hosted site.
    # Browsers open file:// JSON inline instead of honoring the download attribute.
    # Keep a small compressed copy only for JSON, ZIPs already download from disk.
    assets={name:None for name in sorted(names|{"feed.json"})}
    if not origin:
        for name in assets:
            if name.endswith(".json"):
                source=out/name if name=="feed.json" else downloads/name
                assets[name]=base64.b64encode(gzip.compress(source.read_bytes(),mtime=0)).decode()
    if origin:
        names.update(k["id"]+"_archive.svg" for k in pickups["kits"])
    for sub in ["","pilot"]:
        files=sorted((ROOT/"samples"/sub).glob("*_*.json"),key=lambda p:read(p)["timestamp"])
        records.extend(read(p) for p in files)
    # The full Markdown guides already ship in the patch kits and at stable URLs.
    web_kits=[{name:value for name,value in k.items() if name not in ("agent","contribute")} for k in pickups["kits"]]
    data=dict(guide=(SRC/"guide.html").read_text(),notes=notes,puzzles=puzzles,proofs=proofs,catalog=catalog,records=records,assets=assets,spec=read(ROOT/"starter/case.json"),directory=directory,gpu=gpu,disclosure=TIMING_NOTE,
              pickups=dict(pickups,kits=web_kits),suggestion=(ROOT/"suggestion.md").read_text(),repo=repo)
    code='(()=>{"use strict";const DATA='+dump(data).replace("<",r"\u003c")+";\n"+main_js+"\n})();"
    check("</script" not in code.lower(),"invalid script boundary")
    script=script_tag(out,code,bool(origin))
    security=restrictions+" script-src '"+script_hash(code.encode())+"'"
    agent_link='<a href="llms.txt" type="text/plain">Agent reference</a>'
    description,welcome=homepage(proofs,pickups["kits"],repo)
    kit_count=len(pickups["kits"])
    project_count=len({k["repo"] for k in pickups["kits"]})
    language_count=len({k["language"] for k in pickups["kits"]})
    card=member(SRC,"share.html").read_text()
    check(f"<b>{kit_count}</b>" in card and f"{project_count} open-source projects <i>·</i> {language_count} languages" in card,
          "Refresh the patch counts in share.html and recapture patches.png per edition.md")
    title=f"Speed Trials · {kit_count} performance patches to explore"
    app_css+="\n"+member(SRC,"home.css").read_text()
    final=(head+'<meta http-equiv="Content-Security-Policy" content="'+security+'">'
           '<title>'+title+'</title><style>'+app_css+'</style><body>'
           '<a class="skip" href="#main">Skip to content</a><header class="top paired"><a class="brand" href="#home">'+logo+'</a>'
           +memory_track.switch(False)+'<nav id="nav" aria-label="Sections"></nav></header>'
           '<main class="page" id="main" tabindex="-1">'+welcome+'</main><footer><span>Speed Trials &nbsp; / &nbsp; Open source</span>'
           +'<a href="scan.html">Scan a repo</a><a href="scan.html#report">Reports</a><a href="project.html">My project</a>'+agent_link+(credit if repo else "")+report+'<a rel="license" href="license.txt">MIT License</a><a href="sources.md">Sources</a>'
           '<button type="button" class="text" data-get="feed.json">JSON feed ↓</button></footer>'
           '<div role="status" id="status"></div><noscript>Explore the static guides below or open the puzzle above. '
           'Paste the <a href="patches/hiredis.md">hiredis explanation brief</a> into any chat, or use the '
           '<a href="patches/hiredis-contribute.md">local patch instructions</a> in Codex or Claude Code. '
           '<a href="walkthrough.html">How it works</a> · '
           '<a href="learn/index.html">Optimization handbook</a> · '
           '<a href="memory/index.html">Memory footprint</a> · '
           '<a href="patches/hiredis.html">Read a patch review</a> · <a href="scans/index.md">Choose a project</a> · '
           '<a href="notes/'+notes[0]["id"]+'.html">Read the latest finding</a>.</noscript>'+script+'</body></html>')
    meta=preview_tags(title,description,origin,origin+"patches.png" if origin else "",
                      f"Speed Trials. {kit_count} performance patches to try across {project_count} open-source projects in {language_count} languages.")
    meta+='<link rel="alternate" type="text/plain" title="Start with an agent" href="llms.txt">'
    meta+='<link rel="alternate" type="application/json" title="Agent directory" href="downloads/pickups.json">'
    meta+='<link rel="alternate" type="application/feed+json" title="Performance notes" href="feed.json">'
    final=final.replace("<title>",meta+"<title>",1)
    (out/"index.html").write_text(final)
    wanted={downloads/name for name in names}|{articles/(n["id"]+".html") for n in notes}|{out/"index.html",out/"feed.json"}
    wanted.update(linux_rerun(out,origin,kit_count))
    wanted.update(extra_pages)
    if origin:
        wanted.add(out/"speed_trials.js")
    wanted.update(out/name for name in media)
    wanted.add(out/"walkthrough.html")
    wanted.update({out/".nojekyll",out/"copy.html",out/"llms.txt",out/"license.txt",out/"sources.md",downloads/"array_copy.zip"})
    check(wanted=={p for p in out.rglob("*") if p.is_file() and p.name!=".DS_Store"},"unexpected files in output, use --out with a fresh folder")
    print(f"{len(directory['libraries'])} libraries · {len(notes)} notes · {len(records)} run records · {len(catalog)} techniques · {len(final.encode()):,} bytes")

if __name__=="__main__":make()
