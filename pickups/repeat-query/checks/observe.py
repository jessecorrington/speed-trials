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


sys.path.insert(0, str(src))
from tinydb import where
from tinydb.table import Table
from tinydb.storages import MemoryStorage

copied = []


class Traced(list):
    def __getitem__(self, key):
        value = super().__getitem__(key)
        if isinstance(key, slice):
            copied.append(len(value))
        return value


tab = Table(MemoryStorage(), "objects", cache_size=2)
tab.insert_multiple([{"n": i} for i in range(256)])
for label, cutoff in (("Full", 256), ("One", 1), ("Empty", 0)):
    query = where("n") < cutoff
    first = tab.search(query)
    assert len(first) == cutoff
    first.clear()
    tab._query_cache[query] = Traced(tab._query_cache[query])
    copied.clear()
    assert tab.count(query) == cutoff
    count(label, "document references copied on count", sum(copied))
    count(label + " slices", "cache slices on count", len(copied))
    copied.clear()
    results = tab.search(query)
    assert len(results) == cutoff and copied == [cutoff]
    count(label + " search", "document references copied on search", sum(copied))

query = where("n") < 100
tab.clear_cache()
assert tab.count(query) == 100
tab.insert({"n": 9})
assert tab.count(query) == 101
tab.remove(query)
assert tab.count(query) == 0
assert tab.count(where("n").map(lambda v: v) >= 100) == 156


class Custom(Table):
    def search(self, cond):
        return [{"special": True}]


assert Custom(MemoryStorage(), "objects").count(query) == 1
