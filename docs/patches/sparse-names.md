# Local review · axiomhq/hyperloglog

Decode each old gap once during a sparse merge · [Source at 2543215c099aa4ece7cfee879c7c4a23ed5a9193](https://github.com/axiomhq/hyperloglog/tree/2543215c099aa4ece7cfee879c7c4a23ed5a9193)

Take the next existing key, consume all smaller incoming keys and emit an equal key once. Advance the decoder only when its value is consumed.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Low keys · 190 → 64 old varints decoded (single observation per side)
- High keys · 64 → 64 old varints decoded (single observation per side)

Combine ordered gaps with low, high, middle and duplicate keys. Count decoder entries during merge and compare bytes and iteration with a sorted, deduplicated reference.

## Review scope

Review a patch · Check HyperLogLog’s recent sparse-list changes. Propose a shared distribution test before choosing one merge strategy.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_sparse-names.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/axiomhq/hyperloglog/blob/main/Contributing.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve sorted unique keys, the exact compressed bytes, the last value, member count and empty temporary set.
Primary test · Merging 126 low keys into a 64-key list decoded 64 old gaps instead of 190. Combine ordered gaps with low, high, middle and duplicate keys. Count decoder entries during merge and compare bytes and iteration with a sorted, deduplicated reference.
Counterexample · Adding only high keys still required 64 decodes on each build. This approach re-encodes the entire suffix.
Trade-off · The loop reorganizes branches and may lose to a direct suffix copy when few keys change. The two merge patches overlap.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_sparse-names.zip](../downloads/pickup_sparse-names.zip)

SHA-256 · `02015632271236f7ef07ee91c3313cef5839e12ac6cbdeba05808ac5b3e71961`
