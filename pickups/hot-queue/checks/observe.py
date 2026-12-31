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


import re
p = src / "queue.go"
s = p.read_text()
s, n = re.subn(r"nodes\[(\w+)\]\.dist", r"trialDist(\1, nodes[\1].dist, unsafe.Sizeof(nodes[0]))", s)
assert n == 6
p.write_text(s.replace("import ", 'import "unsafe"\nimport ', 1))
import os
fixture = src / "speedtrial_test.go"
assert not fixture.exists()
fixture.write_bytes((checks / "test.go").read_bytes())
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^(TestTrial|TestQueue)$", "."],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
