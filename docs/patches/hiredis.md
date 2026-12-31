# Local review · redis/hiredis

Format simple commands without per-argument allocation · [Source at 19a4db2a35f566e1d3f515b11d031020e090bd2f](https://github.com/redis/hiredis/tree/19a4db2a35f566e1d3f515b11d031020e090bd2f)

For up to eight literal words or standalone %s and %b arguments, keep pointers and lengths on the stack and let the argv formatter allocate the final RESP command. A copied argument list preserves the fallback for more complex formats.

## Archived evidence

The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving. Apple Clang 21, macOS arm64. Historical release build at -O3 with NDEBUG. Redis 8.12.2 ran on the same machine over a Unix socket.

- SET · 11 → 1 allocator calls (single observation per side)
- Formatter stack frame · 160 → 288 bytes (single observation per side)
- Numeric fallback · The median change within pairs was +15.69 CPU ns/op. The candidate was lower in 4 of 12 pairs. Comparing the two medians alone suggests a decrease.

Separate instrumented calls count allocation requests including reallocations, with an 11-byte key and a 16-byte SET value. CPU series use the normal allocator, 12 alternating pairs and verified responses at depths 1 and 64. The download includes the formatter fixture and correctness harness. The Redis client series is an archived extract, with no live server harness in this kit.

## Review scope

Review a patch · Review recent formatter changes and the project’s current tests. Inspect both the successful path and fallback with a second compiler or ABI. Use a disposable Redis instance for integration checks.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_hiredis.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/redis/hiredis/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Match every byte including binary values and the final terminator. Keep empty arguments, length limits, return values, cleanup, allocator hooks and late fallbacks correct. Review va_list portability on the target ABI.
Primary test · Count allocator calls for GET and a binary SET. Then measure client CPU per verified request with realistic pipeline depths.
Counterexample · Try nine arguments, a literal percent sign, joined words, numeric formatting after a binary value and a caller already using the argv API. Exercise each allocation failure path.
Trade-off · The compiler reported a 160-byte formatter frame for the original and 288 bytes for the candidate. This excludes callees. Unsupported commands can incur another partial scan. The argv control already used one allocation.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_hiredis.zip](../downloads/pickup_hiredis.zip)

SHA-256 · `4e09240dab25adbb68f9805aa59cfa2d07165df7870f09b5ae29245b5e2b5dc0`
