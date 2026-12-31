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


pkg = src / "memlimit"
test = (checks / "test.go").read_text()
if "func ApplyReserve(" not in (pkg / "provider.go").read_text():
    test = test.replace("ApplyReserve(", "unchanged(").replace("const hasReserve = true", "const hasReserve = false")
    test += "\nfunc unchanged(p Provider, _ uint64) Provider {return p}\n"
import os
fixture = pkg / "speedtrial_test.go"
assert not fixture.exists()
fixture.write_text(test)
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^TestTrial$", "./memlimit"],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
