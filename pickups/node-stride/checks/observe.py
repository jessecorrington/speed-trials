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
# Compile only the pinned reader, its upstream unit tests and the fixture.
source = src / "src" / "cmd" / "go" / "internal" / "imports"
for path in [source / "read.go", source / "read_test.go", checks / "test.go"]:
    shutil.copyfile(path, build / ("trial_test.go" if path.name == "test.go" else path.name))
env = dict(os.environ, GOWORK="off", GOPROXY="off", GOTOOLCHAIN="local")
subprocess.run(["go", "test", "-count=1", "-v", "read.go", "read_test.go", "trial_test.go"],
               cwd=build, env=env, check=True)
