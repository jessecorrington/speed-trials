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


import ast
import json
from types import ModuleType, SimpleNamespace
import numpy as np

# Isolate the real CPU scheduler and block manager from the CUDA engine.
root = src / "nanovllm"
for name, folder in (("nanovllm", root), ("nanovllm.engine", root / "engine")):
    package = ModuleType(name)
    package.__path__ = [str(folder)]
    sys.modules[name] = package
sys.modules["nanovllm.config"] = SimpleNamespace(Config=object)
from nanovllm.engine.scheduler import Scheduler
from nanovllm.engine.sequence import Sequence
from nanovllm.sampling_params import SamplingParams

# Use the tree's actual table padding logic, replacing only the tensor upload.
runner = root / "engine/model_runner.py"
tree = ast.parse(runner.read_text())
method, = [m for m in ast.walk(tree) if isinstance(m, ast.FunctionDef) and m.name == "prepare_block_tables"]


def tensor(data, *, dtype, pin_memory):
    assert pin_memory and dtype == np.int32
    return SimpleNamespace(cuda=lambda non_blocking: np.asarray(data, dtype=dtype))


scope = dict(Sequence=Sequence, torch=SimpleNamespace(int32=np.int32, tensor=tensor))
exec(compile(ast.Module(body=[method], type_ignores=[]), runner.name, "exec"), scope)
tables = scope["prepare_block_tables"]
results = []
B = Sequence.block_size


def scheduler(chunk, blocks=32):
    return Scheduler(SimpleNamespace(max_num_seqs=4, max_num_batched_tokens=chunk, eos=-1,
                                     kvcache_block_size=B, num_kvcache_blocks=blocks))


def run(length, chunk, extra, label=None):
    engine = scheduler(chunk)
    manager = engine.block_manager
    entries = [Sequence([i % 701 for i in range(size)], SamplingParams(max_tokens=2))
               for size in [length, *extra]]
    for seq in entries:
        engine.add(seq)
    # Integer payloads mark which token occupies each slot. No model is loaded.
    slots = np.full((len(manager.blocks), B), -1, dtype=np.int64)
    first = total = peak = calls = 0
    for step in range(128):
        if engine.is_finished():
            break
        batch, prefill = engine.schedule()
        view = tables(None, batch)
        assert manager.used_block_ids.isdisjoint(manager.free_block_ids)
        assert len(manager.used_block_ids) + len(manager.free_block_ids) == len(manager.blocks)
        for j, seq in enumerate(batch):
            start = seq.num_cached_tokens
            end = start + seq.num_scheduled_tokens
            if step == 0 and j == 0:
                first = len(seq.block_table)
            assert len(seq.block_table) >= (end+B-1)//B
            assert all(m == -1 for m in view[j, len(seq.block_table):])
            assert all(manager.blocks[b].ref_count > 0 for b in seq.block_table)
            for p in range(start, end):
                slots[view[j, p//B], p%B] = seq[p]
            selected = slots[view[j, :(end+B-1)//B]].ravel()[:end]
            assert selected.tolist() == seq[:end]
            results.append([prefill, entries.index(seq), start, end, int(selected.sum())])
        if prefill:
            peak = max(peak, len(batch[0].block_table))
            if any(seq.num_cached_tokens for seq in batch):
                # Only these prefill calls prepare the device block table.
                total += view.nbytes
                calls += 1
        engine.postprocess(batch, [711] * len(batch), prefill)
        for b in manager.blocks:
            assert b.ref_count == sum(b.block_id in s.block_table for s in entries)
    assert engine.is_finished() and not manager.used_block_ids
    assert not any(seq.block_table for seq in entries)
    if label:
        count(label, "first prompt blocks assigned at admission", first)
        count(label + " final", "first prompt blocks by final chunk", peak)
        count(label + " table", "int32 table bytes across prefill uploads", int(total))
        count(label + " calls", "prefill table uploads modeled", calls)


run(8*B+1, B-63, [], "Uneven chunks")
run(8*B+1, 10*B, [], "Single chunk")
run(2*B, B, [B+1, 17], "Mixed batch")
for size in [1, B-1, B, B+1, 2*B-1, 2*B+1]:
    for chunk in [B-1, B, B+1]:
        run(size, chunk, [1, B+1])

# Hold a shared prefix in use during the next prefill. Check refcounts and preemption.
engine = scheduler(B+7)
one = Sequence(list(range(B+2)))
two = Sequence(list(range(3*B+1)))
engine.add(one)
batch, prefill = engine.schedule()
engine.postprocess(batch, [999], prefill)
engine.add(two)
batch, prefill = engine.schedule()
assert prefill and two.num_cached_tokens == B
common = one.block_table[0]
assert two.block_table[0] == common and engine.block_manager.blocks[common].ref_count == 2
engine.postprocess(batch, [333], prefill)
while engine.waiting:
    batch, prefill = engine.schedule()
    engine.postprocess(batch, [333], prefill)
engine.running.remove(two)
engine.preempt(two)
assert not two.block_table and engine.block_manager.blocks[common].ref_count == 1
manager = scheduler(10, blocks=2).block_manager
assert manager.can_allocate(Sequence(list(range(2*B+1)))) == -1
print("MATCH|" + hashlib.sha256(json.dumps(results).encode()).hexdigest())
