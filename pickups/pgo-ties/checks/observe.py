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


import json
import os

env = dict(os.environ, GOWORK="off", GOPROXY="off", GOTOOLCHAIN="local")
go = lambda *args: subprocess.check_output(["go", *args], cwd=build, env=env, text=True)
goroot = Path(go("env", "GOROOT").strip())
relative = Path("src/cmd/compile/internal/inline/inl.go")
installed = goroot / relative
def selector(s):
    start = s.index("func hotNodesFromCDF(")
    return s[start:s.index("\n}", start) + 2]

# Run the pinned selector in the installed compiler's inline package.
# The overlay never edits GOROOT. Its baseline must match the source pin.
candidate = selector((src / relative).read_text())
base = selector(installed.read_text())
import re
if "weight class." not in candidate:
    assert candidate == base, "Use Go 1.27.0 with a matching baseline selector"
assert "edges[:end]" not in base
(build / "selector").mkdir()
changed = build / "selector/inl.go"
changed.write_text(installed.read_text().replace(base, candidate))
overlay = build / "overlay.json"
overlay.write_text(json.dumps({"Replace": {
    str(installed): str(changed),
    str(installed.with_name("speedtrial_test.go")): str(checks / "test.go"),
}}))
env["TRIAL_PROFILE"] = str(src / "src/cmd/compile/default.pgo")
subprocess.run(["go", "test", "-overlay", str(overlay), "-count=1", "-run", "^TestTrial$",
                "-v", "cmd/compile/internal/inline"], cwd=build, env=env, check=True)
# Independent control. Build upstream's compiler fixture with the published
# training profile and with PGO disabled. Do not execute or train the program.
fixture = src / "src/cmd/compile/internal/test/testdata/pgo/inline"
(build / "go.mod").write_text("module example.com/pgo/inline\ngo 1.19\n")
for name in ("inline_hot.go", "inline_hot_test.go"):
    (build / name).write_bytes((fixture / name).read_bytes())
for label, name in [("Off", "off"), ("On", str(fixture / "inline_hot.pprof"))]:
    binary = build / label
    go("test", "-c", "-pgo=" + name, "-o", str(binary), ".")
    assembly = go("tool", "objdump", "-s", "example.com/pgo/inline.A$", str(binary))
    assert "inline.A" in assembly
    calls = len(re.findall(r"CALL.*BS[)]?\.NS", assembly))
    count("Installed PGO " + label, "direct calls to BS.NS in A", calls)
