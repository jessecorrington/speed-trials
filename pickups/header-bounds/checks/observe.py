"""Focused behavior and work-count checks. Inspect dependencies before running."""
import hashlib
from pathlib import Path
import subprocess
import sys

src, build = [Path(x).resolve() for x in sys.argv[1:3]]
checks = Path(__file__).resolve().parent
if not __debug__ or (src / ".git").exists() or not src.is_dir() or not build.is_dir():
    raise SystemExit("Expected assertions and a disposable source export")


def count(case, unit, value):
    assert isinstance(value, int) and value >= 0
    print(f"OBS|{case}|{unit}|{value}")


import os
fixture = src / "speedtrial_test.go"
assert not fixture.exists()
fixture.write_bytes((checks / "test.go").read_bytes())
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^TestTrial$", "."],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
import re
env = dict(os.environ, GOWORK="off", GOPROXY="off")
binary = build / "cache.test"
subprocess.run(["go","test","-mod=readonly","-c","-o",str(binary),"."], cwd=src, env=env, check=True)
assembly = subprocess.check_output(["go","tool","objdump","-s",r"bigcache/v3\.wrapEntry$",str(binary)],
                                   cwd=src, env=env, text=True)
assert "TEXT " in assembly and "wrapEntry(SB)" in assembly, [l for l in subprocess.check_output(["go", "tool","nm",str(binary)],env=env,text=True).splitlines() if "wrapEntry" in l]
count("Wrap entry", "static panic call sites", len(re.findall(r"CALL\s+runtime\.panic\S+\(SB\)", assembly)))
count("Allocation path", "static makeslice call sites", len(re.findall(r"CALL\s+runtime\.makeslice\(SB\)", assembly)))
