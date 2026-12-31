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
import shutil
destination = src / "encoding/rle/paired_boolean_test.go"
assert not destination.exists()
shutil.copyfile(checks / "test.go", destination)
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run",
                "^Test(BooleanRunsAfterLiteral|BooleanRunValueIsZeroOrOne|BooleanRoundTrip|Trial)$",
                "./encoding/rle"], cwd=src, check=True,
               env=dict(os.environ, GOWORK="off", GOPROXY="off", GOTOOLCHAIN="local"))
