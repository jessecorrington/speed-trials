# Local review · simonw/sqlite-utils

Read a table definition once per row iterator · [Source at ede1f8ff4d8b0c3de3559bebe92ee57c2d2bc564](https://github.com/simonw/sqlite-utils/tree/ede1f8ff4d8b0c3de3559bebe92ee57c2d2bc564)

Keep the list in a local variable while assembling one query. A subsequent call still reads the current schema.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Compound key · 2 → 1 table_info queries (single observation per side)
- Implicit rowid · 2 → 1 table_info queries (single observation per side)

An in-memory table uses a two-column primary key in reverse declaration order. Statement tracing includes a heap table, a missing table and an ALTER between calls.

## Review scope

Check ownership · Read the generated-column PR #968 first. Offer this as a focused regression test or combine it with the agreed column projection.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_sqlite-columns.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/simonw/sqlite-utils/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve primary key declaration order, quoted names, implicit rowids and the way the linked SQLite treats views.
Primary test · SQLite traced two table_info calls for one iterator. Reusing the first result cut that to one. An in-memory table uses a two-column primary key in reverse declaration order. Statement tracing includes a heap table, a missing table and an ALTER between calls.
Counterexample · The actual row query still runs once. A missing table already triggers zero table_info queries.
Trade-off · A generator may keep the list alive longer. Coordinate with the work on generated columns before changing which columns are selected.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_sqlite-columns.zip](../downloads/pickup_sqlite-columns.zip)

SHA-256 · `1f71f73c01d7b6e52193483d39fa93675942e94cc1971bf4cb5aa755edaf286c`
