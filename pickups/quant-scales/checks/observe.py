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


from dataclasses import asdict
import inspect
import json
import numpy as np
import mlx.core as mx
from mlx.utils import tree_flatten
sys.path.insert(0, str(src / "clip"))
from model import CLIPConfig, CLIPTextConfig, CLIPVisionConfig, CLIPModel

if not mx.metal.is_available():
    raise SystemExit("Run the Metal check on an Apple GPU")
mx.set_default_device(mx.gpu)
mx.random.seed(76)
config = CLIPConfig(CLIPTextConfig(1,64,128,4,12,128,1e-5),
                    CLIPVisionConfig(1,64,128,4,3,16,4,1e-5), 48)
model = CLIPModel(config)
weights = dict(tree_flatten(model.parameters()))
for key in weights:
    if "patch_embedding.weight" in key:
        weights[key] = weights[key].transpose(0, 3, 1, 2)
mx.save_safetensors(str(build / "model.safetensors"), weights)
(build / "config.json").write_text(json.dumps(asdict(config)))
load = CLIPModel.from_pretrained
enabled = "weight_bits" in inspect.signature(load).parameters
tokens = mx.array([[1, 21, 127, 0], [3, 16, 52, 127], [6, 60, 127, 0]])
pixels = mx.random.normal((3, 16, 16, 3))


def embeddings(m):
    out = m(input_ids=tokens, pixel_values=pixels)
    return [np.asarray(out.image_embeds), np.asarray(out.text_embeds)]


ref = embeddings(model)
for bits in (4, 8, None):
    candidate = load(str(build), **({"weight_bits": bits} if enabled else {}))
    state = dict(tree_flatten(candidate.parameters()))
    mx.eval(state)
    scales = {k: v for k, v in state.items() if k.endswith((".scales", ".biases"))}
    assert bool(scales) == bool(enabled and bits)
    for actual, expected in zip(embeddings(candidate), ref):
        assert actual.shape == (3, 48) and np.isfinite(actual).all()
        if not (enabled and bits):
            np.testing.assert_array_equal(actual, expected)
        else:
            cos = np.sum(expected * actual, axis=1)
            print(bits, "minimum cosine", cos.min())
            assert np.all(cos > (0.97 if bits == 4 else 0.999))
    label = f"{bits} bit" if bits else "Default"
    count(label, "parameter bytes including metadata", sum(a.nbytes for a in state.values()))
    count(label + " overhead", "scale and bias table bytes", sum(v.nbytes for v in scales.values()))
    count(label + " output", "embedding vectors", 6)
if enabled:
    try:
        load(str(build), weight_bits=5)
    except ValueError as exc:
        assert "weight_bits" in str(exc)
    else:
        raise AssertionError("invalid width accepted")
