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
from tinydb import TinyDB, where, utils
from tinydb.table import Table
from tinydb.storages import MemoryStorage
from functools import partial

weighted = getattr(utils, "WeightedLRUCache", None)


def make(limit):
    if weighted is not None:
        return weighted(3, max_weight=limit, weigh=len)
    return utils.LRUCache(3)


for size in (60, 8, 100):
    c = make(64)
    for name, n in [("a", 16), ("b", 16)]:
        c[name] = b"x" * n
    assert c.get("a") == b"x" * 16
    c["c"] = b"q" * size
    assert c.lru == ((["c"] if size == 60 else ["b", "a"]) if weighted and size >= 60 else ["b", "a", "c"])
    count(f"{size} byte insert", "cached payload bytes", sum(map(len, c.cache.values())))
    c["a"] = b"y" * 64
    assert c["a"] == b"y" * 64
    c["a"] = b"z" * 65
    if weighted:
        assert "a" not in c
    c.clear()
    for k in "efgh":
        c[k] = b""
    assert c.lru == ["f", "g", "h"]
    del c["g"]
    c["f"] = b"x" * 64
    assert c.lru == ["h", "f"]

if weighted:
    bad = weighted(3, max_weight=10, weigh=lambda v: v)
    bad["ok"] = 8
    for x in [-1, 1.5]:
        try:
            bad["ok"] = x
        except ValueError:
            assert bad["ok"] == 8
        else:
            raise AssertionError("invalid weight")
    class SmallTable(Table):
        query_cache_class = partial(weighted, max_weight=64, weigh=lambda rows: sum(len(r["buf"]) for r in rows))
    class SmallDB(TinyDB):
        table_class = SmallTable
else:
    SmallDB = TinyDB

with SmallDB(storage=MemoryStorage) as db:
    db.insert_multiple([{"group": i, "buf": "a" * 32} for i in range(4)])
    for k in (1, 2, 3, 1):
        rows = db.search(where("group") == k)
        assert [r["group"] for r in rows] == [k]
    count("Three distinct queries", "cached ASCII payload bytes",
          sum(len(r["buf"]) for rows in db.table("_default")._query_cache.cache.values() for r in rows))
    db.insert({"group": 1, "buf": "hi"})
    assert len(db.search(where("group") == 1)) == 2
