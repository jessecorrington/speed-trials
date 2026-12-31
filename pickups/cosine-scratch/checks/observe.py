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


import sysconfig
import pybind11
import numpy as np

source = src / "python_bindings/bindings.cpp"
text = source.read_text()
tag = "std::vector<float> norm_array(num_threads * "
assert text.count(tag) == 3
# Save the capacity assigned to the workers without changing their work.
lines = []
for line in text.splitlines():
    lines.append(line)
    if tag in line:
        lines.append("                trial_stride = norm_array.size() / num_threads;")
text = "static unsigned long trial_stride;\n" + "\n".join(lines)
text += '\nextern "C" unsigned long observed_stride() { return trial_stride; }\n'
source.write_text(text)
suffix = sysconfig.get_config_var("EXT_SUFFIX")
name = build / ("hnswlib" + suffix)
link = ["-bundle", "-undefined", "dynamic_lookup"] if sys.platform == "darwin" else ["-shared"]
subprocess.run(["c++", "-std=c++14", "-O1", "-fPIC", "-pthread", *link, "-I", pybind11.get_include(),
                "-I", sysconfig.get_paths()["include"], "-I", src / "hnswlib", source,
                "-o", name], check=True)
import ctypes
sys.path.insert(0, str(build))
import hnswlib as h
read = ctypes.CDLL(str(name)).observed_stride
read.restype = ctypes.c_ulong
rng = np.random.default_rng(7)
for dim in [7, 31, 32, 33]:
    v = rng.normal(size=(32, dim)).astype(np.float32)
    for kind in (h.BFIndex, h.Index):
        index = kind(space="cosine", dim=dim)
        index.init_index(max_elements=32)
        if kind == h.Index:
            index.set_ef(32)
            index.add_items(v, num_threads=3)
        else:
            index.add_items(v)
        baseline = index.knn_query(v, k=3, num_threads=1)
        assert read() == dim
        split = index.knn_query(v, k=3, num_threads=3)
        for a, b in zip(baseline, split):
            assert np.array_equal(a, b)
        assert np.array_equal(split[0][:, 0], np.arange(32))
        stride = read() * 4
        if kind == h.Index and dim in (7, 32):
            for line in (64, 128):
                # Test every float-aligned position of the first worker.
                shared = sum((offset + dim * 4 - 1) // line == (offset + stride) // line
                             for offset in range(0, line, 4))
                count(f"{dim} floats at {line} B", "starting offsets sharing a line", shared)
            count(f"{dim} floats reserved", "bytes per worker", stride)
