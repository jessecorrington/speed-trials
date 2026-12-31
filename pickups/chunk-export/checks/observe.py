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


import ast
import io
import os
from types import SimpleNamespace
import warnings
from unittest.mock import Mock

# Exercise only the two download helpers. No model imports or network.
module = ast.parse((src / "whisper/convert.py").read_text())
module.body = [f for f in module.body if isinstance(f, ast.FunctionDef)
               and f.name in ("_file_sha256", "_download")]
calls = []


class TracedReader:
    def __init__(self, source):
        self.source = source

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.source.close()

    def read(self, *args):
        data = self.source.read(*args)
        calls.append(len(data))
        return data


def traced(path, mode):
    assert Path(path).parent == build and mode in ("rb", "wb")
    stream = open(path, mode)
    return TracedReader(stream) if mode == "rb" else stream


class Response(io.BytesIO):
    def info(self):
        return {"Content-Length": str(len(self.getvalue()))}


class Progress:
    def __init__(self, **kwargs):
        self.left = kwargs["total"]

    def update(self, amount):
        self.left -= amount

    def __enter__(self):
        return self

    def __exit__(self, *args):
        assert not self.left


request = Mock()
scope = dict(os=os, hashlib=hashlib, open=traced, warnings=warnings,
             urllib=SimpleNamespace(request=request), tqdm=Progress)
exec(compile(module, "whisper/convert.py", "exec"), scope)
download = scope["_download"]
for label, size in (("Large", 4 * 1024 ** 2 + 17), ("Small", 511), ("Empty", 0)):
    data = b"x" * size
    path = build / (label + ".pt")
    url = "https://example.invalid/" + hashlib.sha256(data).hexdigest() + "/" + path.name
    for case in ("New", "Cached", "Replaced", "Bad source"):
        if case == "Replaced":
            path.write_bytes(b"old")
        elif case == "Bad source":
            path.rename(path.with_suffix(".saved"))
        request.reset_mock()
        request.urlopen.return_value = Response(b"invalid" if case == "Bad source" else data)
        calls.clear()
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            try:
                result = download(url, str(build))
            except RuntimeError as exc:
                assert case == "Bad source" and "checksum" in str(exc)
            else:
                assert case != "Bad source" and Path(result) == path
                assert path.read_bytes() == data
        assert len(caught) == int(case == "Replaced")
        assert request.urlopen.call_count == int(case != "Cached")
        if case in ("New", "Cached"):
            assert sum(calls) == size
            count(label + " " + case, "largest checksum read in bytes", max(calls))
            count(label + " " + case + " calls", "nonempty reads", sum(n > 0 for n in calls))
