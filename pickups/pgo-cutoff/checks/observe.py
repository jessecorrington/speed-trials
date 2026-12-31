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
if "cutoff" not in candidate:
    assert candidate == base, "Use Go 1.27.0 with a matching baseline selector"
assert "cutoff" not in base
env["TRIAL_PROFILE"] = str(src / "src/cmd/compile/default.pgo")
env["TRIAL_INLINE"] = str(src / "src/cmd/compile/internal/test/testdata/pgo/inline/inline_hot.pprof")
variant = build / "inl.go"
overlay = build / "check.json"
trial = build / "trial_test.go"
instrumented = candidate.replace("pgo.WeightInPercentage(", "trialPercent(")
variant.write_text(installed.read_text().replace(base, instrumented))
trial.write_text((checks / "test.go").read_text() + "\n" + base.replace("hotNodesFromCDF(", "trialOriginal(") + "\n")
overlay.write_text(json.dumps({"Replace": {
    str(installed): str(variant),
    str(installed.with_name("speedtrial_test.go")): str(trial),
}}))
subprocess.run(["go", "test", "-overlay", str(overlay), "-count=1", "-run", "^TestTrial$",
                "-v", "cmd/compile/internal/inline"], cwd=build, env=env, check=True)

# Rebuild the compiler with this selector, without instrumentation.
# Compile the public inline fixture with PGO off, its matching profile and
# an unrelated profile. Never execute the workload or train a new profile.
variant = build / "clean.go"
variant.write_text(installed.read_text().replace(base, candidate))
overlay = build / "compiler.json"
overlay.write_text(json.dumps({"Replace": {str(installed): str(variant)}}))
cc = build / "compile"
go("build", "-pgo=off", "-overlay", str(overlay), "-o", str(cc), "cmd/compile")
cfg = build / "importcfg"
cfg.write_text("packagefile time=" + go("list", "-export", "-f", "{{.Export}}", "time").strip() + "\n")
unit = Path(env["TRIAL_INLINE"]).with_name("inline_hot.go")
(build / unit.name).write_bytes(unit.read_bytes())
for label, training in [("Off", None), ("Matched", env["TRIAL_INLINE"]), ("Shifted", env["TRIAL_PROFILE"])]:
    out = build / (label + ".o")
    flags = ["-pgoprofile", training] if training is not None else []
    subprocess.run([cc, "-trimpath", str(build) + "=>trial", "-p", "example.com/pgo/inline", "-importcfg", cfg, *flags,
                    "-o", out, unit.name], cwd=build, env=env, check=True)
    assembly = go("tool", "objdump", "-s", "example.com/pgo/inline.A$", str(out))
    assert "inline.A" in assembly
    calls = len(re.findall(r"CALL.*BS[)]?\.NS", assembly))
    listing = go("tool", "nm", "-size", str(out))
    size = int(next(s.split()[1] for s in listing.splitlines() if s.endswith(" T example.com/pgo/inline.A")))
    count(label + " calls", "direct calls to BS.NS in A", calls)
    count(label + " code", "machine code bytes in A", size)
    assert (calls == 0) == (label == "Matched")
    print("MATCH|" + hashlib.sha256(assembly.encode()).hexdigest())
