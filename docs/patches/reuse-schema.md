# Local review · d3/d3-dsv

Reuse the last generated CSV converter · [Source at 485751b00344f95f0fd9aee75e262ee09eef7f88](https://github.com/d3/d3-dsv/tree/485751b00344f95f0fd9aee75e262ee09eef7f88)

Use the generated function body as a stable key and keep only one converter. Skip retention for bodies longer than 8,192 characters.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Node.js 26.8.1.

- Repeated schema · 12 → 1 converter constructions (single observation per side)
- Alternating schema · 12 → 12 converter constructions (single observation per side)

Count Function constructions for repeated, alternating and wide headers. Exercise different delimiters and compare explicit row and column values.

## Review scope

Discuss first · Ask whether repeated-header workloads justify persistent module state. Preserve the existing code-generation and content-security behavior.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_reuse-schema.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/d3/d3-dsv/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve callbacks, skipped rows, exceptions, duplicate columns and a caller mutating the previous header list.
Primary test · Twelve files sharing a header constructed one row converter instead of 12. Count Function constructions for repeated, alternating and wide headers. Exercise different delimiters and compare explicit row and column values.
Counterexample · Alternating schemas and very wide headers still built 12 converters.
Trade-off · Each parse still constructs the key. The module holds a function and its body between calls, and the JavaScript engine may already share compiled code.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_reuse-schema.zip](../downloads/pickup_reuse-schema.zip)

SHA-256 · `0255757b5c7345fab28ad05582870dc34c8e769136a0ab75581e8dbfd8f6c4cc`
