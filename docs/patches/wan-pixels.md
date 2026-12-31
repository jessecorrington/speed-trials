# Local review · ml-explore/mlx-examples

Pass byte pixels to the device before CLIP normalization · [Source at 796f5b53cab69a3d48a44233ce21aae889e94a08](https://github.com/ml-explore/mlx-examples/tree/796f5b53cab69a3d48a44233ce21aae889e94a08)

The Wan CLIP loader expands pixels to float32 in NumPy. Keep resizing in Pillow and pass bytes to MLX. A compiled expression casts, scales and normalizes on the active device.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- RGB pixels · 602,112 → 150,528 input bytes passed to MLX (single observation per side)
- Mean and deviation · 0 → 24 input bytes passed to MLX (single observation per side)

The test tracks bytes entering the MLX array constructor. It supplies generated pixel ramps from a local file and checks the output against the original normalization on both devices.

## Review scope

Review a patch · Check the Wan image pipeline and its sibling normalization before proposing a change. Include the CPU fallback and error bound with the contribution.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_wan-pixels.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/ml-explore/mlx-examples/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep RGB conversion, bicubic resizing, channel order, float32 output and the leading batch dimension. Compare each channel to the NumPy path.
Primary test · The 224 × 224 RGB input passed to MLX shrank from 602,112 to 150,528 bytes, plus 24 bytes of constants. The test tracks bytes entering the MLX array constructor. It supplies generated pixel ramps from a local file and checks the output against the original normalization on both devices.
Counterexample · Run a tiny RGBA input, a larger grayscale one and a full RGB ramp, with the CPU selected as well as the GPU. The new path also passes two three-float vectors to MLX.
Trade-off · MLX can pay compilation and dispatch overhead on a single image. On unified memory the size of the array argument does not tell us how much traffic crossed a bus.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_wan-pixels.zip](../downloads/pickup_wan-pixels.zip)

SHA-256 · `83b050a71094e4b753f75ecfab086c7856929a2d8caf7b95158513b609a5bc95`
