# Local review · ml-explore/mlx-examples

Count the scale tables in a quantized CLIP model · [Source at 796f5b53cab69a3d48a44233ce21aae889e94a08](https://github.com/ml-explore/mlx-examples/tree/796f5b53cab69a3d48a44233ce21aae889e94a08)

Quantize only compatible linear layers in 64-value groups after loading the original checkpoint. Leave partial groups and unrelated parameters alone.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- 4 bit · 346,628 → 104,708 parameter bytes including metadata (single observation per side)
- 4 bit overhead · 0 → 8,960 scale and bias table bytes (single observation per side)

Serialize a synthetic one-layer CLIP model locally and reload it at three precisions. Sum all parameter tensors, including scale and bias tables. Compare six embeddings against the original.

## Review scope

Discuss first · Discuss exporting prequantized weights versus quantizing at load time. Add coverage for partial groups and model variants before considering a format or API change.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_quant-scales.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/ml-explore/mlx-examples/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep ordinary loading exact, reject unsupported widths and check embedding shape, finite values and similarity for both text and images.
Primary test · Four-bit weights brought the tiny model from 346,628 to 104,708 parameter bytes, including 8,960 bytes for scales and biases. Serialize a synthetic one-layer CLIP model locally and reload it at three precisions. Sum all parameter tensors, including scale and bias tables. Compare six embeddings against the original.
Counterexample · Eight-bit weights used 140,548 bytes. The default held 346,628 on both builds. Loading still starts with the full checkpoint.
Trade-off · Quantization is lossy. Scale storage and workspaces add overhead, and the load-time peak can exceed that of the unquantized model.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_quant-scales.zip](../downloads/pickup_quant-scales.zip)

SHA-256 · `daca9380f9de3f609d441895a5d10d63c39734f30ee2d12a141de432de7faa85`
