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
    raise SystemExit("Use an Arm64 host with NEON to compare the two builds")
for flags in ([], ["-DNO_MANUAL_VECTORIZATION"]):
    exe = build / ("plain" if flags else "native")
    subprocess.run(["c++", "-std=c++14", "-O2", *flags, "-I", src, checks / "test.cpp",
                    "-o", exe], check=True)
    subprocess.run([exe], check=True)
