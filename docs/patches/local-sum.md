# Local review · VictoriaMetrics/fastcache

Spread large-value lookup counters across keys · [Source at 091c9d553e4e182cc9df7f5389df2b6365b5ed1f](https://github.com/VictoriaMetrics/fastcache/tree/091c9d553e4e182cc9df7f5389df2b6365b5ed1f)

Reuse the lookup hash to pick one of 16 spaced counters. Sum the counters only when the caller requests a statistics snapshot.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- 64 keys · 64 → 9 updates to busiest counter (single observation per side)
- 1 keys · 64 → 64 updates to busiest counter (single observation per side)

Read 64 distinct keys and then one repeated key. Inspect counter concentration, add two snapshots and exercise four concurrent readers of a multi-chunk value.

## Review scope

Discuss first · Run the race detector and audit reset semantics. Discuss whether the added cache-wide storage is worthwhile before changing the lookup path.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_local-sum.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/VictoriaMetrics/fastcache/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve hit and miss behavior, invalid metadata handling, concurrent reads, additive snapshots and Reset.
Primary test · With 64 distinct keys the busiest counter received nine updates instead of 64. The snapshot still counted every call. Read 64 distinct keys and then one repeated key. Inspect counter concentration, add two snapshots and exercise four concurrent readers of a multi-chunk value.
Counterexample · A single hot key still sent all 64 updates to the same location. The cache struct grew by 2,048 bytes.
Trade-off · Statistics snapshots now perform more loads. A reset or snapshot racing writers can observe a different mix of operations.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_local-sum.zip](../downloads/pickup_local-sum.zip)

SHA-256 · `f5f0994ce70e9b9d4b94fd2a995c6a49d0eb11a72a6ed4cee6a34b6de6d738df`
