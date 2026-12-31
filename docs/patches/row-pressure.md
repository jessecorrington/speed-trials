# Local review · mafintosh/csv-parser

Pause CSV parsing inside a large chunk · [Source at 3629a97cc456d009686656b4df4aee860ef781fe](https://github.com/mafintosh/csv-parser/tree/3629a97cc456d009686656b4df4aee860ef781fe)

When push reports a full readable side, save the scan position and resume at the next record on demand. Carry the original quote and byte-offset state.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Node.js 26.8.1.

- 128 records · 128 → 16 rows queued before reads (single observation per side)
- 5 records · 5 → 5 rows queued before reads (single observation per side)

Write a split buffer while withholding reads. Inspect readableLength, drain through async iteration, then check an overlong row and an early destroy.

## Review scope

Discuss first · Add pipe, cancellation and reentrant reader tests across supported Node versions. Review the other CSV buffer patch separately before combining them.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_row-pressure.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/mafintosh/csv-parser/blob/master/.github/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve order, exact offsets, quoted newlines, errors after a pause and destruction of a stalled stream.
Primary test · A paused reader had 128 parsed rows queued. With the patch it held 16 and still received all 128. Write a split buffer while withholding reads. Inspect readableLength, drain through async iteration, then check an overlong row and an early destroy.
Counterexample · A five-row input queued five rows on both sides. Pausing can keep the original input slab alive longer.
Trade-off · Suspension adds state and can interact with Transform callbacks, cancellation and consumer reentrancy.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_row-pressure.zip](../downloads/pickup_row-pressure.zip)

SHA-256 · `7152a329e63aa0db954a55d5c456831547c8bae6b4e8a9f981101ca78abbabf5`
