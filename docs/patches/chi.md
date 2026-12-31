# Local review · go-chi/chi

Avoid a 96-byte copy during route lookup · [Source at 7a71d40988a63728d8a700c0667325ed29fd3933](https://github.com/go-chi/chi/tree/7a71d40988a63728d8a700c0667325ed29fd3933)

Iterate over a slice of the four child groups instead of taking a snapshot of all four headers at each visited node. The inspected 64-bit builds dropped the stack copy. Both versions showed zero heap allocations in the traversal test.

## Archived evidence

The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving. Go 1.27.0, darwin/arm64, GOMAXPROCS=1 for the traversal test. The Linux amd64 listing is cross-compiled.

- Traversal · 55.305 → 51.565 ns/op (medians, 18 per side, separate)
- Kubernetes routes · 3649.6201 → 3645.9122 CPU ns/request (medians, 32 per side, paired, median paired change -10.0021 CPU ns/request, candidate lower in 21 / 32)

The upstream TreeGet benchmark has 18 samples per side. The separate HTTP experiment used 32 rounds per schema, synthetic parameters, batches of 64 requests over a Unix socket and a 204 response with a checked route ID. It used a test-only selector in the same server. Each stock control compares two calls to unchanged code. The selector and the two route corpora are outside the patch.

## Review scope

Review a patch · Check open work and chi’s test and formatting guidance. Decide which route behavior deserves a regression test. Read the counterexample before deciding whether this optimization applies to your code.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_chi.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/go-chi/chi/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Verify that registration is finished and no callback can replace a child header during lookup. Preserve precedence, named captures, fallback and the routing context. A slice can see mutations that a snapshot hides.
Primary test · Compare BenchmarkTreeGet on an immutable route tree and inspect the generated code. Repeat inside the actual handler.
Counterexample · Test missing routes, parameter conflicts, one-node paths and a full HTTP caller. Check the stock-versus-stock control before interpreting any tiny request-level effect.
Trade-off · The existing array makes a snapshot. The slice shares the array. Request-level CPU effects in the archived replay were small and sensitive to the route set.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_chi.zip](../downloads/pickup_chi.zip)

SHA-256 · `04ba9f645cf508df6ae02c086f009c3ca29e25531b85d3826153d542733b8caf`
