# Local review · prometheus/client_golang

Resolve label names before taking the write lock · [Source at 07a649b587de471c21cbd692ed2a9164a445ff9f](https://github.com/prometheus/client_golang/tree/07a649b587de471c21cbd692ed2a9164a445ff9f)

Deleting metrics by one label looked up the label’s position 4,096 times for a 4,096-metric vector. The candidate resolves it once before taking the write lock, then compares each metric at the known position. It still visits the vector.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS arm64, Go 1.27.0, GOMAXPROCS=3.

- 4096 metrics · 4,096 → 1 label name lookups (single observation per side)
- Empty vector · 0 → 1 label name lookups (single observation per side)

The local GaugeVec uses id, region and pool. One in four metrics has a hot pool. A scratch counter increments on indexOf entry. The check saves the count immediately after DeletePartialMatch, then inspects each survivor with DeleteLabelValues. Five workloads include an empty vector.

## Review scope

Check ownership · Check the collision fix, label ownership work, CONTRIBUTING.md and AGENTS.md. Ask where to evaluate the experiment, including whether the maintainers prefer exp/. Discuss scope before proposing a stable-package change. Review the DCO yourself.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_prometheus.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/prometheus/client_golang/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve constrained labels, curried views, collision handling, partial filters and exact deletion counts. Treat the descriptor and existing curry as immutable. Never append into a shared backing array or retain the caller’s label map.
Primary test · Delete one pool from a 4,096-metric vector. Verify every survivor as well as the return count. Count calls to indexOf during deletion only.
Counterexample · Try empty and one-metric vectors, unknown labels, a curried region, collisions and a filter that matches nothing. Check concurrent reads and collection under the race detector.
Trade-off · The new temporary filter can allocate and does work even on an empty vector. Name lookup counts cannot establish lock wait, collection latency or an allocation saving.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_prometheus.zip](../downloads/pickup_prometheus.zip)

SHA-256 · `0c2b1acde2db8cc12b63c5fee454237216c1099493e3033c08f2b9d0388d78d0`
