# Local review · nmslib/hnswlib

Fit more visit stamps on each page · [Source at b3f1fcc45747df9a89a0bc44ab07226b344aa5d5](https://github.com/nmslib/hnswlib/tree/b3f1fcc45747df9a89a0bc44ab07226b344aa5d5)

Offer a one-byte visit stamp in place of the two-byte default. Keep the generation reset and zero sentinel so searches can reuse the same array.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Spread · 16 → 8 modeled host pages touched (single observation per side)
- Before full clear · 65,535 → 255 nonzero stamps (single observation per side)

Use the host page size and the actual element width to group 128 array offsets on aligned pages. Force wrap in a standalone list and a 96-point graph, then compare search output.

## Review scope

Discuss first · Review hnswlib #291 and visited-list reuse work. Keep this exploratory until wrap costs and build compatibility are understood.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_large-pages.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/nmslib/hnswlib/blob/develop/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Produce identical nearest neighbors and distances even when the stamp wraps. Keep the default type and compile every translation unit consistently.
Primary test · On the 16 KiB host-page model, 128 spread-out marks touched eight pages instead of 16. Use the host page size and the actual element width to group 128 array offsets on aligned pages. Force wrap in a standalone list and a 96-point graph, then compare search output.
Counterexample · Clustered marks stayed on one page. The shorter counter allows 255 nonzero stamps before clearing, down from 65,535.
Trade-off · A full clear can dominate tail latency and memory traffic. The compile-time switch affects a public type and can break mixed builds.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_large-pages.zip](../downloads/pickup_large-pages.zip)

SHA-256 · `0029207b4f236b7636fc558414e2fbc6a4dd07d4cc196e8ecad02c3e4fa0b00c`
