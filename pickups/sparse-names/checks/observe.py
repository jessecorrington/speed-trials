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


p = src / "compressed.go"
s = p.read_text()
sig = "func (v *compressedList) decode(i int, last uint32) (uint32, int) {"
assert s.count(sig) == 1
p.write_text(s.replace(sig, sig + "\n\ttrialReads++"))
import os
fixture = src / "speedtrial_test.go"
assert not fixture.exists()
fixture.write_bytes((checks / "test.go").read_bytes())
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^(TestTrial|TestHLL_MergeSparse_NoZeroDeltas)$", "."],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
