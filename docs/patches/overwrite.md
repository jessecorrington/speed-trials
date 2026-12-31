# Local review · tidwall/hashmap

Update a full hash table without growing it · [Source at e128c7c0599b6d15d68345d07dd373cf26c8904d](https://github.com/tidwall/hashmap/tree/e128c7c0599b6d15d68345d07dd373cf26c8904d)

Compute the hash once. At the threshold, share Get’s probe and replace the old value in place. Allocate a larger table only for a missing key.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Update at threshold · 2,048 → 1,024 buckets (single observation per side)
- Insert new key · 2,048 → 2,048 buckets (single observation per side)

Fill a Go integer map to the 85% growth threshold, update every value, insert a distinct key and delete everything. Bucket bytes include key, value and metadata.

## Review scope

Review a patch · Port the overwrite case into map_test.go and ask about scan order expectations after a replacement.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_overwrite.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/tidwall/hashmap/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Return the previous value and found flag. Preserve zero-value maps, collisions, deletion and growth when inserting.
Primary test · Updating the 870 keys at the growth threshold kept 1,024 buckets instead of 2,048. Fill a Go integer map to the 85% growth threshold, update every value, insert a distinct key and delete everything. Bucket bytes include key, value and metadata.
Counterexample · The next distinct key grows both tables to 2,048 buckets.
Trade-off · A miss at the boundary needs another probe before the resize. Sharing the helper may affect Get inlining.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_overwrite.zip](../downloads/pickup_overwrite.zip)

SHA-256 · `a05e50c9746dea05bd137b730d64d55bee7ea8eed2cdcbd05bf675cbbf5c4382`
