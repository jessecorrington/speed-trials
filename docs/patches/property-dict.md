# Local review · mapbox/geobuf

Store repeated property strings once · [Source at 30e3c72136f1785ebd2d6e88a472f7de9e15806e](https://github.com/mapbox/geobuf/tree/30e3c72136f1785ebd2d6e88a472f7de9e15806e)

Geobuf already stores key and value indexes. Assign a string one slot within a group and reuse its number. Keep nested objects separate.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Node.js 26.8.1.

- 1 distinct values · 679 → 244 wire bytes (single observation per side)
- 32 distinct values · 701 → 701 wire bytes (single observation per side)

Encode a point with one, eight and 32 distinct strings, then a mixed collection with custom fields. Use the locked pbf 4.0.1 package and round-trip the results.

## Review scope

Review a patch · Verify interoperability with another Geobuf decoder. Offer the string-only case first so object identity stays unchanged.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_property-dict.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/mapbox/geobuf/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Decode the same geometry and properties, including mixed types, empty strings, Unicode and independently mutable objects.
Primary test · A feature with 32 copies of one string shrank from 679 to 244 encoded bytes. Encode a point with one, eight and 32 distinct strings, then a mixed collection with custom fields. Use the locked pbf 4.0.1 package and round-trip the results.
Counterexample · All distinct strings took 701 bytes on both sides. The additional map is pure overhead on that input.
Trade-off · Dictionary lookups consume CPU and temporary memory. Confirm interoperability with other readers that may expect one value per property.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_property-dict.zip](../downloads/pickup_property-dict.zip)

SHA-256 · `66c493bd2f1e7b2f1c08a83968d65eb2b460ee48f0742edd0ce8d44c83d463fa`
