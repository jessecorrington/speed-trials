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
import inspect
import torch
sys.path.insert(0, str(src))
import export
from model import Transformer, ModelArgs

torch.manual_seed(99)
torch.set_num_threads(1)
args = dict(dim=16, n_layers=1, n_heads=2, n_kv_heads=1, vocab_size=32,
            hidden_dim=32, max_seq_len=16, multiple_of=8)
original = Transformer(ModelArgs(**args)).eval()
file = build / "weights.pt"
tokens = torch.tensor([[1, 3, 8]])
expected = original(tokens)
assert "mmap" in inspect.signature(torch.load).parameters
calls = []


class Reader:
    def __init__(self, raw):
        self.raw = raw

    def __getattr__(self, attr):
        return getattr(self.raw, attr)

    def get_storage_from_record(self, name, nbytes, dtype):
        calls.append(nbytes)
        return self.raw.get_storage_from_record(name, nbytes, dtype)


class Observed(torch.serialization._open_zipfile_reader):
    def __enter__(self):
        return Reader(super().__enter__())


state = {"_orig_mod." + k: v for k, v in original.state_dict().items()}
torch.save({"model": state, "model_args": args, "unused": torch.arange(65536, dtype=torch.float32)}, file)
for flag in [True, False]:
    opts = {"mmap": True} if flag and "mmap" in inspect.signature(export.load_checkpoint).parameters else {}
    calls.clear()
    with patch.object(torch.serialization, "_open_zipfile_reader", Observed):
        loaded = export.load_checkpoint(file, **opts)
    if not opts:
        assert sum(calls) >= 262144
    torch.testing.assert_close(loaded(tokens), expected, rtol=0, atol=0)
    for k,v in original.state_dict().items():
        torch.testing.assert_close(loaded.state_dict()[k], v, rtol=0, atol=0)
    count("Opt in" if flag else "Default path", "eager tensor record bytes", sum(calls))
    if flag:
        blob = build / "weights.bin"
        export.version1_export(loaded, str(blob))
        count("Serialized result", "export bytes", blob.stat().st_size)
        print("MATCH|" + hashlib.sha256(blob.read_bytes()).hexdigest())
