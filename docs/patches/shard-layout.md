# Local review · allegro/bigcache

Move a cache shard down one allocation class · [Source at 25d034f110c52a44735d537dcf633b35c98a48b7](https://github.com/allegro/bigcache/tree/25d034f110c52a44735d537dcf633b35c98a48b7)

Put small flags together and store the varint header inline in the queue. The fixed buffer covers a full 64-bit varint without a separate slice.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Go allocator class · 288 → 256 bytes per shard allocation (single observation per side)
- Shard pointer array · 64 → 64 bytes (single observation per side)

Inspect type size and offsets. Attribute a small batch of escaping allocations to one unambiguous size class from Go’s allocation counters. Check real cache operations with stats both ways.

## Review scope

Review a patch · Split header storage from flag movement for review if requested. Include a separate race run and the queue wraparound tests.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_shard-layout.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/allegro/bigcache/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep atomic counters aligned and preserve wrapped entries, append behavior, deletes and stats across reset.
Primary test · A shard went from 280 to 248 bytes. The Go allocator charged 288 bytes before and 256 after. Inspect type size and offsets. Attribute a small batch of escaping allocations to one unambiguous size class from Go’s allocation counters. Check real cache operations with stats both ways.
Counterexample · An eight-element array of shard pointers still used 64 bytes.
Trade-off · Field movement can change which counters share a cache line. Other ABIs and Go releases can round the same sizes differently.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_shard-layout.zip](../downloads/pickup_shard-layout.zip)

SHA-256 · `4d598530c129a5cf0b205bb7d795a2b277110787e1bcda8fb31f72595bebf29e`
