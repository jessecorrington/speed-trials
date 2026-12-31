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


import torch

sys.path.insert(0, str(src))
from mingpt.model import GPT

torch.set_num_threads(1)
torch.use_deterministic_algorithms(True)
torch.manual_seed(7)
cfg = GPT.get_default_config()
cfg.model_type = None
cfg.n_layer, cfg.n_head, cfg.n_embd = 3, 2, 32
cfg.vocab_size, cfg.block_size = 64, 16
net = GPT(cfg)
tokens = torch.arange(32).reshape(2, 16)
targets = (tokens + 1) % 64
weights = {t.untyped_storage().data_ptr() for t in list(net.parameters()) + list(net.buffers())}


def run(enabled, train):
    net.train(train)
    net.checkpoint_blocks = enabled
    net.zero_grad(set_to_none=True)
    torch.manual_seed(222)
    saved = {}

    def remember(tensor):
        storage = tensor.untyped_storage()
        if storage.data_ptr() not in weights:
            saved[storage.data_ptr()] = storage.nbytes()
        return tensor

    with torch.autograd.graph.saved_tensors_hooks(remember, lambda t: t):
        logits, loss = net(tokens, targets)
    assert torch.isfinite(loss)
    loss.backward()
    assert all(p.grad is not None and torch.isfinite(p.grad).all() for p in net.parameters())
    return (sum(saved.values()), [logits.detach(), loss.detach(), torch.get_rng_state(),
                                  *[p.grad.detach().clone() for p in net.parameters()]])


for name, training in (("Training with dropout", True), ("Evaluation with gradients", False)):
    n, plain = run(False, training)
    m, checked = run(True, training)
    assert all(torch.equal(a, b) for a, b in zip(plain, checked, strict=True))
    if not training:
        assert n == m
    count(name, "non-model storage bytes saved for backward", m)
    print("MATCH|" + hashlib.sha256(b"".join(t.numpy().tobytes() for t in plain)).hexdigest())

net.train()
with torch.no_grad():
    torch.manual_seed(54)
    net.checkpoint_blocks = False
    original = net(tokens)[0]
    torch.manual_seed(54)
    net.checkpoint_blocks = True
    assert torch.equal(net(tokens)[0], original)
