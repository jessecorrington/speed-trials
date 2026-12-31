# Local review · VictoriaMetrics/fastcache

Fill the busiest slab first · [Source at 091c9d553e4e182cc9df7f5389df2b6365b5ed1f](https://github.com/VictoriaMetrics/fastcache/tree/091c9d553e4e182cc9df7f5389df2b6365b5ed1f)

Keep live addresses stable. Reorder available chunks so new allocations first fill the gaps in regions with the most survivors.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Transient owner gone · 1,048,576 → 524,288 bytes in nonempty regions (single observation per side)
- Scattered survivors · 1,048,576 → 1,048,576 bytes in nonempty regions (single observation per side)

Use two real mappings reduced to eight 64 KiB chunks each. Keep five survivors in one and one in the other, reuse three slots and drop the transient survivor.

## Review scope

Discuss first · Compare this placement policy with the independent release patch. Discuss whether a global idle-time operation is a suitable interface.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_block-reuse.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/VictoriaMetrics/fastcache/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve every payload and free slot through repeated regrouping, refill and return. The operation must never move a live chunk.
Primary test · After the short-lived owner exited, eight occupied chunks fit in one 524,288-byte region instead of two. Use two real mappings reduced to eight 64 KiB chunks each. Keep five survivors in one and one in the other, reuse three slots and drop the transient survivor.
Counterexample · Both builds still needed two regions while both owners were alive and when completely refilled.
Trade-off · Scanning the mappings takes temporary memory and holds the global allocation lock. An idle mapping still needs a separate release policy.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_block-reuse.zip](../downloads/pickup_block-reuse.zip)

SHA-256 · `92ee5ae26b1e53d8c1aaa58b76162ae88a7f36feb39e303faa47a0c0a78d7b35`
