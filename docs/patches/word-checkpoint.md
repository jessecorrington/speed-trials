# Local review · pytorch/examples

Recompute a Transformer encoder during backward · [Source at acc295dc7b90714f1bf47f06004fc19a7fe235c4](https://github.com/pytorch/examples/tree/acc295dc7b90714f1bf47f06004fc19a7fe235c4)

Add an opt-in flag for Transformer training. Use PyTorch’s non-reentrant checkpoint on the encoder and pass the current mask explicitly. Leave evaluation and no-gradient calls alone.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Masked training · 161,792 → 12,544 non-model storage bytes saved for backward (single observation per side)
- Masked training visits · 1 → 2 first encoder layer entries (single observation per side)

Use a three-layer CPU model with two sequences of 16 tokens. Track unique non-model storage through saved-tensor hooks, count first-layer entries and compare full forward and backward results with a fixed seed.

## Review scope

Discuss first · Ask whether this belongs in the teaching example. Add a small training regression and exercise the command-line option and checkpoint loading. Read the project’s contributor agreement yourself.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_word-checkpoint.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/pytorch/examples/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Match outputs, loss, gradients and random state with dropout. Two pending forward graphs must keep their own masks. Existing model instances without the flag must still work.
Primary test · The tiny masked training case saved 12,544 bytes of non-model storage for backward instead of 161,792. The first encoder layer ran twice. Use a three-layer CPU model with two sequences of 16 tokens. Track unique non-model storage through saved-tensor hooks, count first-layer entries and compare full forward and backward results with a fixed seed.
Counterexample · Evaluation with gradients retained 74,496 bytes on each build. Masked training entered the first layer twice instead of once.
Trade-off · Recomputation costs extra work. The saved-tensor hooks exclude parameter and buffer storage, backward temporaries and allocator caches. These counts cannot establish peak memory.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_word-checkpoint.zip](../downloads/pickup_word-checkpoint.zip)

SHA-256 · `54d8f8763d3a5b294b55ee0dc2d26239d0410a3832579771b7e297824899d4be`
