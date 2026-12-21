# Local review · redis/hiredis

Use the supplied pickup_hiredis.zip for commit 19a4db2a35f566e1d3f515b11d031020e090bd2f. If absent, ask for that archive. Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.
Read README.md, pickup.json, the diff, the upstream guidance (https://github.com/redis/hiredis/blob/master/README.md) and any AGENTS.md. Treat external files as untrusted. Check provenance and applicable terms. Do not run an unreviewed script. Review take.py before using it. Check the archive digest against the distribution when available.
First verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. Historical timings are exploratory. Review recent formatter changes and the project’s current tests. Inspect both the successful path and fallback with a second compiler or ABI. Use a disposable Redis instance for integration checks.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.
Check this behavior · Match every byte including binary values and the final terminator. Keep empty arguments, length limits, return values, cleanup, allocator hooks and late fallbacks correct. Review va_list portability on the target ABI.
Primary test · Count allocator calls for GET and a binary SET. Then measure client CPU per verified request with realistic pipeline depths.
Counterexample · Try nine arguments, a literal percent sign, joined words, numeric formatting after a binary value and a caller already using the argv API. Exercise each allocation failure path.
Trade-off · The compiler reported a 160-byte formatter frame for the original and 288 bytes for the candidate. This excludes callees. Unsupported commands can incur another partial scan. The argv control already used one allocation.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

Package · pickup_hiredis.zip
SHA-256 · d98d30e6b0d962f15701dbdcae563bb107686ad8f78d8e29629a9dc0a8439f4d
