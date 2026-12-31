# Local review · etcd-io/bbolt

Pack 64 free-page flags into one map entry · [Source at 3c1726465466b079b045ddd0c8c67629f606296b](https://github.com/etcd-io/bbolt/tree/3c1726465466b079b045ddd0c8c67629f606296b)

Use the upper page-ID bits as a map key and a bit in a 64-bit word for membership. Store words only for groups the check encounters.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Stride 1 · 1,024 → 16 map entries (single observation per side)
- Stride 64 fields · 9,216 → 16,384 key and value bytes (single observation per side)

Insert two distributions of 1,024 IDs into the checker’s own representation. Exercise duplicates, IDs 63 and 64, the maximum ID, overflow and a valid database.

## Review scope

Review a patch · Add a corruption fixture and compare the sparse penalty against the current map before opening a bbolt proposal.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_free-bits.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/etcd-io/bbolt/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Report duplicate frees and reachable free pages as before, including overflow pages and IDs on either side of a word boundary.
Primary test · The check used 16 map entries for 1,024 consecutive free pages. The original needed 1,024. Insert two distributions of 1,024 IDs into the checker’s own representation. Exercise duplicates, IDs 63 and 64, the maximum ID, overflow and a valid database.
Counterexample · Freeing every 64th page still needed 1,024 entries. The key and value fields grew from 9,216 to 16,384 bytes there.
Trade-off · A sparse freelist pays for mostly empty words and extra bit operations. Logical field bytes exclude the map’s buckets and allocator overhead.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_free-bits.zip](../downloads/pickup_free-bits.zip)

SHA-256 · `1a338354f8e03a96f482a61e0f19b6ea540b7d1ad86d697381a6ea87ad2d6c4a`
