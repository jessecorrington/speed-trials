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


from types import SimpleNamespace
import numpy as np
import mlx.core as mx
sys.path.insert(0, str(src / "gcn"))
import datasets
from gcn import GCN, GCNLayer

mx.set_default_device(mx.cpu)
mx.random.seed(42)
datasets.download_cora = lambda: None
cfg = SimpleNamespace(nodes_path="nodes", edges_path="edges", sparse_adjacency=False)
for n, full in [(64, False), (8, True)]:
    Path("nodes").write_text("".join(f"{i} {i % 3} {i % 7} L{i % 2}\n" for i in range(n)))
    edges = ([(i, j) for i in range(n) for j in range(n) if j != i] if full else
             [(i, i+1) for i in range(n-2)] + [(0, 1), (1, 0), (2, 2)])
    Path("edges").write_text("".join(f"{i} {j}\n" for i, j in edges))
    cfg.sparse_adjacency = False
    x, _, dense = datasets.load_data(cfg)
    cfg.sparse_adjacency = True
    x2, _, adj = datasets.load_data(cfg)
    mx.eval(x2, x, dense, adj)
    arrays = list(adj) if isinstance(adj, tuple) else [adj]
    count(f"{n} nodes", "adjacency bytes", sum(a.nbytes for a in arrays))
    count(f"{n} node features", "feature bytes", x2.nbytes)
    layers = [GCNLayer(2, 3), GCN(2, 5, 3, nb_layers=1, dropout=0.0)]
    for layer in layers:
        layer.eval()
        f = lambda a: layer(a, adj)
        target = lambda a: layer(a, dense)
        for actual in [f(x2), mx.compile(f)(x2)]:
            np.testing.assert_allclose(np.array(actual), np.array(target(x)), rtol=2e-5, atol=2e-5)
        grad = lambda fn, a: mx.grad(lambda b: mx.sum(fn(b) ** 2))(a)
        np.testing.assert_allclose(np.array(grad(f, x2)), np.array(grad(target, x)), rtol=5e-5, atol=5e-5)
