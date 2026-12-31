# Local review · msiemens/tinydb

Give a query cache a byte budget · [Source at 378f4af53c4f02fa70228fc21e2658fc2ec7c2db](https://github.com/msiemens/tinydb/tree/378f4af53c4f02fa70228fc21e2658fc2ec7c2db)

Use a caller-supplied weight alongside the entry limit. Evict least-recently-used entries until both fit, and bypass a result larger than the budget.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Three distinct queries · 96 → 64 cached ASCII payload bytes (single observation per side)
- 100 byte insert · 132 → 32 cached payload bytes (single observation per side)

Replay inserts of different weights with recency changes, deletion, clear and replacement. Then search a memory-backed TinyDB table and insert a new matching document.

## Review scope

Discuss first · Discuss an extension or cookbook recipe with TinyDB first. Include a case where the larger result is also the most popular. Write any issue or PR description yourself and review and understand all code before sharing it.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_weighted-lru.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/msiemens/tinydb/blob/master/CONTRIBUTING.rst) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve query results, cache invalidation, recency and replacement. Reject invalid weights before overwriting a good entry.
Primary test · Three distinct TinyDB queries cached 96 bytes of ASCII payload. A 64-byte budget kept 64. Replay inserts of different weights with recency changes, deletion, clear and replacement. Then search a memory-backed TinyDB table and insert a new matching document.
Counterexample · An eight-byte insert left both caches at 40 bytes. An oversized result skipped admission entirely.
Trade-off · Charging results and storing weights adds work and can increase misses. Values that change size after admission need a different policy.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_weighted-lru.zip](../downloads/pickup_weighted-lru.zip)

SHA-256 · `2de84897dcc02e9dec15bd26a3d490fce05ccddfabfb64478f4069e9a4e2c5d7`
