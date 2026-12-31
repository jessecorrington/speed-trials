# Local review · mapbox/geobuf

Give frequent map keys the shortest IDs · [Source at 30e3c72136f1785ebd2d6e88a472f7de9e15806e](https://github.com/mapbox/geobuf/tree/30e3c72136f1785ebd2d6e88a472f7de9e15806e)

Count key occurrences during the existing analysis pass. Beyond 128 keys, stably sort the dictionary by frequency so popular IDs fit in one byte.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Node.js 26.8.1.

- Frequent last · 6,504 → 6,000 wire bytes (single observation per side)
- Frequent first · 6,000 → 6,000 wire bytes (single observation per side)

Put 128 one-off names before eight recurring names across 64 features. Reverse their order and test the one-byte boundary using the project’s pinned Pbf codec.

## Review scope

Discuss first · Review Geobuf #90 and the streaming discussion in #37. Check other decoders and fixture stability before proposing a different ordering.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_code-size.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/mapbox/geobuf/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep decoded features, key order within each object, coordinates and repeated encodings deterministic. Existing readers must accept the changed bytes.
Primary test · A 65-feature collection shrank from 6,504 to 6,000 bytes when frequent keys arrived late. Put 128 one-off names before eight recurring names across 64 features. Reverse their order and test the one-byte boundary using the project’s pinned Pbf codec.
Counterexample · Exactly 128 keys, all-unique keys and frequent keys arriving first gave equal byte counts on both builds.
Trade-off · Counting and sorting add work. Byte differences can invalidate golden files, content addresses and caches even when decoded objects match.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_code-size.zip](../downloads/pickup_code-size.zip)

SHA-256 · `2aa305854a9744e12749fba4c96935a14a71109b39c7439ec0fce150866d225c`
