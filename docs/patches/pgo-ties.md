# Local review · golang/go

When every edge becomes hot · [Source at 371ba8d4f3f1af045923d00f53984f48568b7818](https://github.com/golang/go/tree/371ba8d4f3f1af045923d00f53984f48568b7818)

A threshold can split equally weighted call sites by symbol order. Letting the whole tie through makes selection consistent and erases selectivity on this profile.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Compiler profile · 4,678 → 4,970 edges tagged hot (single observation per side)
- Full coverage · 4,970 → 4,970 edges tagged hot (single observation per side)

Overlay the selector in the installed Go compiler’s inline package after checking the baseline. Use the pinned compiler profile and synthetic ties. Separately compile the upstream inline fixture with and without its supplied profile.

## Review scope

Keep local · Keep this diff local. Bring a smaller reproducer and a bounded alternative to Go’s compiler discussion only if other profiles confirm a problem. Check Go’s contribution guide and issue process. Go reviews code on Gerrit.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_pgo-ties.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/golang/go/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Handle empty and complete selections. Keep all edges above the cutoff and preserve the sorted order.
Primary test · Including 292 tied edges made all 4,970 edges in Go’s compiler profile hot. Keep this as a counterexample. Overlay the selector in the installed Go compiler’s inline package after checking the baseline. Use the pinned compiler profile and synthetic ties. Separately compile the upstream inline fixture with and without its supplied profile.
Counterexample · At full coverage, both selectors picked 4,970 edges. In the six-edge fixture, including the boundary group picked all six instead of four.
Trade-off · Extra hot call sites can increase inlining work and code size, even when the extra sites contribute little to total weight.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_pgo-ties.zip](../downloads/pickup_pgo-ties.zip)

SHA-256 · `4e5077a4d98dd5be54adec281814f845c17e20919ef3b3c552d89c3c1c15510a`
