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


from unittest.mock import patch
import tempfile
sys.path.insert(0, str(src))
from subword_nmt import learn_bpe as bpe

tempfile.tempdir = str(build)
pools, jobs = [], []


class InOrder:
    def __init__(self, processes):
        pools.append(processes)

    def apply_async(self, fn, args):
        jobs.append(args[-2:])
        # Real file ranges and worker implementation, deterministic scheduler.
        fn(*args)

    def close(self):
        pass

    def join(self):
        pass


with patch.object(bpe, "Pool", InOrder):
    for label, data in [
        ("Long line", "alpha βeta " * 40 + "\n"),
        ("Even lines", "a b c d\n" * 16),
        ("Skew", "a b\r\n" + "猫🚃 " * 64 + "\r\nc d"),
        ("Tiny", "z"),
        ("No input", ""),
        ("No newline", "a b " * 48),
    ]:
        path = build / "words"
        path.write_bytes(data.encode("utf-8"))
        for as_bytes in (False, True):
            mode = "rb" if as_bytes else "r"
            jobs.clear()
            pools.clear()
            with bpe.open_file(str(path), mode) as inp:
                serial = bpe.get_vocabulary(inp, is_bytes=as_bytes)
            with bpe.open_file(str(path), mode) as inp:
                parallel = bpe.get_vocabulary(inp, is_bytes=as_bytes, num_workers=8)
            assert list(parallel.items()) == list(serial.items())
            assert pools == [len(jobs)]
            assert len(list(build.iterdir())) == 1
            if not as_bytes:
                count(label, "requested pool processes", pools[0])
                count(label + " partials", "temporary counter files", len(jobs))
