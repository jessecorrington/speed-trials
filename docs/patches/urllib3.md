# Local review · urllib3/urllib3

Read a response slice without a temporary BytesIO · [Source at 7323ae37bcb51dca5d9f02d54c49e351e63bb58c](https://github.com/urllib3/urllib3/tree/7323ae37bcb51dca5d9f02d54c49e351e63bb58c)

Serving one 64 KiB response chunk in 1 KiB reads built 64 BytesIO accumulators. The candidate copies the requested slice directly to bytes and keeps a view of the remainder. Reads spanning several chunks still use the accumulator.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS arm64, CPython 3.14.7. The fixture imports the selected source checkout directly.

- One 64 KiB chunk · 64 → 0 BytesIO objects (single observation per side)
- Across 512 B chunks · 64 → 64 BytesIO objects (single observation per side)

The fixture checks 72 split points and seven read widths on a 71-byte payload. It then serves the same 64 KiB payload in four chunk layouts. A temporary module-local wrapper counts BytesIO construction only during get. A local version string replaces the generated package metadata.

## Review scope

Check ownership · Read the two prior queue optimizations. Check issues and pending PRs, then coordinate with the existing contributor if the work overlaps. Follow urllib3’s policy on duplicate solutions before opening a PR. Include a real decoder and peak memory in a follow-up.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_urllib3.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/urllib3/urllib3/blob/main/docs/contributing.rst) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Return bytes and preserve identity on an exact bytes hit. Keep the queue length, partial views and subsequent chunks in order. Check empty reads, over-reads, zero and negative lengths, get_all and repeated reads.
Primary test · Read a single 64 KiB queue entry in 64 calls of 1 KiB. Count constructions of the module’s BytesIO accumulator and check every byte.
Counterexample · Run the same 1 KiB reads over 512-byte, 1 KiB and 1,500-byte chunks. Check mixed partial and exact reads with another entry still queued. Track how long a small suffix pins its original allocation.
Trade-off · A memoryview can keep its full backing chunk alive. Returned bytes still need storage. Fewer accumulator objects do not demonstrate smaller peak memory or faster HTTP responses.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_urllib3.zip](../downloads/pickup_urllib3.zip)

SHA-256 · `e275fb26e39c091ed72631b6727366fd6ce47789787d042ff2e15a9c41b2b335`
