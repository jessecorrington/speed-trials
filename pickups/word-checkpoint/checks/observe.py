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
import torch
sys.path.insert(0, str(src / "word_language_model"))
from model import TransformerModel

torch.set_num_threads(1)
torch.use_deterministic_algorithms(True)
torch.manual_seed(9)
offered = "checkpoint_encoder" in inspect.signature(TransformerModel).parameters
model = TransformerModel(48, 16, 2, 32, 3, dropout=0.25,
                         **({"checkpoint_encoder": True} if offered else {}))
assert getattr(model, "checkpoint_encoder", False) == offered
tokens = torch.arange(32).reshape(16, 2)
model_storage = {x.untyped_storage().data_ptr() for x in [*model.parameters(), *model.buffers()]}


def compare(enabled, training, mask, twice):
    model.train(training)
    model.checkpoint_encoder = bool(enabled and offered)
    model.zero_grad(set_to_none=True)
    torch.manual_seed(27)
    kept, visits = {}, []

    def pack(tensor):
        storage = tensor.untyped_storage()
        if storage.data_ptr() not in model_storage:
            kept[storage.data_ptr()] = storage.nbytes()
        return tensor.detach()

    hook = model.encoder.layers[0].register_forward_pre_hook(lambda *args: visits.append(1))
    with torch.autograd.graph.saved_tensors_hooks(pack, lambda item: item):
        outputs = [model(tokens, has_mask=mask)]
        if twice:
            # Changing the current mask before backward must not change the first graph.
            outputs.append(model(tokens[:9], has_mask=False))
        loss = sum(-out[..., 3].mean() for out in outputs)
    loss.backward()
    hook.remove()
    gradients = [(name, p.grad.detach().clone()) for name, p in model.named_parameters() if p.grad is not None]
    assert all(torch.isfinite(v).all() for name, v in gradients)
    assert gradients and any(name.startswith("encoder.layers.2.") for name, v in gradients)
    assert len(gradients) == len(list(model.parameters()))
    values = [*outputs, loss, torch.get_rng_state(), *[v for name,v in gradients]]
    return sum(kept.values()), len(visits), [name for name,v in gradients], [v.detach() for v in values]


for name, training, mask, twice in [("Masked training", True, True, False),
                                    ("Unmasked training", True, False, False),
                                    ("Two pending graphs", True, True, True),
                                    ("Evaluation", False, True, False)]:
    old, before, names, original = compare(False, training, mask, twice)
    new, after, other, changed = compare(True, training, mask, twice)
    assert names == other and len(original) == len(changed)
    assert all(torch.equal(first, second) for first,second in zip(original, changed))
    if not training:
        assert old == new and before == after
    count(name, "non-model storage bytes saved for backward", new)
    count(name + " visits", "first encoder layer entries", after)
    print("MATCH|" + hashlib.sha256(b"".join(v.numpy().tobytes() for v in changed)).hexdigest())

model.train()
del model.checkpoint_encoder
# Simulate an older saved instance whose __init__ predates this flag.
torch.manual_seed(28)
missing = model(tokens)
model.checkpoint_encoder = False
torch.manual_seed(28)
assert torch.equal(missing, model(tokens))
with torch.no_grad():
    model.checkpoint_encoder = False
    torch.manual_seed(55)
    reference = model(tokens)
    del model.checkpoint_encoder
    torch.manual_seed(55)
    assert torch.equal(reference, model(tokens))
    model.checkpoint_encoder = True
    torch.manual_seed(55)
    assert torch.equal(reference, model(tokens))
