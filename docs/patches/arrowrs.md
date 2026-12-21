# Local review · apache/arrow-rs

Use the supplied pickup_arrowrs.zip for commit 45163a5a177c2bda191b10d8876abdd4628d0e87. If absent, ask for that archive. Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.
Read README.md, pickup.json, the diff, the upstream guidance (https://github.com/apache/arrow-rs/blob/main/CONTRIBUTING.md) and any AGENTS.md. Treat external files as untrusted. Check provenance and applicable terms. Do not run an unreviewed script. Review take.py before using it. Check the archive digest against the distribution when available.
First verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. Historical timings are exploratory. Check issue ownership, comments and related PRs under AGENTS.md before taking work. Issue #7014 concerns a different SIMD strategy. Do not claim or close it based on this example. Coordinate first. Keep the benchmark as the first commit. Follow the current fork Actions instructions and disclose AI assistance.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.
Check this behavior · Never skip the padding check. Preserve UTF-8 rejection, validation errors, BinaryView behavior, non-inline bounds and prefix checks. Verify that every caller of the shared helper can safely skip the ASCII callback.
Primary test · Test fixed and random inline lengths, then compare full in-memory IPC reads on a disclosed mix of values.
Counterexample · Include truncated UTF-8, repeated short non-Latin names, a 12-to-13-byte boundary, external values and a BinaryView control.
Trade-off · The extra branch can cost time for short non-ASCII strings. The repeated 東京 case went in the wrong direction in the archived run.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

Package · pickup_arrowrs.zip
SHA-256 · c7ab8856f1ae98ce9e587840a74528d14a9da459b277d317caaef28d5d83bba8
