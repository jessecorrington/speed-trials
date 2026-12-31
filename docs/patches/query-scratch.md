# Local review · karpathy/llama2.c

Reuse the query vector after the attention barrier · [Source at 350e04fe35433e6d2941dce5a1f53308f87058eb](https://github.com/karpathy/llama2.c/tree/350e04fe35433e6d2941dce5a1f53308f87058eb)

The head loop is the final reader of the query. Reuse that storage for the output projection. A new query overwrites the same memory in the next layer.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- 32 dimensions · 27,472 → 27,344 run state bytes requested (single observation per side)
- 16 dimensions · 528 → 464 run state bytes requested (single observation per side)

Count the real calloc requests for one state. Exercise five combinations of context, head count, model width and hidden width in the single-threaded C implementation.

## Review scope

Check ownership · Ask whether the small memory saving merits the lifetime dependency. Keep the cache layout unchanged while testing this patch.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_query-scratch.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/karpathy/llama2.c/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve the barrier between the attention loop and output projection, the separate input vector and the full residual update. Free the shared allocation once.
Primary test · A width-32 run state requested 27,344 bytes instead of 27,472, saving one vector. Count the real calloc requests for one state. Exercise five combinations of context, head count, model width and hidden width in the single-threaded C implementation.
Counterexample · The two feedforward buffers still need 512 bytes. Try a width of 16 and a hidden width smaller than the model width. Check any parallel or fused head implementation for overlapping lifetimes.
Trade-off · This saves one model-width vector per runner. It ties two phases together and may preclude pipelining them. A longer context can make the relative saving negligible.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_query-scratch.zip](../downloads/pickup_query-scratch.zip)

SHA-256 · `0a1e011e688279f5f4ba694ec00871493876129b57cf73c2e844b081dacfdf77`
