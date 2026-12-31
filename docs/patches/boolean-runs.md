# Local review · parquet-go/parquet-go

Recognize runs of ones after a mixed bitmap byte · [Source at 94272fb36efba59465ceea2c00b73f66288ffd9c](https://github.com/parquet-go/parquet-go/tree/94272fb36efba59465ceea2c00b73f66288ffd9c)

Fix one comparison in the Boolean literal scanner. It currently skips runs of all-one bytes and splits strings of identical mixed bytes. Stop on equal neighbors only when they are both all zeros or both all ones.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Ones after literal · 519 → 9 encoded bytes (single observation per side)
- Short ones · 9 → 10 encoded bytes (single observation per side)

Use the Go encoder and decoder, then decode again with an independent byte-aligned reader. Exhaust all 1,364 nonempty sequences of up to five bytes over four symbols. Vary the run size across header boundaries.

## Review scope

Review a patch · Read #617 and #620 on Boolean compatibility first. Keep the change scoped to the literal scanner. Offer the short-run counterexample alongside the regression and confirm cross-reader behavior.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_boolean-runs.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/parquet-go/parquet-go/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve the four-byte payload length, low-bit order, run tags and Boolean run values of zero or one. Keep the original bitmap unchanged. Other readers must decode it exactly.
Primary test · One mixed byte followed by 512 bytes of ones took 9 encoded bytes instead of 519, including the length prefix. Use the Go encoder and decoder, then decode again with an independent byte-aligned reader. Exhaust all 1,364 nonempty sequences of up to five bytes over four symbols. Vary the run size across header boundaries.
Counterexample · A four-byte input with just two consecutive all-one bytes grew from 9 bytes to 10. Alternating all-zero and all-one bytes stayed at 518 bytes.
Trade-off · A new run header can cost more than it saves on short runs. A smaller encoded column can also compress differently in the enclosing page.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_boolean-runs.zip](../downloads/pickup_boolean-runs.zip)

SHA-256 · `a70b4efaa0cc927f53463ad20e71742bceccc9d37ed95d2238ef1189bb04e791`
