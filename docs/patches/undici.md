# Local review · nodejs/undici

Replace a form field without rebuilding the entry list · [Source at 24e27aeef35993cb2dfd2fc4bdf76d0c732f659c](https://github.com/nodejs/undici/tree/24e27aeef35993cb2dfd2fc4bdf76d0c732f659c)

A form with 1,024 fields had 256 entries named tag. Replacing that field created 1,791 temporary entry slots in arrays returned by slice and filter. A read cursor and a write cursor kept the first position, skipped later duplicates and used zero such slots.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS arm64, Node.js 26.8.1. The fixture loads FormData from the prepared checkout.

- Every fourth field · 1,791 → 0 temporary entry slots (single observation per side)
- No matching field · 0 → 0 temporary entry slots (single observation per side)

The fixture checks 511 duplicate layouts for lists of zero through eight fields against a separate list model, then checks File and reentrant conversion. For the counts it wraps slice and filter only around set, counts returned entry slots and restores both methods before validating the output.

## Review scope

Review a patch · Read the earlier first-entry fix, check for work on the same method and run the project’s FormData Web Platform Tests. Include a case with a live iterator in any proposal. Review Undici’s contributor certificate yourself.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_undici.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/nodejs/undici/blob/main/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Convert the name and value before inspecting the list. Preserve insertion order, File identity and filename conversion, live iterator behavior and the no-match append path. Check every internal consumer of the private entry list for aliases.
Primary test · Try FormData.set on a large form with a repeated name. Count only references copied into arrays returned by slice and filter for that call.
Counterexample · Try one field, an absent key, a unique key near the end, duplicate runs and an iterator already in progress. Repeat with a value whose conversion appends another field.
Trade-off · The compacted array can retain backing capacity. Index writes and truncation can cost more on tiny forms. The counter excludes the final array, JavaScript heap size, garbage collection and request encoding.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_undici.zip](../downloads/pickup_undici.zip)

SHA-256 · `85e65e2a6401206a8b76dbbaeb9acabd0433b2e43926dc5975f8326f8b022937`
