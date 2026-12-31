# Local review · valyala/fastjson

Keep one JSON subtree across parser reuse · [Source at d652a1b1909d3520389b2c287ca3cf3aa3791451](https://github.com/valyala/fastjson/tree/d652a1b1909d3520389b2c287ca3cf3aa3791451)

Copy the chosen keys, raw strings, numbers and child nodes into another arena. Let the parser consume its next document immediately.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- 32768 discarded bytes · 40,960 → 0 source buffer bytes referenced by survivor (single observation per side)
- 32768 copied text · 0 → 29 arena text bytes written (single observation per side)

Keep a nested value from a document with and without a 32 KiB log. Inspect surviving text addresses, overwrite parser storage and compare serialization and lookup behavior.

## Review scope

Check ownership · Check fastjson #136 on address stability. Test source and destination lifetimes, deep structures and aliases before considering a new API.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_value-arena.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/valyala/fastjson/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve duplicate keys, escape state, number spellings, nulls and order. Reusing the original parser must leave the copy unchanged.
Primary test · A surviving subtree stopped referencing a 40,960-byte source buffer. Copying it wrote 29 text bytes and used eight arena value slots. Keep a nested value from a document with and without a 32 KiB log. Inspect surviving text addresses, overwrite parser storage and compare serialization and lookup behavior.
Counterexample · With no large discarded field the source buffer was only 96 bytes. The copy still needed eight value slots and 28 text bytes.
Trade-off · A deep copy duplicates shared nodes and requires an acyclic input. The destination can retain its own buffers until released.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_value-arena.zip](../downloads/pickup_value-arena.zip)

SHA-256 · `a95cb05671a50f1d9882ba10a0853f6a0a2add804b61183cfcaee4afca4e05ba`
