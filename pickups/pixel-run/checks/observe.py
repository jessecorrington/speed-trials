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


# Insert a counter only in the decoder's outer loop.
file = src / "qoi.h"
s = file.read_text()
at = s.index("chunks_len = size -")
pos = s.index("{", s.index("for (px_pos", at)) + 1
file.write_text(s[:pos] + " trials++;" + s[pos:])

binary = build / "check"
subprocess.run(["cc", "-std=c11", "-D_POSIX_C_SOURCE=200809L", "-D_DARWIN_C_SOURCE", "-O2",
                "-ffp-contract=off", "-I", str(src), str(checks / "test.c"), "-lm", "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
if (build / "results.bin").exists():
    data = (build / "results.bin").read_bytes()
    assert data
    print("MATCH|" + hashlib.sha256(data).hexdigest())
