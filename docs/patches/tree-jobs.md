# Local review · spotify/annoy

Skip workers that would build zero trees · [Source at 379f744667aba6b40ba3db8a07678df173a88f74](https://github.com/spotify/annoy/tree/379f744667aba6b40ba3db8a07678df173a88f74)

Use the existing work partition to identify empty assignments before launching threads. Keep the logical IDs of the workers that do run.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Six CPUs two trees · 6 → 2 CPU workers started (single observation per side)
- Unknown CPU count · 1 → 1 CPU workers started (single observation per side)

Stub the reported core count, build a 48-vector index, record actual thread starts and active IDs, and check a nearest-neighbor lookup in each configuration.

## Review scope

Review a patch · Check automatic builds, platform thread backends and deterministic seeds with Annoy’s test matrix. Keep this separate from the split-plane change.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_tree-jobs.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/spotify/annoy/blob/main/README.rst) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve the requested tree count, seed assignment, explicit limits, unknown CPU fallback and automatic tree selection.
Primary test · With six CPUs reported and two trees requested, Annoy started two workers instead of six and built both trees. Stub the reported core count, build a 48-vector index, record actual thread starts and active IDs, and check a nearest-neighbor lookup in each configuration.
Counterexample · An unknown CPU count still launched one worker. Two explicit workers with four trees remained two.
Trade-off · Fixed-size small builds benefit most. Launch policy alone cannot establish better placement, lower energy or faster queries.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_tree-jobs.zip](../downloads/pickup_tree-jobs.zip)

SHA-256 · `d7f43aea1d9df4a864ee007efa78c5753bdd1fea2f1736ecfdff3764b0d608f9`
