"""Evidence checks for the local edition. These checks do not establish truth or priority."""
import json
from pathlib import Path
import re
import sys

ROOT=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT/"starter"))
import trial

def need(v,reason):
    if not v:raise ValueError(reason)

def words(obj,fields):
    need(type(obj) is dict,"expected a record")
    for field in fields.split():
        v=obj.get(field)
        need(type(v) is str and len(v.strip())>=1 and v.strip().lower() not in
             ("unknown","pending","todo","tbd","n/a","unspecified") and not v.strip().startswith("["),
             "missing evidence field "+field)

def metadata(m):
    need(m.get("format")=="speed-trials/study-1","unsupported study format")
    need(m.get("mode")=="exploratory" and m.get("production_evidence") is False,
         "preview accepts exploratory, non-deployment results only")
    words(m,"theory units plan uncertainty omissions risk credit application")
    machine=m.get("machine")
    words(machine,"model cores memory os arch runtime conditions")
    need(type(machine.get("physical_hosts")) is int and type(machine.get("independent_teams")) is int
         and machine.get("physical_hosts")==1 and machine.get("independent_teams")==0,
         "this local review format covers one machine and one team")
    words(m.get("profiling"),"tool scope caution data")
    need(type(m.get("datasets")) is list and m["datasets"],"a dataset is required")
    for dataset in m["datasets"]:
        words(dataset,"label scope construction sampling source")
        need(dataset.get("origin") in ("synthetic","public_sample","test_fixture"),"unreviewed dataset origin")
        need(type(dataset.get("files")) is list and dataset["files"],"include generator or sample")
        need(type(dataset.get("timings")) is list and len(set(dataset["timings"]))==2 and len(dataset["timings"])==2,"two distinct schedules per dataset")
    return m

def safe(root,rel):
    need(type(rel) is str and re.fullmatch(r"[a-zA-Z0-9_-][a-zA-Z0-9_./-]+",rel) and
         ".." not in rel and "//" not in rel,"bad relative input path")
    p=root/rel
    need(p.is_file() and not p.is_symlink() and root.resolve() in p.resolve().parents,
         "missing or external input "+rel)
    return p

def read(p):
    return json.loads(p.read_text())

def check_run(run):
    need(run["format"]==trial.VERSION and trial.integer(run["seed"]) and
         run["seed"]<2**32 and trial.string(run["checked"],128),"run or verification missing")
    spec=trial.manifest(run["case"])
    need(set(run["binaries"])=={"base","candidate"} and all(
        re.fullmatch("[a-f0-9]{64}",s) for s in run["binaries"].values()),"binary identity")
    need(run["binaries"]["base"]!=run["binaries"]["candidate"],"candidate and stock are identical binaries")
    words(run,"host environment label")
    need(type(run.get("sources")) is dict,"record sources")
    allowed={w["id"] for w in spec["workloads"]}
    seen={}
    need(len(run["rows"])==16*len(allowed),"incomplete schedule")
    for r in run["rows"]:
        w,b,h=r["workload"],r["block"],r["half"]
        need(w in allowed and type(b) is int and b in range(8) and type(h) is int and h in (0,1) and (w,b,h) not in seen and
             trial.integer(r["seed"]) and r["seed"]<2**32 and
             sorted(r["order"])==["base","candidate","control"],"schedule mismatch")
        seen[w,b,h]=r
        for role in r["order"]:
            sample=r[role]
            need(trial.integer(sample["ns"]) and trial.integer(sample["ops"]) and
                 trial.string(sample["check"],128) and sample["check"]==r["base"]["check"]
                 and sample["ops"]==r["base"]["ops"],"work or output mismatch")
            if spec["limit_bytes"]:need(trial.integer(sample["bytes"],0),"missing bytes")
    for w in allowed:
        for block in range(8):
            a,b=seen[w,block,0],seen[w,block,1]
            need(a["order"]==b["order"][::-1] and a["seed"]!=b["seed"],"unpaired observation")
    outcome,summary=trial.summarize(spec,run["rows"])
    for m in summary:
        ratios=[]
        for block in range(8):
            r=[seen[m["id"],block,h] for h in [0,1]]
            ratios.append(100*(1-sum(x["candidate"]["ns"]/x["base"]["ns"] for x in r)/2))
        m.update(low=min(ratios),high=max(ratios),effects=ratios)
    return outcome,summary

def check_note(n):
    words(n,"project version topic tag title summary status stat unit source approach scope checks replay requires")
    need(n["source"].startswith("https://"),"add the HTTPS source")
    need(n["status"] in {"Promising","Trade-off","No clear gain"},"choose a supported finding status")
    need(len(n["sections"])>=2,"include test conditions and interpretation")
    for heading,text in n["sections"]:
        words({"heading":heading,"text":text},"heading text")

def validate(root,meta):
    metadata(meta)
    attachments=meta.get("attachments",{})
    for filename,checksum in attachments.items():
        need(trial.digest(safe(root,filename))==checksum,"changed material "+filename)
    used=[]
    for d in meta["datasets"]:
        for name in d["files"]:safe(root,name)
        pair=[]
        for rel in d["timings"]:
            need(rel not in used,"schedule included twice")
            used.append(rel)
            folder=Path(rel).parent
            path=safe(root,str(folder/"results"/Path(rel).name))
            row=read(path)
            check_run(row)
            need(row["sources"] or attachments,"include source and generator files")
            need(row["case"]==read(safe(root,str(folder/"case.json"))),"case differs from raw record")
            need(row["host"].split()[-1]==meta["machine"]["arch"],"architecture differs")
            for k,h in row["sources"].items():
                if k=="trial.py":p=Path(trial.__file__)
                elif k in ("url.go","overlay.go") and root.name=="url-encode":
                    need(h=={"url.go":"44c33f88526abf3b5955d6c97297be5c9d228e741b33e52c940dcac5a496e091",
                             "overlay.go":"fd8438dd91697d5050a890fb7983333c5ff1b0468fdd998f4bdfbf5a2f6bd275"}[k],"upstream or generated source mismatch")
                    continue
                else:
                    p=safe(root,str(folder/k) if (root/folder/k).is_file() else k)
                need(trial.digest(p)==h,"changed source "+k)
            pair.append(row)
        for key in ("case","host","environment","binaries","sources","label"):
            need(pair[0][key]==pair[1][key],"mixed run conditions "+key)
        need(pair[0]["seed"]!=pair[1]["seed"],"different schedules required")
        def schedule(item):
            return [(r["workload"],r["block"],r["half"],r["seed"],r["order"]) for r in item["rows"]]
        need(schedule(pair[0])!=schedule(pair[1]),"identical observations despite different seed label")
    return used

def memory_check(records,timings):
    need(len(records)==len(timings),"memory runs missing")
    for report,timing in zip(records,timings):
        need(report["seed"]==timing["seed"],"memory seed mismatch")
        need(len(report["tests"])==2 and all(t.startswith("ok") and "net/url" in t for t in report["tests"]),"missing upstream checks")
        expected={(r["workload"],r["base"]["ops"]) for r in timing["rows"]}
        seen=set()
        for row in report["rows"]:
            base,alt=row["base"],row["candidate"]
            key=(row["id"],row["round"])
            need(key not in seen and key[1] in range(4),"duplicate or unsupported memory round")
            seen.add(key)
            need((key[0],base["ops"]) in expected and base["ops"]==alt["ops"] and
                 base["check"]==alt["check"] and trial.string(base["check"],128),"memory comparisons differ")
            for sample in [base,alt]:
                need(trial.integer(sample["allocated"],0) and trial.integer(sample["mallocs"],0),"bad memory observation")
        need(seen=={(work,i) for work,n in expected for i in range(4)},"incomplete memory comparisons")

def check_corpus(root,timing):
    info=read(root/"dataset.json")
    data=read(root/"airports.json")
    need(trial.digest(root/"airports.json")==info["sample_sha256"] and
         len(data)==info["n"]==1024 and all(set(x)==set(info["fields"]) for x in data)
         and info["non_ascii_name"]==sum(not x["name"].isascii() for x in data)
         and info["empty_municipality"]==sum(not x["municipality"] for x in data),"sample changed")
    profiles=read(root/"results/profiles.json")
    need(len(profiles)==4 and {(p["executable"],p["workload"]) for p in profiles}==
         {(v,w) for v in ("stock","estimate") for w in ("http","rewrite")},"profiles missing")
    need(len({p["check"] for p in profiles})==1,"profiles must render identical query results")
    for p in profiles:
        need(p["seed"]==timing["seed"] and
             p["binary_sha256"]==timing["binaries"]["base" if p["executable"]=="stock" else "candidate"] and
             re.fullmatch("[a-f0-9]{64}",p["check"]) and trial.integer(p["profile_ops"]),"profile mismatch")
        path=root/"results"/p["file"]
        if path.exists():
            need(trial.digest(safe(root/"results",p["file"]))==p["profile_sha256"],"profile file changed")
        safe(root/"results",p["executable"]+"_"+p["workload"]+".txt")

if __name__=="__main__":
    for key in read(ROOT/"source/selection.json"):
        root=ROOT/"field-notes"/key
        print(key,validate(root,read(root/"study.json")))
