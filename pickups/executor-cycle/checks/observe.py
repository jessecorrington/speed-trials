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


import gc
import weakref
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
sys.path.insert(0, str(src))
from tqdm.contrib.concurrent import thread_map
from tqdm.std import tqdm

bars, pools, attached, advances = [], [], [], []


class Pool(ThreadPoolExecutor):
    def __enter__(self):
        pools.append(weakref.ref(self))
        return super().__enter__()

    def __exit__(self, *args):
        attached.append(int("submit" in vars(self)))
        return super().__exit__(*args)


class Bar(tqdm):
    monitor_interval = 0

    def __enter__(self):
        bars.append(weakref.ref(self))
        return super().__enter__()

    def update(self, n=1):
        advances.append(n)
        return super().update(n)


def invoke(fn, values):
    return thread_map(fn, values, max_workers=1, tqdm_class=Bar, disable=True)


with patch("concurrent.futures.ThreadPoolExecutor", Pool):
    gc.collect()
    gc.disable()
    try:
        for values in ([1, 2], [], [4], [7, 8, 9]):
            assert invoke(str, values) == list(map(str, values))
        assert len(bars) == len(pools) == 4 and advances == [1] * 6
        count("Successful maps", "executors still reachable before cyclic GC", sum(x() is not None for x in pools))
        count("Progress", "bars still reachable before cyclic GC", sum(x() is not None for x in bars))
        count("Callbacks", "completed updates", sum(advances))
    finally:
        gc.enable()
    gc.collect()
    assert not any(x() is not None for x in pools + bars)
    count("After collection", "surviving executors and bars", sum(x() is not None for x in pools + bars))
    try:
        invoke(lambda i: 1 // i, [0])
    except ZeroDivisionError:
        pass
    else:
        raise AssertionError("worker error was swallowed")
    count("Worker error", "submit wrappers present at shutdown", attached[-1])
