"""Compare two builds using public values in constructed requests to localhost only."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path.insert(0,str(ROOT.parent))
from replay import PIN, VERSION, estimate, trial

def command(*args):
    return subprocess.check_output(args,cwd=ROOT,text=True).strip()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",type=Path,required=True)
    p.add_argument("--seeds",type=int,nargs="+",default=[719114,3901163])
    p.add_argument("--profiles",action="store_true")
    args=p.parse_args()
    dest=args.out.resolve()
    dest.mkdir(exist_ok=True,parents=True)
    os.environ.update(GOWORK="off",GOFLAGS="",GOEXPERIMENT="",GOMAXPROCS="1",GOGC="100",
                      GOMEMLIMIT="off",GODEBUG="",GOPROXY="off",CGO_ENABLED="0")
    if command("go","env","GOVERSION")!=VERSION:sys.exit("Select installed "+VERSION)
    goroot=Path(command("go","env","GOROOT"))
    src=goroot/"src/net/url/url.go"
    if trial.digest(src)!=PIN:sys.exit("net/url source changed")
    meta=json.loads((ROOT/"dataset.json").read_text())
    if trial.digest(ROOT/"airports.json")!=meta["sample_sha256"]:sys.exit("sample mismatch")
    spec=json.loads((ROOT/"case.json").read_text())
    with tempfile.TemporaryDirectory() as temp:
        tmp=Path(temp)
        os.environ.update(PATH=str(goroot/"bin")+os.pathsep+os.environ["PATH"],
                          GOROOT=str(goroot),GOTOOLCHAIN="local",GOMODCACHE=str(tmp/"mod"))
        replacement=tmp/"url.go"
        replacement.write_text(estimate(src.read_text()))
        overlay=tmp/"overlay.json"
        overlay.write_text(json.dumps({"Replace":{str(src):str(replacement)}}))
        bins=[tmp/"stock",tmp/"estimate"]
        for exe,flags in zip(bins,[[],[f"-overlay={overlay}"]]):
            print(command("go","test","-count=1",*flags,"net/url"),flush=True)
            command("go","build","-buildvcs=false","-trimpath",*flags,"-o",str(exe),"http.go")
        ids={s:trial.digest(ROOT/s) for s in ("airports.json","dataset.json","case.json","http.go","repeat.py","derive.py")}
        ids.update({"trial.py":trial.digest(trial.__file__),"replay.py":trial.digest(ROOT.parent/"replay.py"),
                    "url.go":PIN,"overlay.go":trial.digest(replacement)})
        for seed in args.seeds:
            trial.run(spec,*bins,"Airport query sizing",dest/f"http_{seed}.json",seed=seed,
                sources=ids,environment="Go 1.27.5 · GOMAXPROCS=1 · GOGC=100 · CGO_ENABLED=0 · -trimpath",
                note="Public airport values, synthetic GETs. One client and server in a single process on 127.0.0.1. Includes response reads and checks.")
        if args.profiles:
            record=[]
            for workload in ["rewrite","http"]:
                for exe in bins:
                    path=dest/f"{exe.name}_{workload}.pb.gz"
                    row=json.loads(command(str(exe),"profile_"+workload,str(args.seeds[0]),str(path)))
                    row.update(workload=workload,executable=exe.name,binary_sha256=trial.digest(exe),
                               profile_sha256=trial.digest(path),seed=args.seeds[0],file=path.name)
                    record.append(row)
                    report=command("go","tool","pprof","-top","-cum","-nodecount=32","-unit=ms",str(exe),str(path))
                    with (dest/f"{exe.name}_{workload}.txt").open("x") as f:f.write(report+"\n")
                if record[-2]["check"]!=record[-1]["check"]:raise ValueError("profile output mismatch")
            with (dest/"profiles.json").open("x") as f:json.dump(record,f,indent=2);f.write("\n")

if __name__=="__main__":main()
