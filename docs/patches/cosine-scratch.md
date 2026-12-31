# Local review · nmslib/hnswlib

Separate cosine scratch buffers across workers · [Source at b3f1fcc45747df9a89a0bc44ab07226b344aa5d5](https://github.com/nmslib/hnswlib/tree/b3f1fcc45747df9a89a0bc44ab07226b344aa5d5)

The Python bindings reuse adjacent ranges of a float vector for concurrent cosine calculations. Add a gap only when more than one worker is used, preserving the sequential layout.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- 7 floats at 128 B · 31 → 0 starting offsets sharing a line (single observation per side)
- 7 floats reserved · 28 → 156 bytes per worker (single observation per side)

Build the Python extension in a fresh directory. Observe the actual worker stride. Enumerate all float-aligned offsets for 64- and 128-byte lines. Compare single- and three-thread queries on the same 32 vectors.

## Review scope

Discuss first · Ask about portable cache-line policy first. Show evidence from both index implementations and consider whether a per-worker allocation would simplify the bindings.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_cosine-scratch.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/nmslib/hnswlib/blob/develop/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep dimension checks, cosine normalization, result order and single-thread capacity. Verify scratch offsets on both graph and brute-force paths.
Primary test · With seven floats per worker, 31 of 32 possible starting offsets shared a 128-byte line. Padding eliminated all 31 at a cost of 128 bytes per worker. Build the Python extension in a fresh directory. Observe the actual worker stride. Enumerate all float-aligned offsets for 64- and 128-byte lines. Compare single- and three-thread queries on the same 32 vectors.
Counterexample · Use seven, 31, 32 and 33 dimensions. Vary the starting offset and consider a target with a smaller line. Compare one worker to three.
Trade-off · The test computes overlap from the compiled stride. A shared cache line in the address model does not establish simultaneous writes or measured invalidations. More space may harm cache locality.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_cosine-scratch.zip](../downloads/pickup_cosine-scratch.zip)

SHA-256 · `e459bb3748ded1194d3c466acc757938ae75e04e3a8dc5c277be9b070fc85aa8`
