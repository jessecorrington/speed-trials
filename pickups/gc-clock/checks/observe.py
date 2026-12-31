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


import contextlib
import io
import sqlite3
sys.path.insert(0, str(src))
sys._called_from_test = True
assert "pdb" not in sys.modules
before = set(sys.modules)
from sqlite_utils.cli import cli

def invoke(args):
    out = io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
        cli.main(args=args, prog_name="sqlite-utils", standalone_mode=False)
    return out.getvalue()

for label in ("Cold", "Warm"):
    assert "convert" in invoke(["--help"])
    count(label + " help", "debugger modules imported", len({"pdb", "bdb", "cmd"} & set(sys.modules)))
    count(label + " imports", "additional modules loaded", len(set(sys.modules) - before))
    before = set(sys.modules)
path = build / "sample.db"
conn = sqlite3.connect(path)
with conn:
    conn.execute("create table t (name text)")
    conn.execute("insert into t values ('Chris')")
args = ["convert", str(path), "t", "name"]
invoke(args + ["value.upper()"])
assert conn.execute("select name from t").fetchone() == ("CHRIS",)
count("Normal conversion", "pdb modules loaded", int("pdb" in sys.modules))

# Never enter a debugger. Record the post-mortem callback on a local failure.
from click.testing import CliRunner
import pdb
calls = []
pdb.post_mortem = lambda tb: calls.append(tb)
sys.unraisablehook = lambda error: None
failed = CliRunner().invoke(cli, args + ["return len(value) / 0", "--pdb"])
assert failed.exit_code != 0 and len(calls) == 1 and calls[0] is not None
assert conn.execute("select name from t").fetchone() == ("CHRIS",)
count("Debug error", "post-mortem callbacks", len(calls))
conn.close()
