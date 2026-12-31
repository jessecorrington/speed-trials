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
marker = "Random _random(_seed + thread_idx);"
assert s.count(marker) == 1 and s.count("std::thread::hardware_concurrency()") == 1
s = s.replace(marker, "workerCount++; if (q > 0) { workers.fetch_or(1u << thread_idx); } " + marker)
h.write_text(s.replace("std::thread::hardware_concurrency()", "reported"))

binary = build / "check"
subprocess.run(["c++", "-std=c++14", "-O2", "-pthread", "-I", str(src),
                str(checks / "test.cpp"), "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
if (build / "results.bin").exists():
    data = (build / "results.bin").read_bytes()
    assert data
    print("MATCH|" + hashlib.sha256(data).hexdigest())
