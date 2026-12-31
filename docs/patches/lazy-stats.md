# Local review · allegro/bigcache

Skip per-key maps when statistics are disabled · [Source at 25d034f110c52a44735d537dcf633b35c98a48b7](https://github.com/allegro/bigcache/tree/25d034f110c52a44735d537dcf633b35c98a48b7)

Allocate the statistics map only when the existing option enables writes. Lookup and deletion on a nil Go map keep their normal semantics.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Stats false · 8 → 0 live per-key maps (single observation per side)
- Stats true · 8 → 8 live per-key maps (single observation per side)

Build and reuse eight shards with per-key statistics enabled and disabled. Count non-nil maps after writes, reads, a reset and another write.

## Review scope

Review a patch · Add a nil-map regression case beside the existing metadata reset test. Confirm all map writes remain guarded.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_lazy-stats.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/allegro/bigcache/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve global hit counts, enabled per-key counters, metadata after reset, append and delete behavior.
Primary test · Eight shards held eight per-key maps with statistics off. The patch left all eight nil. Build and reuse eight shards with per-key statistics enabled and disabled. Count non-nil maps after writes, reads, a reset and another write.
Counterexample · With statistics on, both versions kept eight maps.
Trade-off · Future writes added outside the existing guard would panic. A nil map still occupies a field in every shard.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_lazy-stats.zip](../downloads/pickup_lazy-stats.zip)

SHA-256 · `dd62fa0c74cea3a56256d4158ed3e33a316941dc0d110bdf1d0588f9f3c55870`
