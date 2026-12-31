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


import sysconfig
folder = src / "src/libImaging"
text = (folder / "Storage.c").read_text()
begin = text.index("#define IMAGING_PAGE_SIZE")
end = text.index("/* Block Storage Type */", begin)
# Compile the actual array storage section, separate from Python's extension module.
(build / "array_storage.inc").write_text(text[begin:end])
if sysconfig.get_config_var("Py_GIL_DISABLED"):
    raise SystemExit("Use a standard CPython build for this single-threaded fixture")
binary = build / "trial"
subprocess.run(["cc", "-std=c11", "-O2", "-I", folder, "-I", sysconfig.get_paths()["include"],
                "-I", build, checks / "test.c", "-o", binary], cwd=build, check=True)
subprocess.run([binary], cwd=build, check=True)
