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
db.execute('create table place ("name" text, "seq" integer, "weird column" text, primary key(seq,name))')
db.execute('insert into place values ("A", 2, "B")')
db.execute('insert into place values ("C", 1, "D")')
db.execute('create table heap (v text)')
db.execute("insert into heap values ('ok')")
db.execute("create view listed as select * from place")
trace = []
db.conn.set_trace_callback(trace.append)


def observe(title, table):
    trace.clear()
    result = list(db[table].pks_and_rows_where(order_by="1"))
    count(title, "table_info queries", sum("table_info(" in q.lower() for q in trace))
    if title == "Compound key":
        count("Data selects", "row queries", sum(' from "place"' in q.lower() for q in trace))
    return result


actual = observe("Compound key", "place")
assert actual == [((2, 'A'), {'name': 'A', 'seq': 2, 'weird column': 'B'}),
                  ((1, 'C'), {'name': 'C', 'seq': 1, 'weird column': 'D'})]
assert observe("Implicit rowid", "heap") == [(1, {"rowid": 1, "v": "ok"})]
assert observe("Missing table", "absent") == []
db.execute('alter table place add column extra integer')
assert all(row['extra'] is None for _, row in observe("After DDL", "place"))
assert [key for key, _ in db["place"].pks_and_rows_where("seq < ?", [2], limit=1)] == [(1, 'C')]
import sqlite3
try:
    assert [key for key, _ in db["listed"].pks_and_rows_where()] == [None, None]
    mode = b"null"
except sqlite3.OperationalError as exc:
    assert "rowid" in str(exc)
    mode = b"no rowid"
print("MATCH|" + hashlib.sha256(mode).hexdigest())
db.conn.close()
