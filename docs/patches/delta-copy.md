# Local review · axiomhq/hyperloglog

Splice unchanged varint gaps into a sparse sketch · [Source at 2543215c099aa4ece7cfee879c7c4a23ed5a9193](https://github.com/axiomhq/hyperloglog/tree/2543215c099aa4ece7cfee879c7c4a23ed5a9193)

After the new keys run out, encode one old key against its new predecessor. Every later delta has the same base as before, so copy the remaining bytes.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Low keys · 67 → 5 varints encoded (single observation per side)
- High keys · 67 → 67 varints encoded (single observation per side)

Exercise tiny gaps, one- and two-byte boundaries, duplicate IDs, interleaved keys and the largest unsigned ID. Compare with a fresh sorted reference encoding.

## Review scope

Review a patch · Ask whether the suffix case occurs often enough in actual sparse merges. Include random overlap tests before proposing it.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_delta-copy.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/axiomhq/hyperloglog/blob/main/Contributing.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve count, last key, duplicate removal, sorted iteration and the exact variable-length representation.
Primary test · Adding three low keys to a sorted list re-encoded five gaps instead of 67. Both streams used 73 bytes. Exercise tiny gaps, one- and two-byte boundaries, duplicate IDs, interleaved keys and the largest unsigned ID. Compare with a fresh sorted reference encoding.
Counterexample · Appending only high keys still encoded every gap.
Trade-off · The merge now counts duplicates and handles a separate suffix path. It still allocates a destination and copies the stored bytes.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_delta-copy.zip](../downloads/pickup_delta-copy.zip)

SHA-256 · `3033e84659764a16a7283ec4c1119452e7efd383fa9e9e2309ac01cdcc639c6f`
