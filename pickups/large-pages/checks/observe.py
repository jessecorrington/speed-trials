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


binary = build / "check"
subprocess.run(["c++", "-std=c++14", "-O2", "-DHNSWLIB_COMPACT_VISITED_LIST", "-pthread", "-I", str(src),
                str(checks / "test.cpp"), "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
if (build / "results.bin").exists():
    data = (build / "results.bin").read_bytes()
    assert data
    print("MATCH|" + hashlib.sha256(data).hexdigest())

subprocess.run(["c++", "-std=c++14", "-O2", "-pthread", "-DTRIAL_DEFAULT", "-I", str(src),
                str(checks / "test.cpp"), "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
print("MATCH|" + hashlib.sha256((build / "results.bin").read_bytes()).hexdigest())
