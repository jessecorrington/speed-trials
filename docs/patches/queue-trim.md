# Local review · allegro/bigcache

Drop oversized queues on an explicit reset · [Source at 25d034f110c52a44735d537dcf633b35c98a48b7](https://github.com/allegro/bigcache/tree/25d034f110c52a44735d537dcf633b35c98a48b7)

Rebuild grown byte queues at their original configured capacity when callers explicitly ask to trim. Leave ordinary Reset alone.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Trim on reset · 265,068 → 2,560 queue capacity in bytes (single observation per side)
- Ordinary reset · 265,068 → 265,068 queue capacity in bytes (single observation per side)

Start with eight small shards, add a 128 KiB entry plus a small append, reset and store one small value. Read the public capacity counter.

## Review scope

Discuss first · Ask whether a separate method fits the API. Include hard-limit and zero-size configurations before proposing the change.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_queue-trim.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/allegro/bigcache/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Honor the per-shard cap and preserve empty-cache semantics, metadata clearing and the first write after reset.
Primary test · After a large entry and a reset, eight queues kept 265,068 bytes. An opt-in trim restored the initial 2,560. Start with eight small shards, add a 128 KiB entry plus a small append, reset and store one small value. Read the public capacity counter.
Counterexample · Ordinary reset retained the same capacity on both sides. A second burst may need to regrow every queue.
Trade-off · Reallocation under the shard lock costs work. The old backing store can stay live until collection.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_queue-trim.zip](../downloads/pickup_queue-trim.zip)

SHA-256 · `855df4ba0e2fa4ea3883eefe1bc2e51dfb524d245e6504d1ea1453d35667f0c6`
