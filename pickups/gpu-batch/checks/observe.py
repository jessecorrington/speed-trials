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


import inspect
import numpy as np
import mlx.core as mx

sys.path.insert(0, str(src / "segment_anything"))
from segment_anything.sam import (Sam, ImageEncoderViT, PromptEncoder,
                                  TwoWayTransformer, MaskDecoder)
if not mx.metal.is_available():
    raise SystemExit("Run the Metal check on an Apple GPU")
calls = []


class Decoder(MaskDecoder):
    def __call__(self, *args, **kwargs):
        calls.append(kwargs["image_embeddings"].shape[0])
        return super().__call__(*args, **kwargs)


def check(device):
    mx.set_default_device(device)
    mx.random.seed(7)
    model = Sam(
        ImageEncoderViT(img_size=16, patch_size=4, embed_dim=32, depth=1,
                        num_heads=4, out_chans=32),
        PromptEncoder(32, (4, 4), (16, 16), 8),
        Decoder(transformer_dim=32, transformer=TwoWayTransformer(1, 32, 4, 64),
                iou_head_hidden_dim=32),
    )
    mx.eval(model.parameters())
    opt = {"batch_decode": True} if "batch_decode" in inspect.signature(model.__call__).parameters else {}
    images = [dict(image=mx.random.uniform(0, 255, shape=(16-i,16,3)),
                   original_size=(16-i,16), point_coords=mx.array([[[i+1., 4.]]]),
                   point_labels=mx.array([[1]])) for i in range(4)]
    mixed = [images[0],dict(images[1], point_coords=mx.ones((1, 2, 2)), point_labels=mx.ones((1, 2)))]
    many = [images[0],dict(images[1], point_coords=mx.ones((2, 1, 2)), point_labels=mx.ones((2, 1)))]
    for label, inp, multi in (
        ("Four images", images, True), ("Single mask", images[:3], False),
        ("One image", images[:1], True), ("Mixed shapes", mixed, False),
        ("Two prompts", many, True)):
        reference = model(inp, multi)
        mx.eval(reference)
        calls.clear()
        actual = model(inp, multi, **opt)
        mx.eval(actual)
        assert len(reference) == len(actual) == len(inp) and sum(calls) == len(inp)
        for got, want in zip(actual, reference):
            for key in ("low_res_logits", "iou_predictions"):
                np.testing.assert_allclose(np.asarray(got[key]), np.asarray(want[key]), rtol=2e-4, atol=5e-5)
            np.testing.assert_array_equal(np.asarray(got["masks"]), np.asarray(want["masks"]))
        if device == mx.gpu:
            count(label, "mask decoder calls", len(calls))
            count(label + " width", "images in largest decoder call", max(calls))


for device in (mx.gpu, mx.cpu):
    check(device)
