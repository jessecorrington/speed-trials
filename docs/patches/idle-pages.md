# Local review · VictoriaMetrics/fastcache

Give fully idle regions back to the OS · [Source at 091c9d553e4e182cc9df7f5389df2b6365b5ed1f](https://github.com/VictoriaMetrics/fastcache/tree/091c9d553e4e182cc9df7f5389df2b6365b5ed1f)

Remember each mapping, find regions with every chunk on the free list and unmap only those. Leave the other chunks in the same order.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- One idle region · 983,040 → 458,752 free bytes still mapped (single observation per side)
- One survivor per region · 917,504 → 917,504 free bytes still mapped (single observation per side)

The check reduces each region from 1,024 to eight real 64 KiB chunks. It exercises partial release, refill, data integrity and repeated release.

## Review scope

Discuss first · Discuss a global explicit release API before optimizing the scan. Add fault injection for failed unmaps and concurrent cache teardown.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_idle-pages.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/VictoriaMetrics/fastcache/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Never return a live chunk or lose a free one. A failed unmap must preserve the region and leave it available for reuse.
Primary test · With one region idle, fastcache could unmap 524,288 bytes while another region still held live data. The check reduces each region from 1,024 to eight real 64 KiB chunks. It exercises partial release, refill, data integrity and repeated release.
Counterexample · One survivor in each region prevented either from being returned. A quick refill can require another mapping.
Trade-off · Scanning under a global lock consumes temporary memory and delays other allocators. The OS may need to fault pages back in.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_idle-pages.zip](../downloads/pickup_idle-pages.zip)

SHA-256 · `79bda3a58298d69de382fb1b31ac42500753838039ca8901345b73ab3182528b`
