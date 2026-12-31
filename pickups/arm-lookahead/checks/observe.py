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


import platform
if platform.machine().lower() not in ("arm64", "aarch64"):
    raise SystemExit("Select an Arm64 build with explicit prefetch support.")
file = src / "hnswlib/hnswalg.h"
text = file.read_text()
call = "__builtin_prefetch(getDataByInternalId(next), 0, 1);"
assert text.count(call) <= 1
file.write_text(text.replace(call, "{ ++events; " + call + " }"))

binary = build / "check"
subprocess.run(["c++", "-std=c++14", "-O2", "-pthread", "-I", str(src),
                str(checks / "test.cpp"), "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
if (build / "results.bin").exists():
    data = (build / "results.bin").read_bytes()
    assert data
    print("MATCH|" + hashlib.sha256(data).hexdigest())

# Also verify the portable no-hints path.
original = data
subprocess.run(["c++", "-std=c++14", "-O2", "-pthread", "-DHNSWLIB_USE_PREFETCH=0",
                "-I", src, checks / "test.cpp", "-o", binary], check=True)
output = subprocess.check_output([binary], cwd=build, text=True)
assert (build / "results.bin").read_bytes() == original
assert "OBS|192 vectors|read hints|0\n" in output
