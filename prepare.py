#!/usr/bin/env python3
"""Turn two local measurements into a private study folder. Never publishes."""
import argparse
from datetime import date
from pathlib import Path
import json
import re
import shutil
import sys

sys.dont_write_bytecode=True
import study
from study import need, trial

def write(path,obj):
    with path.open("x",encoding="utf-8") as f:
        json.dump(obj,f,ensure_ascii=False,indent=2,allow_nan=False)
        f.write("\n")

def load(path):
    need(path.is_file() and path.stat().st_size<=524288,"use a local trial file under 512 KiB")
    return study.read(path)

def new(first,second,out,root,materials):
    need(not out.exists(),"choose a new study folder")
    need(re.fullmatch("[a-z][a-z0-9-]{0,60}",out.name),"use a short lowercase project slug")
    runs=[load(f) for f in [first,second]]
    a,b=runs
    scores=[study.check_run(r) for r in runs]
    for field in ("case","host","environment","binaries","sources","label"):
        need(a[field]==b[field],"mixed "+field)
    need(a["seed"]!=b["seed"],"use different schedules")
    spec=a["case"]
    attachments={}
    for name in materials:
        need(name not in {"note.json","study.json","trial.py"} and not name.startswith("results/"),"reserved material name")
        path=study.safe(root,name)
        need(path.stat().st_size<16*1024*1024,"use a small public fixture or its generator")
        attachments[name]=trial.digest(path)
    need(any(f!="case.json" for f in attachments),"attach reviewed code or a generator")
    for name,digest in a["sources"].items():
        if name=="trial.py":
            need(digest==trial.digest(trial.__file__),"runner changed")
        else:
            need(attachments.get(name)==digest,"include the exact measured file "+name)
    if "case.json" in attachments:
        need(study.read(root/"case.json")==spec,"case does not match")
    verdicts=[rep[0] for rep in scores]
    lead=[s[1][0]["saved"] for s in scores]
    observed=f"Paired elapsed time savings for the primary workload were {lead[0]:+.1f}% and {lead[1]:+.1f}% in two local schedules. "
    observed+=f"Screen outcomes were {verdicts[0]} and {verdicts[1]}."
    notes=[]
    for i,w in enumerate(spec["workloads"]):
        ways=[rep[1][i]["saved"] for rep in scores]
        notes.append(f'{w["id"]} {ways[0]:+.1f}% / {ways[1]:+.1f}%')
    observed+=" All comparisons use positive numbers for savings."
    meta={
        "format":"speed-trials/study-1","mode":"exploratory","theory":"[What mechanism do you expect?]",
        "production_evidence":False,
        "machine":{"model":"[Actual CPU model]","cores":"[Cores, physical and logical]",
                   "memory":"[Installed memory]","os":"[OS and version]","arch":a["host"].split()[-1],
                   "runtime":a["environment"],"conditions":"[Record host, workers and idle checks before, during and after. Include CPU and GPU activity, power, thermals, memory pressure and interruptions. Unverified runs stay exploratory.]",
                   "physical_hosts":1,"independent_teams":0},
        "units":"Wall nanoseconds per operation"+(" and reported output bytes." if spec["limit_bytes"] else "."),
        "plan":"[Explain primary workload, decision thresholds and when you chose them.]",
        "uncertainty":"Eight blocks per workload and schedule. Observed ranges and stock-to-stock variation describe these runs only.",
        "omissions":"[List exclusions, failed runs, other attempts and missing measurements.]",
        "datasets":[{"label":"[Dataset name]","origin":"choose","scope":"[Function, caller or controlled service]",
             "files":[x for x in materials if x!="case.json"],"construction":"[Sizes, mix, rare and invalid inputs]",
             "sampling":"[How were inputs chosen, split and reused?]","source":"[Provenance, permission and version]",
             "timings":["first.json","repeat.json"]}],
        "profiling":{"tool":"[Tool or none collected]","scope":"[Workload and measurement window]",
                     "caution":"[What the profile cannot tell you]","data":"[Source, profile location or reason unavailable]"},
        "risk":"[Where would this result reverse?]","credit":"[Prior work, contributor roles and AI assistance]",
        "application":"[What should a reader test before adoption?]","attachments":attachments
    }
    fields=list(dict.fromkeys([*materials,"case.json"]))
    note={
        "id":out.name,"date":date.today().isoformat(),"project":spec["project"],"version":spec["revision"],
        "topic":spec["topics"][0] if spec["topics"] else "algorithm","tag":"[Technique]",
        "title":"[A claim bounded to what you measured]","summary":observed,"status":"[Promising, Trade-off or No clear gain]",
        "stat":f'{lead[1]:+.1f}%',"unit":"time saved on "+spec["workloads"][0]["id"],
        "source":"[HTTPS source at the pinned revision]","approach":"[Proposed change]",
        "sections":[["The test",spec["goal"]],["Observed time savings",". ".join(notes)+"."],
                    ["Where this stops","[Explain negative cases and uncertainty.]"],
                    ["How to use it","[Specific next experiment and correct caller.]"]],
        "scope":"[Workload, host and replication limit]","checks":"[Correctness, failures, compatibility]",
        "runs":["first.json","repeat.json"],"files":fields,
        "replay":"[One reviewed local replay command]","requires":"[Dependencies and restrictions]",
        "visibility":"draft"
    }
    (out/"results").mkdir(parents=True,exist_ok=False)
    for path,name in [(first,"first.json"),(second,"repeat.json")]:
        shutil.copyfile(path,out/"results"/name)
    for f in fields:
        if f=="case.json" and f not in attachments:write(out/f,spec)
        else:
            (out/f).parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(root/f,out/f)
    write(out/"note.json",note)
    write(out/"study.json",meta)
    print(observed)
    print("Private draft saved. Review note.json and study.json, then run the check command.")

def check(folder):
    obj=study.read(folder/"study.json")
    study.validate(folder,obj)
    note=study.read(folder/"note.json")
    study.check_note(note)
    need(note["id"]==folder.name,"folder differs from note ID")
    print("Complete local record. Review relevance, accuracy, rights and sensitive information before sharing.")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="cmd",required=True)
    d=sub.add_parser("draft")
    d.add_argument("first",type=Path)
    d.add_argument("second",type=Path)
    d.add_argument("folder",type=Path)
    d.add_argument("--root",type=Path,required=True,help="base for explicitly listed replay materials")
    d.add_argument("--include",nargs="+",required=True,help="reviewed relative filenames under --root")
    c=sub.add_parser("check")
    c.add_argument("folder",type=Path)
    args=p.parse_args()
    if args.cmd=="draft":new(args.first,args.second,args.folder,args.root,args.include)
    else:check(args.folder)

if __name__=="__main__":
    try:main()
    except (ValueError,KeyError,TypeError,AttributeError,OSError) as error:sys.exit(f"Cannot prepare study: {error}")
