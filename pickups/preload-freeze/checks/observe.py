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
import os
import threading
sys.path.insert(0, str(src))
from gunicorn.app.base import BaseApplication
from gunicorn.arbiter import Arbiter

if not hasattr(os, "fork") or sys.implementation.name != "cpython":
    raise SystemExit("Use a single-threaded POSIX CPython process")


class Application(BaseApplication):
    def load_config(self):
        pass

    def load(self):
        self.records = [[i, i+1] for i in range(192)]
        return self.records


for requested in (False, True):
    app = Application()
    app.cfg.set("preload_app", True)
    if "preload_freeze" in app.cfg.settings:
        app.cfg.set("preload_freeze", requested)
    server = Arbiter(app)
    assert len(app.records) == 192 and app.records[-1][0] == 191
    ids = {id(r) for r in app.records}
    assert threading.active_count() == 1
    rd, wr = os.pipe()
    pid = os.fork()
    if pid == 0:
        try:
            os.close(rd)
            active = len(ids.intersection(map(id, gc.get_objects())))
            gc.collect()
            assert len(app.records) == 192 and app.records[5] == [5, 6]
            app.records[0][0] = -1
            os.write(wr, str(active).encode("ascii"))
            os._exit(0)
        except BaseException:
            os._exit(1)
    os.close(wr)
    data = os.read(rd, 32)
    os.close(rd)
    assert os.waitpid(pid, 0)[1] == 0 and app.records[0][0] == 0
    count("Freeze requested" if requested else "Default", "inherited records on cyclic GC lists", int(data))
    if requested:
        count("Parent records", "unchanged records", sum(r[0] == i for i, r in enumerate(app.records)))
    gc.unfreeze()
