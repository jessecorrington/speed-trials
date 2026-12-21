#!/usr/bin/env python3
"""Run the included C trial on macOS or Linux. No installation or network."""
import argparse
import json
from pathlib import Path
import os
import secrets
import subprocess
import sys
import tempfile

sys.dont_write_bytecode = True
from trial import digest, manifest, run

ROOT = Path(__file__).resolve().parent
CC = os.getenv("CC") or "cc"
FLAGS = ["-std=c11", "-O3", "-Wall", "-Wextra", "-pedantic", "-I."]


def build(name, src, dest):
    cmd = [CC, *FLAGS, "-DENTRY="+name, "driver.c", "baseline.c"]
    if src:
        cmd.append(src)
    subprocess.run([*cmd, "-o", str(dest)], check=True, cwd=ROOT)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--demo", action="store_true", help="time both included examples")
    p.add_argument("--seed", type=int)
    p.add_argument("--out", type=Path, default=Path("results"), help="results directory")
    p.add_argument("--author", default="", help="optional public handle for your own solution")
    p.add_argument("--label", default="My candidate")
    p.add_argument("--note", default="", help="what changed and what tools you used")
    args = p.parse_args()
    seed = args.seed if args.seed is not None else secrets.randbelow(2**32-1)+1
    spec = manifest(json.loads((ROOT/"case.json").read_text(encoding="utf-8")))
    options = [("candidate.c", args.label, args.author, args.note)]
    if args.demo:
        options = [
            ("examples/reserve.c", "Reserve extra", "Speed Trials sample", "Allow maximum prefix space."),
            ("examples/exact.c", "Count digits", "Speed Trials sample", "Compute exact widths and emit directly.")
        ]
    compiler = subprocess.check_output([CC, "--version"], text=True).splitlines()[0]
    args.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        base, test = Path(tmp)/"base", Path(tmp)/"candidate"
        build("baseline", None, base)
        for src, label, author, note in options:
            build("candidate", src, test)
            sources = {f: digest(ROOT/f) for f in
                       ("codec.h", "baseline.c", "driver.c", "trial.py", "play.py", "case.json", src)}
            name = f"{Path(src).stem}_{seed}_{secrets.token_hex(3)}.json"
            run(spec, base, test, label, args.out/name, author=author, note=note,
                environment=compiler[:100]+" "+" ".join(FLAGS[:-1]), seed=seed, sources=sources)


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, subprocess.SubprocessError) as err:
        sys.exit(str(err))
