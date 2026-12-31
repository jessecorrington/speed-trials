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
sys._called_from_test = True
from sqlite_utils import Database

db = Database(memory=True)
db.execute('create table "my_posts" (body text)')
db.execute('create table "myXposts" (body text)')
db.execute("create virtual table unrelated using fts5(body, content=[myXposts])")
raw = db.execute
read = []


class Meter:
    def __init__(self, cur):
        self.cur = cur

    def fetchone(self):
        row = self.cur.fetchone()
        if row is not None:
            read.append(row[0])
        return row

    def fetchall(self):
        rows = self.cur.fetchall()
        read.extend(r[0] for r in rows)
        return rows


def query(sql, *a, **kw):
    cur = raw(sql, *a, **kw)
    if "SELECT name FROM sqlite_master" in sql and "rootpage = 0" in sql:
        return Meter(cur)
    return cur


db.execute = query
for n in range(9):
    if n:
        db.execute(f"create virtual table search_{n} using fts5(body, content=[my_posts])")
    if n in (0, 1, 8):
        read.clear()
        first = db["my_posts"].detect_fts()
        assert first == ("search_1" if n else None)
        count(f"{n} matching indexes", "names fetched", len(read))
assert db["myXposts"].detect_fts() == "unrelated"
assert db["search_2"].detect_fts() == "search_2"
db.execute('drop table search_1')
assert db["my_posts"].detect_fts() == "search_2"
db.conn.close()
