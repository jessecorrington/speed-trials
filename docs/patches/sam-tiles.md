# Local review · ml-explore/mlx-examples

Tile mask suppression without changing score order · [Source at 796f5b53cab69a3d48a44233ce21aae889e94a08](https://github.com/ml-explore/mlx-examples/tree/796f5b53cab69a3d48a44233ce21aae889e94a08)

The mask generator brings the full pairwise overlap matrix back to the CPU. Compute 128 rows at a time against every column. Skip a block when earlier rows have already removed all of its boxes.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- 513 boxes · 1,052,676 → 262,656 largest IoU result bytes (single observation per side)
- 513 boxes work · 1 → 5 IoU calls (single observation per side)

One, 127, 128, 129 and 513 synthetic boxes. Four distributions and three thresholds compare the tiled decision sequence with the original full matrix.

## Review scope

Review a patch · Discuss whether tile size should be private or configurable. Include a last partial tile and a box suppressed across a tile boundary.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_sam-tiles.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/ml-explore/mlx-examples/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep the exact sorted indices, tie order, global diagonal correction and threshold rule. Never reset the survivor set between tiles.
Primary test · For 513 boxes the largest overlap result shrank from 1,052,676 to 262,656 bytes. Calls rose from one to five. One, 127, 128, 129 and 513 synthetic boxes. Four distributions and three thresholds compare the tiled decision sequence with the original full matrix.
Counterexample · Try 128 boxes, a one-row tail, identical boxes and ties. The 128-box result stayed at 65,536 bytes. Test very low suppression rates separately.
Trade-off · More GPU-to-host boundaries can stall execution. This counts the largest returned IoU array. Other temporaries, retained pools, physical memory and transfer cost remain open.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_sam-tiles.zip](../downloads/pickup_sam-tiles.zip)

SHA-256 · `e00b8e7ca4e09dcb1e265c26f54905a8e67a24b8acd04b2feed7a6f4db482752`
