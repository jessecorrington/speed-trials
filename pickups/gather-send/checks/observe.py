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


import socket
from types import SimpleNamespace
sys.path.insert(0, str(src))
import redis.connection as rc

if not hasattr(socket.socket, "sendmsg"):
    raise SystemExit("Use a Unix platform with socketpair and sendmsg")


class Plain(socket.socket):
    def sendall(self, data, *args):
        calls.append(("sendall", len(data)))
        return super().sendall(data, *args)

    def sendmsg(self, parts, *args):
        calls.append(("sendmsg", len(parts)))
        if partial:
            parts = [parts[0], parts[1][:3]]
        return super().sendmsg(parts, *args)


class Wrapped(Plain):
    def sendmsg(self, *_):
        raise AssertionError("unexpected gather on wrapped transport")


conn = rc.Connection()
# Keep the source's exact-type guard. Only substitute the module-local
# type used by this disposable script. The underlying socketpair is real.
rc.socket = SimpleNamespace(socket=Plain, timeout=socket.timeout, SHUT_RDWR=socket.SHUT_RDWR)
packed = conn.pack_command("SET", "test-key", b"x" * 7000)
assert len(packed) == 3 and all(isinstance(p, bytes) for p in packed)
for title, vector, kind, timeout, partial in [
    ("Packed SET", packed, Plain, None, False),
    ("Partial write", packed, Plain, None, True),
    ("Timeout socket", packed, Plain, 1, False),
    ("Wrapped", packed, Wrapped, None, False),
    ("One piece", [b"PING\r\n"], Plain, None, False),
    ("Empty slices", [b"", b"one", b"", b"two"], Plain, None, False),
    ("Borrowed", [b"a", memoryview(b"b")], Plain, None, False),
    ("Many", [b"y"] * 17, Plain, None, False),
]:
    calls = []
    a, b = socket.socketpair()
    with b, kind(fileno=a.detach()) as writer:
        writer.settimeout(timeout)
        conn._sock = writer
        conn._needs_auth = False
        from concurrent.futures import ThreadPoolExecutor
        b.settimeout(5)
        with b.makefile("rb") as stream, ThreadPoolExecutor(max_workers=1) as pool:
            read = pool.submit(stream.read)
            conn.send_packed_command(vector, check_health=False)
            writer.shutdown(socket.SHUT_WR)
            assert read.result() == b"".join(vector)
        conn._sock = None
    count(title, "Python socket write calls", len(calls))
conn._sock = None
