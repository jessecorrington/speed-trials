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


h = src / "src/annoylib.h"
s = h.read_text()
old = "Node* m = (Node*)alloca(_s);"
new = "_planes[depth] = static_cast<Node*>(::operator new(bytes));"
assert s.count(old) + s.count(new) == 1
s = s.replace(old, "TrialFrame frame(_s); " + old)
s = s.replace(new, new + " trialHeap += bytes; trialSlots++;")
s = s.replace("::operator delete(_planes[i]);", "(--trialSlots, ::operator delete(_planes[i]));")
h.write_text(s)

binary = build / "check"
subprocess.run(["c++", "-std=c++14", "-O2", "-pthread", "-I", str(src),
                str(checks / "test.cpp"), "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
if (build / "results.bin").exists():
    data = (build / "results.bin").read_bytes()
    assert data
    print("MATCH|" + hashlib.sha256(data).hexdigest())
