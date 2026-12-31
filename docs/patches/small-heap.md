# Local review · mourner/flatbush

Fit a spatial search queue into narrower IDs · [Source at 6fe1b26ce0582c65947ceed2dea59dbaa92bdc25](https://github.com/mourner/flatbush/tree/6fe1b26ce0582c65947ceed2dea59dbaa92bdc25)

A node offset addresses four coordinates. Tagged leaf IDs also fit in 16 bits while the box array has at most 65,536 elements. Keep that width during heap growth.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Node.js 26.8.1.

- 16383 points · 65,536 → 32,768 heap ID bytes (single observation per side)
- 16384 points · 65,536 → 65,536 heap ID bytes (single observation per side)

Read back indexes containing 432, 16,383 and 16,384 points. Request all neighbors to grow the heap, then check single and nested searches.

## Review scope

Review a patch · Add the last narrow root and first wide root cases beside the nested neighbor tests. Check declaration generation and mixed-array behavior.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_small-heap.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/mourner/flatbush/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve result order, nested filters and deserialization. Leave the on-disk index and the floating-point distances unchanged.
Primary test · At 16,383 points the ID array used 32,768 bytes instead of 65,536. Read back indexes containing 432, 16,383 and 16,384 points. Request all neighbors to grow the heap, then check single and nested searches.
Counterexample · One more point in the single-level fixture requires the original 32-bit offsets. Both heaps used 65,536 ID bytes.
Trade-off · Two possible array types can make the hot JavaScript path harder to optimize. Distance storage may still dominate.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_small-heap.zip](../downloads/pickup_small-heap.zip)

SHA-256 · `251e9dacd6a1b14e9ea1b5e3b88bfa3c59232e418026db2622c4c5bc26ff8e8c`
