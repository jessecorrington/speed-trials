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


unix = src / "bolt_unix.go"
code = unix.read_text()
marker = "err = unix.Madvise(b, syscall.MADV_RANDOM)"
assert code.count(marker) == 1
unix.write_text(code.replace(marker, """if db.IsReadOnly() {
			TrialReadHints++
		} else {
			TrialWriteHints++
		}
		""" + marker) + "\nvar TrialReadHints, TrialWriteHints int\n")
import os
fixture = src / "cmd/bbolt/command" / "speedtrial_test.go"
assert not fixture.exists()
fixture.write_bytes((checks / "test.go").read_bytes())
subprocess.run(["go", "test", "-mod=readonly", "-count=1", "-v", "-run", "^TestTrial$", "./cmd/bbolt/command"],
               cwd=src, env=dict(os.environ, GOWORK="off", GOPROXY="off"), check=True)
