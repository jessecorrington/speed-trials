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


pkg = src / "leveldb/table"
p = pkg / "writer.go"
s = p.read_text()
assert s.count("w.prevKey = append(") == 1
for expr in ("key", "key[nShared:]"):
    mark = ", " + expr + "...)"
    if "w.prevKey = append(" in s and any(mark in l and "w.prevKey = append(" in l for l in s.splitlines()):
        s = s.replace(mark, mark + "\n\ttrialBytes += len(" + expr + ")", 1)
        break
else:
    raise AssertionError("missing key copy")
p.write_text(s)
import os
fixture = pkg / "speedtrial_test.go"
assert not fixture.exists()
fixture.write_bytes((checks / "test.go").read_bytes())
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^TestTrial$", "./leveldb/table"],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
