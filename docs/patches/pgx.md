# Local review · jackc/pgx

Release large result buffers after ReadyForQuery · [Source at e2af963a22aee973e9c4c407c2037c0fb78b65b3](https://github.com/jackc/pgx/tree/e2af963a22aee973e9c4c407c2037c0fb78b65b3)

Reused frontend message slots can retain a large result after a narrow response. Try clearing borrowed slices through capacity at ReadyForQuery only when the reader has grown. Start with the small wire reproducer.

## Archived evidence

The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving. Go 1.27.0, PostgreSQL 16.16 over a Unix socket, macOS arm64. Reader sizes are build-specific.

- Retained heap · 8388480 → -128 delta bytes (medians, 6 per side, paired, median paired change -8.38861e+06 delta bytes, candidate lower in 6 / 6)
- Reader size · 48 → 56 bytes (single observation per side)

Six trials per result shape used eight pooled connections, a 1,048,448-byte field or 1,024-byte control, then three collections. Live delta is relative to a warm baseline and can be slightly negative. The separate automatic-GC test used ten trials and counted net live objects of at least 32,769 bytes. The single-row replay used 12 samples per build. The full database and latency harnesses are outside the package.

## Review scope

Discuss first · Start with a minimal issue under pgx’s contribution guidance. Unless an exception applies, an unsolicited PR may be closed without review. Compare #845 and #2752 without assuming the same cause. Bring the reduced reproducer and reader size cost. Offer code if the maintainer wants it.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_pgx.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/jackc/pgx/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Respect the lifetime of each borrowed message through the next Receive. Verify DataRow, CopyData and FunctionCallResponse, including errors, nil values and connection recovery.
Primary test · Check expired references with the included wire test. Then measure retained heap on eight idle connections after simultaneous large results and a subsequent narrow query.
Counterexample · Test small results, a complete column overwrite, ordinary single-row traffic and sequential queries that can reuse the same underlying memory.
Trade-off · The reader grew from 48 to 56 bytes on this build, moving from the 48-byte to the 64-byte allocation class. The single-row protocol replay added work. Live latency was variable. Released references need not reduce RSS.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_pgx.zip](../downloads/pickup_pgx.zip)

SHA-256 · `f10f19760c8a12ebad049cb701990717d2093e082093af4578ffda2517fb40e2`
