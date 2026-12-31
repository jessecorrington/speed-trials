# Local review · msiemens/tinydb

Count cached matches without copying the list · [Source at 378f4af53c4f02fa70228fc21e2658fc2ec7c2db](https://github.com/msiemens/tinydb/tree/378f4af53c4f02fa70228fc21e2658fc2ec7c2db)

Use the cached list internally for count and keep returning a fresh list to search callers. Preserve custom table search overrides.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Full · 256 → 0 document references copied on count (single observation per side)
- Full search · 256 → 256 document references copied on search (single observation per side)

Trace slices of real warmed cache entries for 256, one and zero matches. Mutate public results, invalidate cached queries and exercise a custom table and an uncached query.

## Review scope

Check ownership · Review TinyDB #690 for cache invalidation work. Run the table suite and write any maintainer message yourself, as the contributor guide requests. Write any issue or PR description yourself and review and understand all code before sharing it.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_repeat-query.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/msiemens/tinydb/blob/master/CONTRIBUTING.rst) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Return the correct count after inserts, removals and cache clears. Mutating the public result list must never change a later count.
Primary test · A cached count over 256 matches copied zero document references instead of 256. Trace slices of real warmed cache entries for 256, one and zero matches. Mutate public results, invalidate cached queries and exercise a custom table and an uncached query.
Counterexample · An ordinary search still copied all 256 references. A cached empty query had no references to copy on either build.
Trade-off · The helper adds a branch and needs to preserve subclass and custom-cache contracts. A cold count can still materialize all documents.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_repeat-query.zip](../downloads/pickup_repeat-query.zip)

SHA-256 · `baba5e5b231c93b35a9c3aca89d64de8e3f2106065fd79005b1c5affd7d0f0b4`
