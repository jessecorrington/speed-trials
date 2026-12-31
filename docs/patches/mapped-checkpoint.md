# Local review · karpathy/llama2.c

Map a checkpoint before reading its live weights · [Source at 350e04fe35433e6d2941dce5a1f53308f87058eb](https://github.com/karpathy/llama2.c/tree/350e04fe35433e6d2941dce5a1f53308f87058eb)

Let a compatible PyTorch loader map a local ZIP checkpoint. The exporter can access weights without first materializing every stored tensor through the eager reader.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Opt in · 273,600 → 0 eager tensor record bytes (single observation per side)
- Default path · 273,600 → 273,600 eager tensor record bytes (single observation per side)

Save a tiny local model with prefixed keys and a 256 KiB unused tensor. Count eager reads through the framework’s ZIP reader and compare model output and exported bytes.

## Review scope

Discuss first · Agree on version gating and unsupported formats. Check the original pinned runtime’s default behavior and add a modern opt-in test using only trusted checkpoints.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_mapped-checkpoint.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/karpathy/llama2.c/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep the default loader and output format intact. Match model state, logits and serialized weights for the same trusted input.
Primary test · Opting in took eager tensor-record reads from 273,600 bytes to zero. Both exports produced the same 11,712 bytes. Save a tiny local model with prefixed keys and a 256 KiB unused tensor. Count eager reads through the framework’s ZIP reader and compare model output and exported bytes.
Counterexample · Default loading still requested 273,600 bytes in each build. An export that touches most weights can still fault in most of the file.
Trade-off · Mapping keeps the file involved for longer. Supported formats, file lifetime and the PyTorch version matter.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_mapped-checkpoint.zip](../downloads/pickup_mapped-checkpoint.zip)

SHA-256 · `d429847f4fd34a0df998e8e10d1b0d3a60c3588d8fc9a1fa096ed89edde859cb`
