"""Exercise the local response buffer. No sockets, package install or timer."""
from pathlib import Path
import sys
import types
import io

root = Path(sys.argv[1]).resolve() / 'src'
# The checkout omits Hatch's generated release string. Nothing else is mocked.
version = types.ModuleType('urllib3._version')
version.__version__ = '2.99.0.dev0'
sys.modules[version.__name__] = version
sys.path.insert(0, str(root))
from urllib3 import response

if not Path(response.__file__).resolve().is_relative_to(root):
    raise SystemExit("expected urllib3 from the selected checkout")


def require(ok):
    if not ok:
        raise ValueError('buffer behavior changed')


def check():
    payload = bytes(range(71))
    for split in range(len(payload)+1):
        for step in (1, 2, 3, 11, 70, 71, 80):
            q = response.BytesQueueBuffer()
            q.put(payload[:split])
            q.put(payload[split:])
            require(q.get(0) == b'')
            for start in range(0, len(payload), step):
                data = q.get(step)
                require(type(data) is bytes and data == payload[start:start+step])
                require(len(q) == max(0, len(payload) - start - step))
            require(q.get_all() == b'')
    q = response.BytesQueueBuffer()
    q.put(payload)
    require(q.get(len(payload)) is payload)
    q.put(payload)
    require(q.get(1) == payload[:1] and q.get_all() == payload[1:])
    try:
        q.get(1)
    except RuntimeError:
        pass
    else:
        raise ValueError('empty read should fail')


def observe(label, chunk, step):
    payload = bytes(range(256)) * 256
    q = response.BytesQueueBuffer()
    for i in range(0, len(payload), chunk):
        q.put(payload[i:i+chunk])
    calls = 0
    original = response.io
    def counted():
        nonlocal calls
        calls += 1
        return io.BytesIO()
    # Replace the module's local name only, in this isolated process.
    response.io = types.SimpleNamespace(BytesIO=counted)
    try:
        for i in range(0, len(payload), step):
            out = q.get(step)
            require(type(out) is bytes and out == payload[i:i+step])
        require(len(q) == 0)
    finally:
        response.io = original
    print(f"OBS|{label}|BytesIO objects|{calls}")


check()
observe('One 64 KiB chunk', 65536, 1024)
observe('Across 512 B chunks', 512, 1024)
observe('Exact 1 KiB chunks', 1024, 1024)
observe('Uneven 1500 B chunks', 1500, 1024)
