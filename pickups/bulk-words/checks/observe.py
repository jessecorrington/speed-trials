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


from collections import Counter
import io
import pickle
import collections
from unittest.mock import patch
sys.path.insert(0, str(src))
from subword_nmt import get_vocab, learn_bpe
assert sys.implementation.name == "cpython"
assert collections._count_elements.__module__ == "_collections"
original = collections._count_elements
batches = []


def counted(mapping, values):
    before = sum(mapping.values())
    original(mapping, values)
    batches.append(sum(mapping.values()) - before)


for mode in ("Text", "Bytes", "Empty"):
    text = ("\r\n" if mode == "Empty" else
            " red red   café\tblue 猫  \r\n" + "xy " * 124 + "\n")
    payload = text.encode() if mode == "Bytes" else text
    expected = Counter()
    for line in text.splitlines():
        for token in line.strip(" ").split(" "):
            if token:
                expected[token.encode() if mode == "Bytes" else token] += 1
    source = io.BytesIO(payload) if mode == "Bytes" else io.StringIO(payload)
    batches.clear()
    with patch.object(collections, "_count_elements", counted):
        result = learn_bpe.get_vocabulary(source, is_bytes=mode == "Bytes")
    assert list(result.items()) == list(expected.items())
    count(mode, "tokens handled by native counter", sum(batches))
    count(mode + " total", "words returned", sum(result.values()))
    if mode == "Text":
        dest = io.StringIO()
        get_vocab.get_vocab(io.StringIO(text), dest)
        assert dest.getvalue() == "".join(f"{w} {n}\n" for w, n in expected.most_common())
    data = build / "input"
    data.write_bytes(text.encode())
    output = build / "counts"
    with patch.object(pickle, "dump") as written:
        learn_bpe._get_vocabulary(str(data), str(output), mode == "Bytes", 0, 0)
        assert written.call_count == 1 and written.call_args.args[0] == expected
assert learn_bpe.get_vocabulary(io.StringIO("a 3\na 2\n"), is_dict=True) == {"a":5}
