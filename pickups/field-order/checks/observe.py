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
import json
import re
import shutil
env = dict(os.environ, GOWORK="off", GOPROXY="off", GOTOOLCHAIN="local")
pkg = Path("net/http/internal/http2")
goroot = Path(subprocess.check_output(["go", "env", "GOROOT"], text=True, env=env).strip())
pin = src / "src" / pkg
installed = goroot / "src" / pkg

# Overlay only the pinned writer and its positional initializer sites.
# Require the installed package to match at every modified location.
source = (pin / "write.go").read_text()
old = (installed / "write.go").read_text()
before = "\tstreamID  uint32\n\tp         []byte\n\tendStream bool"
after = "\tp         []byte\n\tstreamID  uint32\n\tendStream bool"
assert before in old and source.replace(after, before) == old, "Use matching Go 1.27.0 sources"
paths = {str(installed / "write.go"): str(pin / "write.go"),
         str(installed / "trial_test.go"): str(checks / "test.go")}
for name in ["server.go", "writesched_test.go"]:
    original = (installed / name).read_text()
    matches = lambda s: re.findall(r"writeData\{[^\n}]+\}", s)
    a, b = matches(original), matches((pin / name).read_text())
    assert len(a) == len(b) and a
    for x, y in zip(a, b):
        assert x == y.replace("streamID: ", "").replace("p: ", "").replace("endStream: ", "")
        original = original.replace(x, y)
    (build / name).write_text(original)
    paths[str(installed / name)] = str(build / name)
overlay = build / "overlay.json"
overlay.write_text(json.dumps({"Replace": paths}))
subprocess.run(["go", "test", "-overlay", str(overlay), "-count=1", "-v", "-run",
                "^(TestTrial|TestFrameWriteRequest.*|TestRoundRobinScheduler|TestWriteData)$",
                str(pkg)], cwd=build, env=env, check=True)
