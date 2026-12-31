# Local review · redis/redis-py

Send a three-piece Redis command together · [Source at c1cf11f90790154ce94d09da017d3a52b89c7615](https://github.com/redis/redis-py/tree/c1cf11f90790154ce94d09da017d3a52b89c7615)

Use a short byte vector on plain blocking sockets that support sendmsg. If the write stops inside a segment, send only the remaining bytes.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Packed SET · 3 → 1 Python socket write calls (single observation per side)
- Timeout socket · 3 → 3 Python socket write calls (single observation per side)

Use a local socket pair, the actual command packer and a concurrent reader. Force a split inside the second piece, then verify the bytes at EOF.

## Review scope

Discuss first · Discuss the sync-only fast path alongside asyncio’s existing writelines path. Run both transport suites and project linters before an upstream proposal.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_gather-send.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/redis/redis-py/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Deliver the exact command in order. Keep the existing sendall path for wrapped sockets, timeouts, memoryviews, long vectors and single pieces.
Primary test · Packing a SET with a 7,000-byte value produced three pieces. The sync writer sent them through one socket call instead of three. Use a local socket pair, the actual command packer and a concurrent reader. Force a split inside the second piece, then verify the bytes at EOF.
Counterexample · Forcing a short write brought the count back to three. Other transports retained their original path.
Trade-off · Testing eligibility and handling partial progress adds work. Python-level send calls can contain more than one system call.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_gather-send.zip](../downloads/pickup_gather-send.zip)

SHA-256 · `4112652958b74648419f3db9e3de62a54c0bf0aee96f62646d619322b54582aa`
