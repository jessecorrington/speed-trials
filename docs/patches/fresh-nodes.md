# Local review · leethomason/tinyxml2

Walk fresh XML slots in address order · [Source at 8224e427b655b83dae5e2298f1e6919523a78737](https://github.com/leethomason/tinyxml2/tree/8224e427b655b83dae5e2298f1e6919523a78737)

When the recycled list is empty, live allocations identify the next untouched slot in the last block. Avoid writing and following a chain through fresh memory.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Fresh slots · 133 → 0 free-list links followed (single observation per side)
- Recycled slots · 45 → 45 free-list links followed (single observation per side)

Instrument the pool link read, cross a block boundary, free a subset, refill and exercise valid and invalid documents through the parser.

## Review scope

Review a patch · Run the upstream XML suite with memory sanitizers and audit tracking, Clear and block boundaries before proposing the change.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_fresh-nodes.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/leethomason/tinyxml2/blob/master/readme.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Recycling must reuse only freed slots. Clear, malformed input and reparsing must preserve ownership and the pool’s tracking counters.
Primary test · Allocating 133 fresh slots followed zero free-list links. The original followed 133. Instrument the pool link read, cross a block boundary, free a subset, refill and exercise valid and invalid documents through the parser.
Counterexample · Both versions followed 45 links for 45 recycled slots. A steady pool may rarely need the fresh path.
Trade-off · Address arithmetic replaces a pointer load. The invariant fails if a later change discards holes without fixing the live count.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_fresh-nodes.zip](../downloads/pickup_fresh-nodes.zip)

SHA-256 · `815fdad9d36667efaf55f7d4c1623bd27b226defba2e574f11a6283aa98aa6ac`
