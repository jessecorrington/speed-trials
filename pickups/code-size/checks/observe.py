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
import tarfile

# Use the reviewed, lockfile-pinned package locally. Do not fetch it here.
name = os.environ.get("SPEED_TRIALS_PBF")
if not name:
    raise SystemExit("Point SPEED_TRIALS_PBF at the reviewed pbf-4.0.1.tgz from package-lock.json")
import base64
import json
blob = Path(name)
expected = json.loads((src / "package-lock.json").read_text())["packages"]["node_modules/pbf"]["integrity"]
assert "sha512-" + base64.b64encode(hashlib.sha512(blob.read_bytes()).digest()).decode() == expected
with tarfile.open(blob) as archive:
    code = archive.extractfile("package/index.js").read()
assert hashlib.sha256(code).hexdigest() == "2ed4c1b4184b61946771788c6c6691bf4e683b751f9d9189236e3e5b7ac329fd"
(build / "pbf.mjs").write_bytes(code)
subprocess.run(["node", str(checks / "test.cjs"), str(src)], cwd=build, check=True)
