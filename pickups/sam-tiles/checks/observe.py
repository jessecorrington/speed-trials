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
sys.path.insert(0, str(src / "segment_anything"))
from segment_anything import automatic_mask_generator as sam

if not mx.metal.is_available():
    raise SystemExit("This check needs the Metal backend")
mx.set_default_device(mx.gpu)
original = sam.batched_iou
tiles = []


def tracked(a, b):
    out = original(a, b)
    tiles.append(out.nbytes)
    return out


sam.batched_iou = tracked
for n in [1, 127, 128, 129, 513]:
    for case in ["grid", "overlap", "same box", "equal scores"]:
        start = np.arange(n, dtype=np.float32)
        if case == "overlap":
            start %= 131
        if case == "same box":
            start.fill(0)
        boxes = mx.array(np.stack([start, start, start + 4, start + 4], axis=1))
        scores = mx.arange(n, dtype=mx.float32)
        if case == "equal scores":
            scores = scores % 9
        order = mx.argsort(-scores)
        ordered = boxes[order]
        overlap = np.array(original(ordered, ordered) - mx.eye(n))
        for threshold in (0.0, 0.5, 1.0):
            keep = np.ones(n, dtype=bool)
            for i in range(n):
                if keep[i]:
                    keep &= overlap[i] <= threshold
            tiles.clear()
            got = np.array(sam.non_max_supression(boxes, scores, threshold))
            assert np.array_equal(got, np.array(order)[keep])
            if case == "grid" and n == 513 and threshold == 0.5:
                count("513 boxes", "largest IoU result bytes", max(tiles))
                count("513 boxes work", "IoU calls", len(tiles))
            if case == "grid" and n == 128 and threshold == 0.5:
                count("128 boxes", "largest IoU result bytes", max(tiles))
            if case == "same box" and n == 513 and threshold == 0.5:
                count("Suppressed rows", "IoU result bytes produced", sum(tiles))
