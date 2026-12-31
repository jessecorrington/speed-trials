# Local review · allegro/bigcache

Share the hooks used on collisions and removals · [Source at 25d034f110c52a44735d537dcf633b35c98a48b7](https://github.com/allegro/bigcache/tree/25d034f110c52a44735d537dcf633b35c98a48b7)

Move the removal callback, verbosity flag and logger into one shared object. Leave the lookup map, queue, clock and per-shard counters in place.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- 64 shards · 17,920 → 16,928 shard and hook bytes (single observation per side)
- 1 shards · 280 → 296 shard and hook bytes (single observation per side)

Construct one and 64 shards. Account for the shared struct once, inspect logger identity, then force a key collision and deletion with a custom logger.

## Review scope

Review a patch · Review the callback concurrency contract. Compare separately with the field-order and optional-metadata patches before attempting to combine them.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_cold-stats.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/allegro/bigcache/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep collision logging, callback selection and per-shard statistics correct. Never share hooks across independent caches.
Primary test · For 64 shards, the shard and hook structs took 16,928 bytes instead of 17,920. Construct one and 64 shards. Account for the shared struct once, inspect logger identity, then force a key collision and deletion with a custom logger.
Counterexample · One shard grew from 280 to 296 bytes including the shared object. With a nil logger, the 64-shard case created one default logger instead of 64.
Trade-off · An extra pointer can make frequent collisions and removals slower. Concurrent default logging now uses one logger.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_cold-stats.zip](../downloads/pickup_cold-stats.zip)

SHA-256 · `08b7f0af4b48b3103ce87fa38d39e263642ff8395a96ad189ad11375de458931`
