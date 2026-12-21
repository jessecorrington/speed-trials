#!/usr/bin/env python3
"""Test a local build overlay without editing Go's installation or any repository."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
if not (ROOT/"trial.py").is_file():
    sys.path.insert(0, str(ROOT.parents[1]/"starter"))
import trial

VERSION="go1.27.5"
PIN="44c33f88526abf3b5955d6c97297be5c9d228e741b33e52c940dcac5a496e091"

def estimate(code):
    start=code.index("func (v Values) Encode() string {")
    end=code.index("\n}",start)
    before=code[start:end]
    changed=before.replace("for k := range v {", """var raw uint64
	for k, values := range v {
		for _, value := range values {
			raw += uint64(len(k)) + uint64(len(value)) + 2
		}""",1).replace("slices.Sort(keys)", """if raw > 0 && raw <= 1<<20 {
		buf.Grow(int(raw - 1))
	}
	slices.Sort(keys)""",1)
    if "buf.Grow(" not in changed or "var raw uint64" not in changed:
        raise ValueError("missing anchor")
    return code[:start]+changed+code[end:]

def command(*args):
    return subprocess.check_output(args,cwd=ROOT,text=True).strip()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",type=Path,default=Path("results"))
    p.add_argument("--seed",type=int,default=751028)
    a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=True)
    dest=a.out/f"encode_{a.seed}.json"
    mem_dest=a.out/f"allocations_{a.seed}.json"
    if dest.exists() or mem_dest.exists():
        sys.exit("choose a new --out directory or --seed")
    os.environ.update(GOWORK="off",GOFLAGS="",GOEXPERIMENT="",GOMAXPROCS="1",GOGC="100",
                      GOMEMLIMIT="off",GODEBUG="",GOPROXY="off",CGO_ENABLED="0")
    # The toolchain must already be installed. No third-party Go modules.
    gov=command("go","env","GOVERSION")
    if gov!=VERSION:
        sys.exit(f"expected {VERSION}, found {gov}. Select an installed {VERSION} toolchain first.")
    goroot=Path(command("go","env","GOROOT"))
    src=goroot/"src/net/url/url.go"
    if trial.digest(src)!=PIN: sys.exit("source differs from pinned net/url")
    spec=json.loads((ROOT/"case.json").read_text())
    with tempfile.TemporaryDirectory() as folder:
        tmp=Path(folder)
        # A downloaded compiler can itself be inside the module cache. Invoke
        # it directly, with a new empty dependency cache for this stdlib-only test.
        os.environ.update(PATH=str(goroot/"bin")+os.pathsep+os.environ["PATH"],
                          GOROOT=str(goroot),GOTOOLCHAIN="local",GOMODCACHE=str(tmp/"mod"))
        overlay=tmp/"overlay.json"
        replacement=tmp/"url.go"
        replacement.write_text(estimate(src.read_text()))
        overlay.write_text(json.dumps({"Replace":{str(src):str(replacement)}}))
        bins=[tmp/"stock",tmp/"estimate"]
        tests=[]
        for path,extra in zip(bins,[[],[f"-overlay={overlay}"]]):
            tests.append(command("go","test","-count=1",*extra,"net/url"))
            command("go","build","-trimpath","-buildvcs=false",*extra,"-o",str(path),"workload.go")
        print("net/url tests:",*tests,sep="\n",flush=True)
        ids={p:trial.digest(ROOT/p) for p in ("workload.go","case.json","replay.py")}
        ids.update({"trial.py":trial.digest(trial.__file__),"url.go":PIN,"overlay.go":trial.digest(replacement)})
        trial.run(spec,*bins,"Reserve raw lengths",dest,seed=a.seed,sources=ids,
                  environment="Go 1.27.5 · GOMAXPROCS=1 · GOGC=100 · CGO_ENABLED=0 · -trimpath",
                  note="Sum raw lengths during key collection. Cap the initial reservation at 1 MiB. Measure allocations separately.")
        memory=[]
        for w in spec["workloads"]:
            for i in range(4):
                r=dict(id=w["id"],round=i)
                for j in ([0,1] if i%2==0 else [1,0]):
                    r[("base","candidate")[j]]=json.loads(command(str(bins[j]),"memory_"+w["id"],str(a.seed+i)))
                if (r["base"]["ops"],r["base"]["check"])!=(r["candidate"]["ops"],r["candidate"]["check"]):
                    sys.exit("allocation check mismatch")
                memory.append(r)
        with mem_dest.open("x") as f:
            json.dump(dict(seed=a.seed,tests=tests,rows=memory),f,indent=2)
            f.write("\n")
        print("Separate allocation observations:",mem_dest.name)

if __name__=="__main__": main()
