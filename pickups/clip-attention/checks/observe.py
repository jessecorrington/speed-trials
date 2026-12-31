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


import numpy as np
import mlx.core as mx
sys.path.insert(0, str(src / "clip"))
from model import Attention

if not mx.metal.is_available():
    raise SystemExit("This test includes Metal")
mx.random.seed(107)


def check(n, m, vdim, masked):
    layer = Attention(128, 2, value_dims=vdim, bias=True)
    q, k, v = [mx.random.normal((1, l, 128)) for l in (n, m, m)]
    mask = mx.triu(mx.full((n, m), -1000.0), k=1) if masked else None
    mx.eval(layer.parameters(), q, k, v)

    def plain(x):
        a = layer.q_proj(x).reshape(1, n, 2, -1).transpose(0, 2, 1, 3)
        b = layer.k_proj(k).reshape(1, m, 2, -1).transpose(0, 2, 3, 1)
        c = layer.v_proj(v).reshape(1, m, 2, -1).transpose(0, 2, 1, 3)
        scores = (a * 0.125) @ b
        if mask is not None:
            scores = scores + mask
        y = mx.softmax(scores, axis=-1) @ c
        return layer.out_proj(y.transpose(0, 2, 1, 3).reshape(1, n, -1))

    forward = lambda x: layer(x, k, v, mask)
    y = forward(q)
    dot = build / "attention.dot"
    mx.export_to_dot(str(dot), y)
    graph = dot.read_text()
    names = [s.split('"')[1] for s in graph.splitlines() if 'shape=rectangle' in s]
    print("graph", names)
    expected, got = np.asarray(plain(q)), np.asarray(y)
    np.testing.assert_allclose(got, expected, rtol=1e-4, atol=3e-6)
    gradient = lambda f: np.asarray(mx.grad(lambda a: mx.sum(f(a) ** 2))(q))
    np.testing.assert_allclose(gradient(forward), gradient(plain), rtol=1e-4, atol=3e-6)
    return names


for device in (mx.gpu, mx.cpu):
    mx.set_default_device(device)
    for label, args in [("Vision", (65, 65, 128, False)),
                        ("Causal mask", (65, 65, 128, True)),
                        ("Different width", (11, 13, 32, False)),
                        ("Cross attention", (11, 13, 128, False))]:
        labels = check(*args)
        if device == mx.gpu:
            count(label, "explicit softmax graph nodes", sum(x.startswith("Softmax") for x in labels))
            if label == "Vision":
                count("Vision fused path", "attention primitives", sum("Attention" in x for x in labels))
