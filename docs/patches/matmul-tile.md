# Local review · karpathy/llama2.c

Feed four dot products with each input visit · [Source at 350e04fe35433e6d2941dce5a1f53308f87058eb](https://github.com/karpathy/llama2.c/tree/350e04fe35433e6d2941dce5a1f53308f87058eb)

Accumulate four rows together so one input value feeds four products. Keep the addition order within each dot product and finish leftover rows separately.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- 16 output rows · 4,112 → 1,028 input vector element visits (single observation per side)
- 3 output rows · 771 → 771 input vector element visits (single observation per side)

Instrument source-level input visits for three matrix heights with 257 columns. Compile the CPU kernel with contraction disabled and compare every output.

## Review scope

Discuss first · Compare with other llama2.c matmul proposals. Split the portable and threaded evaluations so a single-core win cannot hide a scaling loss.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_matmul-tile.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/karpathy/llama2.c/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Match an independent dot-product reference, leave output canaries untouched and handle nonmultiples of four.
Primary test · For 16 rows of 257 weights, the loop visited input elements 1,028 times instead of 4,112. Instrument source-level input visits for three matrix heights with 257 columns. Compile the CPU kernel with contraction disabled and compare every output.
Counterexample · Three rows kept all 771 visits. Seventeen rows took 1,285 visits instead of 4,369 after the scalar tail.
Trade-off · Extra accumulators can increase register pressure or reduce work available to OpenMP threads. The compiler may already reuse input loads.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_matmul-tile.zip](../downloads/pickup_matmul-tile.zip)

SHA-256 · `148b6d7218beac13292f151deed8d689c878028d666c032bcdc02a0c0eb97ab2`
