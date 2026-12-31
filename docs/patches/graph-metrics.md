# Local review · nmslib/hnswlib

Publish graph counters once per query · [Source at b3f1fcc45747df9a89a0bc44ab07226b344aa5d5](https://github.com/nmslib/hnswlib/tree/b3f1fcc45747df9a89a0bc44ab07226b344aa5d5)

The nearest-neighbor search updates two atomic metrics inside the upper-layer loop. Add into private counters and merge them when descent ends, retaining the existing counters and their final totals.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- 192 vectors · 84 → 18 shared metric updates (single observation per side)
- 1 vectors · 0 → 0 shared metric updates (single observation per side)

A seeded graph of 192 eight-dimensional points, nine queries and a one-vector control. The fixture counts the two metric write sites and then runs two concurrent readers with the same requests.

## Review scope

Discuss first · Discuss counter visibility and throwing callbacks with maintainers. Check the metric interpretation in issue #221 before pursuing a PR.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_graph-metrics.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/nmslib/hnswlib/blob/develop/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep result order and both completed-query totals. Discuss the change in visibility during a query. Include empty paths and account for early returns.
Primary test · Nine queries made 84 shared counter updates before and 18 after. Both visited 42 upper-layer lists. A seeded graph of 192 eight-dimensional points, nine queries and a one-vector control. The fixture counts the two metric write sites and then runs two concurrent readers with the same requests.
Counterexample · On a one-element graph both versions issued zero updates. Compare a caller reading the live counters or using a throwing distance function.
Trade-off · Intermediate observations change. A guard against signed overflow adds a check to the inner descent. Publishing fewer times can still make frequent polling less useful.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_graph-metrics.zip](../downloads/pickup_graph-metrics.zip)

SHA-256 · `f0a9055ef88038294053787abd1172b653fb32dab3a8a0759bc733d5878c407c`
