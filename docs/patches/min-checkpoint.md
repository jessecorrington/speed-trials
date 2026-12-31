# Local review · karpathy/minGPT

Keep block inputs and recompute the attention layers · [Source at 37baab71b9abea1b76ab957409a1cc2fbfba8a26](https://github.com/karpathy/minGPT/tree/37baab71b9abea1b76ab957409a1cc2fbfba8a26)

A forward pass normally saves intermediates for every block. Let a trainer opt in to PyTorch’s non-reentrant checkpoint for each block, recomputing those intermediates as needed. Evaluation and no-grad calls keep the original route.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Training with dropout · 429,188 → 33,668 non-model storage bytes saved for backward (single observation per side)
- Evaluation with gradients · 375,940 → 375,940 non-model storage bytes saved for backward (single observation per side)

A seeded CPU model with three 32-wide blocks, two heads, a 64-token vocabulary and two sequences of length 16. Storage hooks deduplicate untyped storages and exclude model-owned data.

## Review scope

Keep local · The README calls minGPT semi-archived. Use this as a teaching or fork experiment. Ask about interest and supported PyTorch versions before proposing changes.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_min-checkpoint.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/karpathy/minGPT/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Match the logits, loss, every parameter gradient and random generator state with dropout active. Leave the default off.
Primary test · In a three-block training step, storage saved for backward fell from 429,188 to 33,668 bytes. A seeded CPU model with three 32-wide blocks, two heads, a 64-token vocabulary and two sequences of length 16. Storage hooks deduplicate untyped storages and exclude model-owned data.
Counterexample · Compare evaluation with gradients enabled. Both versions saved 375,940 bytes. Check a no-grad call and a model with one layer.
Trade-off · Recomputation adds work in backward. The hook counts unique non-model storage saved at the end of forward, including inputs. It excludes parameters, buffers, allocator overhead, backward peaks and the rest of the training process.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_min-checkpoint.zip](../downloads/pickup_min-checkpoint.zip)

SHA-256 · `a6156628e41f8a2198abdd8d8476f5459d60bd8c693cbd64c4d7448212afdcd5`
