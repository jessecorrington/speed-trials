# Local review · ml-explore/mlx-examples

Use the MLX attention primitive for unmasked inputs · [Source at 796f5b53cab69a3d48a44233ce21aae889e94a08](https://github.com/ml-explore/mlx-examples/tree/796f5b53cab69a3d48a44233ce21aae889e94a08)

CLIP projects keys, queries and values and materializes a score matrix. For compatible unmasked heads, use the scaled attention primitive. Keep the explicit calculation for additive masks and different value widths.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Vision · 1 → 0 explicit softmax graph nodes (single observation per side)
- Different width · 1 → 1 explicit softmax graph nodes (single observation per side)

Two 64-wide heads, seeded float32 projections, a 65-token self-attention input and 11-by-13 cross attention. The check inspects the lazy MLX graph before evaluation.

## Review scope

Review a patch · Check the CLIP example’s minimum MLX version and attention work in other encoders. Bring the explicit mask and gradient cases.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_clip-attention.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/ml-explore/mlx-examples/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve scaling, head order, output shape, additive mask semantics and gradients. Check both the vision and text paths.
Primary test · The unmasked GPU graph replaced two explicit matrix products and softmax with one attention primitive. Two 64-wide heads, seeded float32 projections, a 65-token self-attention input and 11-by-13 cross attention. The check inspects the lazy MLX graph before evaluation.
Counterexample · Supply a causal mask or a different value width. Both still have an explicit softmax. Repeat with different query and key lengths.
Trade-off · The backend can expand a fused primitive into several operations. Graph nodes do not measure GPU kernel launches, latency or peak memory. Reduction order may alter rounding.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_clip-attention.zip](../downloads/pickup_clip-attention.zip)

SHA-256 · `c251a128a8aa0da1a835468a62f67a03d0882e7b18b35031b3bc02c0929fcd83`
