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


# Shrink regions for the fixture. Chunk size and mmap behavior stay intact.
import sys
if sys.platform not in ("darwin", "linux"):
    raise SystemExit("This example exercises the Unix mmap backend.")
p = src / "malloc_mmap.go"
s = p.read_text()
assert s.count("const chunksPerAlloc = 1024") == 1
p.write_text(s.replace("const chunksPerAlloc = 1024", "const chunksPerAlloc = 8"))
import os
file = src / "file.go"
code = file.read_text()
anchor = "zr := snappy.NewReader(dataFile)"
assert code.count(anchor) == 1
file.write_text(code.replace(anchor, anchor + "\n\tdefer trialGate(zr)()"))
fixture = src / "speedtrial_test.go"
assert not fixture.exists()
test = (checks / "test.go").read_text()
fixture.write_text(test.replace("const bounded = false", "const bounded = " + ("true" if "pending := make(chan string" in code else "false")))
subprocess.run(["go", "test", "-mod=vendor", "-count=1", "-v", "-run", "^TestTrial$", "."],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
