# Local review · golang/go

Find the inliner’s hot cutoff once · [Source at 371ba8d4f3f1af045923d00f53984f48568b7818](https://github.com/golang/go/tree/371ba8d4f3f1af045923d00f53984f48568b7818)

After a long prefix, binary-search for the first cumulative weight whose percentage exceeds the cutoff. Use the original floating comparison to preserve rounding at ties and integer comparisons for the remaining edges.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Compiler profile · 4,679 → 79 percentage calculations (single observation per side)
- Inline profile · 4 → 4 percentage calculations (single observation per side)

Check the pinned selector against the stock implementation on archived and synthetic weights. Rebuild the local compiler with a clean overlay and compile the same upstream fixture without PGO, with its profile and with the unrelated compiler profile.

## Review scope

Discuss first · Run the full compiler suite on a fresh matching Go tree. Check whether the percentage calculations affect total compile time before pursuing a change through Go’s review process. Check Go’s contribution guide and issue process. Go reviews code on Gerrit.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_pgo-cutoff.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/golang/go/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Match every selected edge and the exact cutoff bits, including strict boundaries, empty profiles, tiny profiles and weights near integer limits.
Primary test · Go’s compiler profile selected the same 4,678 edges with 79 percentage calculations instead of 4,679. Check the pinned selector against the stock implementation on archived and synthetic weights. Rebuild the local compiler with a clean overlay and compile the same upstream fixture without PGO, with its profile and with the unrelated compiler profile.
Counterexample · A short profile still took four calculations. With matching training the example lost two direct calls but grew from 240 to 576 bytes of arm64 code on both compilers. An unrelated profile kept both calls.
Trade-off · Small or highly skewed inputs can pay more for the extra branch or search. Profile processing may be a tiny part of compilation.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_pgo-cutoff.zip](../downloads/pickup_pgo-cutoff.zip)

SHA-256 · `c49d07a3602f8204a9e62bb80ea9e7dc4b7010acb033f4ba79d97580250acd03`
