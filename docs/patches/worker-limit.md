# Local review · rsennrich/subword-nmt

Start only workers with a distinct input range · [Source at 92d6139d07d30e12735a0af9e7f7f925ebe62c54](https://github.com/rsennrich/subword-nmt/tree/92d6139d07d30e12735a0af9e7f7f925ebe62c54)

Line alignment can send several planned boundaries to the same offset. Drop duplicate starts and the trailing EOF boundary before submitting work.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Long line · 8 → 1 requested pool processes (single observation per side)
- Even lines · 8 → 8 requested pool processes (single observation per side)

Use the real file splitter and worker code with a synchronous pool substitute. Compare text and byte vocabularies for long, short, skewed, empty and unterminated input.

## Review scope

Review a patch · Add split-boundary regression tests on supported platforms. Check the analogous apply_bpe path separately before sharing code.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_worker-limit.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/rsennrich/subword-nmt/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep token order and frequency identical to serial extraction for UTF-8 and bytes, including partial final lines.
Primary test · For one long line, the scheduler requested one process and one temporary counter file instead of eight of each. Use the real file splitter and worker code with a synchronous pool substitute. Compare text and byte vocabularies for long, short, skewed, empty and unterminated input.
Counterexample · Evenly distributed lines still requested eight processes. The skewed sample requested two, and empty input still constructed one job.
Trade-off · Scanning for line breaks still costs work. A few very long records can leave one worker with most of the computation.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_worker-limit.zip](../downloads/pickup_worker-limit.zip)

SHA-256 · `c7f41ca7b0f96ca1d4f4aa8fbafa7d117383adfe07c4d2eebe026f0abc54f274`
