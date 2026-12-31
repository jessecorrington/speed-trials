# Local review · ml-explore/mlx-examples

Verify a model file one chunk at a time · [Source at 796f5b53cab69a3d48a44233ce21aae889e94a08](https://github.com/ml-explore/mlx-examples/tree/796f5b53cab69a3d48a44233ce21aae889e94a08)

Feed the same SHA-256 implementation consecutive chunks for cached files and newly written files. Keep verifying the completed file on disk.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Large New · 4,194,321 → 1,048,576 largest checksum read in bytes (single observation per side)
- Large New calls · 1 → 5 nonempty reads (single observation per side)

Exercise only the pinned download helpers against synthetic local files and an in-memory response. Observe every file read during validation, including replacement and bad-source cases.

## Review scope

Review a patch · Add the mocked downloader tests to Whisper’s conversion suite. Check the supported Python versions before considering a standard library file-digest helper.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_chunk-export.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/ml-explore/mlx-examples/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve cache hits, warnings on stale files and rejection of a corrupt download. Never accept a partial digest.
Primary test · The largest checksum read for a 4 MiB file plus 17 bytes fell from 4,194,321 to 1,048,576 bytes. Exercise only the pinned download helpers against synthetic local files and an in-memory response. Observe every file read during validation, including replacement and bad-source cases.
Counterexample · The larger file required five nonempty reads instead of one. A 511-byte input still needed one, and an empty file needed none.
Trade-off · More Python calls and transient overlap between consecutive chunks can increase overhead. This does not reduce the total bytes read.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_chunk-export.zip](../downloads/pickup_chunk-export.zip)

SHA-256 · `8e472150cbe7650748238c02f3ef4a0e51aea88d8d17a73f8052b14881da9dc5`
