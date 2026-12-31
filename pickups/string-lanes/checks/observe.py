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
    raise SystemExit("Use a native AArch64 compiler and CPU for this paired check")
code = src / "cJSON.c"
asm = build / "parser.s"
subprocess.run(["cc", "-std=c89", "-S", "-O2", str(code), "-o", str(asm)], check=True)
s = code.read_text()
if "vld1q_u8(input_end)" in s:
    assert "umax" in asm.read_text().lower()
subprocess.run(["cc", "-std=c89", str(src / "tests/parse_string.c"),
                str(src / "tests/unity/src/unity.c"), "-lm", "-o", str(build / "strings")], check=True)
subprocess.run([build / "strings"], cwd=build, check=True)
anchor = "/* is escape sequence */"
assert s.count(anchor) == 1
s = s.replace(anchor, "trial_scalar++;\n            " + anchor)
s = s.replace("input_end += 16;", "trial_vector += 16;\n            input_end += 16;")
code.write_text(s)

binary = build / "check"
subprocess.run(["cc", "-std=c11", "-D_POSIX_C_SOURCE=200809L", "-D_DARWIN_C_SOURCE", "-O2",
                "-ffp-contract=off", "-I", str(src), str(checks / "test.c"), "-lm", "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
if (build / "results.bin").exists():
    data = (build / "results.bin").read_bytes()
    assert data
    print("MATCH|" + hashlib.sha256(data).hexdigest())

subprocess.run(["cc", "-std=c11", "-D_DARWIN_C_SOURCE", "-D_DEFAULT_SOURCE", "-O2",
                "-DCJSON_NO_NEON", "-I", str(src), str(checks / "test.c"), "-lm", "-o", str(binary)], check=True)
subprocess.run([binary], cwd=build, check=True)
assert data == (build / "results.bin").read_bytes()
