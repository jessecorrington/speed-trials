# Local review · karpathy/llama2.c

Grow the attention cache 32 positions at a time · [Source at 350e04fe35433e6d2941dce5a1f53308f87058eb](https://github.com/karpathy/llama2.c/tree/350e04fe35433e6d2941dce5a1f53308f87058eb)

Store keys and values for all layers in on-demand pages with a shorter final page. A single sequence grows only when it crosses a page boundary. Older pages stay alive for subsequent attention.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Position 1 · 24,832 → 8,224 KV and page table bytes (single observation per side)
- Position 97 · 24,832 → 24,864 KV and page table bytes (single observation per side)

Synthetic two-layer, single-sequence inference. The probe counts requests through calloc and subtracts the known unchanged activation, logits and attention sizes. It captures full logits on five total context lengths, including 1, 31, 32, 33 and 97.

## Review scope

Keep local · Keep this larger design in a fork. The reference project prioritizes a small implementation. Compare it independently of workspace reuse.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_paged-kv.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/karpathy/llama2.c/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve attention order, per-head offsets, grouped queries, zero initialization, sequence restarts and every output. Check partial construction and cleanup on the last page.
Primary test · One position in a 97-slot context needed 8,224 KV and table bytes instead of 24,832. At full context the new version used 32 more. Synthetic two-layer, single-sequence inference. The probe counts requests through calloc and subtracts the known unchanged activation, logits and attention sizes. It captures full logits on five total context lengths, including 1, 31, 32, 33 and 97.
Counterexample · Compare positions 32, 33 and 97. At position 33 the candidate requested 16,416 bytes. At position 97 the table adds four pointers to the full payload.
Trade-off · Each lookup adds address arithmetic and a page indirection. Allocation can fail mid-generation. The bytes include the page table, excluding allocator metadata and residency. Pages stay until state teardown.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_paged-kv.zip](../downloads/pickup_paged-kv.zip)

SHA-256 · `d8a8c5e7a75a2aa0bf18c25ff5fe1cd1a3348ce2348370a7b20f985fabb8907d`
