# Local review · golang/go

Group the import reader’s small fields · [Source at 371ba8d4f3f1af045923d00f53984f48568b7818](https://github.com/golang/go/tree/371ba8d4f3f1af045923d00f53984f48568b7818)

Move the two byte-sized fields together after the naturally aligned fields. Leave the parser’s byte handling untouched.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Reader · 72 → 64 bytes per struct (single observation per side)
- Fields · 58 → 58 declared field bytes (single observation per side)

Compile the pinned reader with its own unit tests. Inspect field sizes, offsets and alignment and parse a BOM-prefixed source with two imports.

## Review scope

Discuss first · Check the related readers in go/build, cmd/go/internal/build and modindex. Stop if compiler output or real workloads give no reason to reorder. Check Go’s contribution guide and issue process. Go reviews code on Gerrit.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_node-stride.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/golang/go/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve comments, byte-order marks, import boundaries, syntax errors and the source prefix returned to the caller.
Primary test · The Go command’s import reader shrank from 72 to 64 bytes. Its fields still occupied 58 bytes. Compile the pinned reader with its own unit tests. Inspect field sizes, offsets and alignment and parse a BOM-prefixed source with two imports.
Counterexample · The parsed prefix stayed at 33 bytes in both builds. A short-lived reader may stay on the stack or be optimized away.
Trade-off · A smaller struct can make no difference in a larger frame. Go also has related readers whose source should stay easy to compare.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_node-stride.zip](../downloads/pickup_node-stride.zip)

SHA-256 · `442304c7304a03ce02ccc416e80bc81a250643dbdc047b2c9bd9452f76dd0888`
