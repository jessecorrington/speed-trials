# Local review · mafintosh/csv-parser

Keep eight bytes between CSV chunks · [Source at 3629a97cc456d009686656b4df4aee860ef781fe](https://github.com/mafintosh/csv-parser/tree/3629a97cc456d009686656b4df4aee860ef781fe)

Take just the incomplete row into the next read. Copy it into an independent buffer only when its backing store is at least 64 KiB and the tail spans less than an eighth of it.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Node.js 26.8.1.

- 8 byte tail · 65,536 → 8 bytes backing pending row (single observation per side)
- 32768 byte tail · 65,536 → 65,536 bytes backing pending row (single observation per side)

The check reads the pending buffer’s backing length between two writes. It also splits quoted, raw, CRLF and multibyte inputs at different offsets.

## Review scope

Review a patch · Bring the split cases to csv-parser’s stream tests. Keep the copy only if fewer live slabs justify the cost.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_csv-tail.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/mafintosh/csv-parser/blob/master/.github/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve raw fields, quoted newlines, UTF-8 splits, byte offsets and row length errors.
Primary test · An eight-byte tail kept 65,536 bytes alive through the parser. The patch holds eight. The check reads the pending buffer’s backing length between two writes. It also splits quoted, raw, CRLF and multibyte inputs at different offsets.
Counterexample · A half-full tail still borrows the large store. Raw fields retained by a reader can keep it alive independently.
Trade-off · Small copies add allocation and memory traffic. The two cutoffs need evidence from different chunk sizes.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_csv-tail.zip](../downloads/pickup_csv-tail.zip)

SHA-256 · `8240db5ec38ee4e3a95360644333a49c8544ab86c919bdb9f47f22a66370b6b1`
