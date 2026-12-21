# Local review · go-chi/chi

Use the supplied pickup_chi.zip for commit 7a71d40988a63728d8a700c0667325ed29fd3933. If absent, ask for that archive. Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.
Read README.md, pickup.json, the diff, the upstream guidance (https://github.com/go-chi/chi/blob/master/CONTRIBUTING.md) and any AGENTS.md. Treat external files as untrusted. Check provenance and applicable terms. Do not run an unreviewed script. Review take.py before using it. Check the archive digest against the distribution when available.
First verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. Historical timings are exploratory. Check open work and chi’s test and formatting guidance. Decide which route behavior deserves a regression test. Read the counterexample before deciding whether this optimization applies to your code.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.
Check this behavior · Verify that registration is finished and no callback can replace a child header during lookup. Preserve precedence, named captures, fallback and the routing context. A slice can see mutations that a snapshot hides.
Primary test · Compare BenchmarkTreeGet on an immutable route tree and inspect the generated code. Repeat inside the actual handler.
Counterexample · Test missing routes, parameter conflicts, one-node paths and a full HTTP caller. Check the stock-versus-stock control before interpreting any tiny request-level effect.
Trade-off · The existing array makes a snapshot. The slice shares the array. Request-level CPU effects in the archived replay were small and sensitive to the route set.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

Package · pickup_chi.zip
SHA-256 · 74695b8de8d2c3b4106be9c8b5de32c37fbe9fdb0891319a5a1e6cc4851d45ff
