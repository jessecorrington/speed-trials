# Local review · phoboslab/qoi

Give back the spare space after encoding · [Source at ffb2d2cb74a1de60819b21b939f7209aa53e91c1](https://github.com/phoboslab/qoi/tree/ffb2d2cb74a1de60819b21b939f7209aa53e91c1)

The encoder reserves for the worst case. Let callers with a compatible reallocator shrink a buffer that ends up less than half full.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Apple Clang 21.0.0.

- Solid · 24,576 → 96 allocator usable bytes (single observation per side)
- Noise · 24,576 → 24,576 allocator usable bytes (single observation per side)

Use solid and seeded noise RGBA tiles. Inspect usable block size with the host allocator, decode the output, disable the hook and inject a failed shrink.

## Review scope

Keep local · The QOI README discourages performance pull requests. Keep this comparison in a local fork. Test custom allocators and a moving resize.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_small-blocks.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/phoboslab/qoi/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve the encoded bytes, round-trip pixels, default allocator contract and original pointer on resize failure.
Primary test · A solid 64 × 64 image encoded to 90 bytes. Its allocator block shrank from 24,576 usable bytes to 96. Use solid and seeded noise RGBA tiles. Inspect usable block size with the host allocator, decode the output, disable the hook and inject a failed shrink.
Counterexample · Noisy pixels used 20,484 encoded bytes. Both builds kept a 24,576-byte block there and made zero resize attempts.
Trade-off · A resize can move data, briefly need a second allocation or leave the original size class unchanged. Short-lived buffers may gain little.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_small-blocks.zip](../downloads/pickup_small-blocks.zip)

SHA-256 · `9e9a691f9d61b6b7bca7e59cdefdcc1db543fc6fb23bb2d95f74c1569f9310f9`
