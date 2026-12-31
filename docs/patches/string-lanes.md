# Local review · DaveGamble/cJSON

Skip plain JSON in sixteen-byte groups · [Source at 6d9f2443ab071f86e5d9b43025a40929ec41c46c](https://github.com/DaveGamble/cJSON/tree/6d9f2443ab071f86e5d9b43025a40929ec41c46c)

Compare complete 16-byte groups with quote and backslash on AArch64. Hand the first interesting group and every short tail to the original scanner.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Long · 512 → 0 scalar prefix iterations (single observation per side)
- Early escape · 65 → 65 scalar prefix iterations (single observation per side)

Run cJSON’s string tests. Put bounded strings at the end of a protected-page fixture, vary alignment and escape position, and compare output and offsets with the portable build.

## Review scope

Check ownership · Coordinate with cJSON #1139 on the separate copy pass. Confirm portability and sanitizer coverage before suggesting architecture-specific code.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_string-lanes.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/DaveGamble/cJSON/blob/master/.github/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve decoded text, consumed offsets, surrogate handling, malformed-input behavior and the portable path. No load may cross the supplied buffer.
Primary test · A 512-byte plain string skipped 512 bytes in NEON groups and ran zero scalar iterations in the first scan. Run cJSON’s string tests. Put bounded strings at the end of a protected-page fixture, vary alignment and escape position, and compare output and offsets with the portable build.
Counterexample · Seven bytes still took seven scalar iterations. An escape at the start preserved all 65 scalar iterations and added a vector check.
Trade-off · A second pass still copies the string. Branches, compiler support and an early escape can erase any first-pass benefit.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_string-lanes.zip](../downloads/pickup_string-lanes.zip)

SHA-256 · `82e23a6e942ecb680a7dd452bafadf554a952d7286b4e9a8a856ec29360ab315`
