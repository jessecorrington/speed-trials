# Local review · karpathy/llama2.c

Expand one quantized token row at a time · [Source at 350e04fe35433e6d2941dce5a1f53308f87058eb](https://github.com/karpathy/llama2.c/tree/350e04fe35433e6d2941dce5a1f53308f87058eb)

The quantized runner maps the full int8 table with its group scales and expands every row on startup. Decode only the selected row directly into the activation vector. Reuse the quantized classifier if it is shared.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- 256 tokens · 33,008 → 240 weight mapping heap bytes (single observation per side)
- 8 tokens · 1,264 → 240 weight mapping heap bytes (single observation per side)

Two synthetic layers with four query heads and two KV heads. Nine positions, 8 or 256 vocabulary entries, groups of 4, 8 or 16 and shared or independent classifiers. The wrapper counts malloc requests inside the mapping function.

## Review scope

Check ownership · Review the teaching project’s scope and check for overlapping quantized implementations. Offer a small standalone comparison before asking for a change to runq.c.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_token-row.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/karpathy/llama2.c/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep the original group indexing and float multiplication, the mapped tensor layout, the independent classifier case and logits for every step. Leave the file format alone.
Primary test · For 256 rows of width 32, mapping the weights requested 33,008 heap bytes before and 240 after. Two synthetic layers with four query heads and two KV heads. Nine positions, 8 or 256 vocabulary entries, groups of 4, 8 or 16 and shared or independent classifiers. The wrapper counts malloc requests inside the mapping function.
Counterexample · Try repeated tokens and a tiny vocabulary. Eight rows saved only 1,024 requested bytes. The 256-row mapped embedding including scales still needs 12,288 bytes.
Trade-off · Decoding moves work into the token loop and can touch a cold mapped page for each new row. The count excludes the file mapping, the activation vector, allocator overhead and residency.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_token-row.zip](../downloads/pickup_token-row.zip)

SHA-256 · `5368fd3dffa90a160d18e4a82e6ac67e3a0b1950e10ca6a989d2e7d7a7b2869e`
