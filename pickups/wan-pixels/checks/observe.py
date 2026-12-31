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


import importlib.util
import numpy as np
from PIL import Image
import mlx.core as mx

spec = importlib.util.spec_from_file_location("wan_clip", src / "video/wan2.1/wan/clip.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
constructor = mx.array
if not mx.metal.is_available():
    raise SystemExit("Select a machine with Metal for the GPU and CPU comparison")


def check(mode, height, width):
    data = np.arange(height * width * len(mode), dtype=np.uint8)
    picture = Image.frombytes(mode, (width, height), data.tobytes())
    image = build / "input.png"
    picture.save(image)
    original = np.array(picture.convert("RGB").resize((224, 224), Image.BICUBIC))
    mean = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32)
    std = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32)
    expected = ((original.astype(np.float32) / 255.0 - mean) / std)[None]
    sizes = []

    def tracked(x, *args, **kwargs):
        result = constructor(x, *args, **kwargs)
        sizes.append(result.nbytes)
        return result

    mx.array = tracked
    try:
        actual = mod.preprocess_clip_image(str(image))
    finally:
        mx.array = constructor
    assert actual.shape == (1, 224, 224, 3) and actual.dtype == mx.float32
    dot = build / "graph.dot"
    mx.export_to_dot(str(dot), actual)
    if hasattr(mod, "_normalize_clip"):
        graph = dot.read_text()
        assert "Compiled" in graph and "Subtract" in graph and "Divide" in graph
    got = np.asarray(actual)
    np.testing.assert_allclose(got, expected, atol=5e-7, rtol=0)
    print("max difference", float(np.abs(got - expected).max()))
    return max(sizes), sum(sizes) - max(sizes)


for device in (mx.gpu, mx.cpu):
    mx.set_default_device(device)
    image, constants = check("RGB", 224, 224)
    assert check("RGBA", 31, 55) == check("L", 311, 287) == (image, constants)
    if device == mx.gpu:
        count("RGB pixels", "input bytes passed to MLX", image)
        count("Mean and deviation", "input bytes passed to MLX", constants)
