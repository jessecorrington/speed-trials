# Local review · phoboslab/qoi

Decode one bounded run at a time · [Source at ffb2d2cb74a1de60819b21b939f7209aa53e91c1](https://github.com/phoboslab/qoi/tree/ffb2d2cb74a1de60819b21b939f7209aa53e91c1)

A QOI run represents up to 62 pixels. Handle the opcode once, write the repeated pixels together and stop at the declared output boundary.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Constant pixels · 249 → 5 outer decode iterations (single observation per side)
- Changing pixels · 249 → 249 outer decode iterations (single observation per side)

Encode solid, alternating-color and six-pixel groups across lengths around 62. Compare decoded bytes directly and count outer iterations and encoded payload size.

## Review scope

Keep local · The QOI README discourages performance pull requests. Keep this comparison in a local fork. Compare the decoder boundary cases with #326.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_pixel-run.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/phoboslab/qoi/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve RGB and RGBA conversion, the color index and the output bound, including a run longer than the remaining image.
Primary test · A solid strip of 249 pixels took five trips through the outer decoder loop instead of 249. Encode solid, alternating-color and six-pixel groups across lengths around 62. Compare decoded bytes directly and count outer iterations and encoded payload size.
Counterexample · Changing every pixel still required 249 outer iterations. Encoded sizes and the number of pixels written stayed the same.
Trade-off · A second loop adds a branch on short runs and may make noisy images slower.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_pixel-run.zip](../downloads/pickup_pixel-run.zip)

SHA-256 · `d8bfc95255f53f9a76a3b9e63fedcacac3a2ae2df7ef4c2a9dfb8de37893c9a5`
