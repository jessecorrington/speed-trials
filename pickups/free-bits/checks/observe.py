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
s = (checks / "test.go").read_text()
if "type freePageSet " in (src / "tx_check.go").read_text():
    s = s.replace("make(map[common.Pgid]bool)", "make(freePageSet)")
    s = s.replace("free[id] = true", "free.add(id)").replace("free[id]", "free.has(id)")
fixture.write_text(s)
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^TestTrial$", "."],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
