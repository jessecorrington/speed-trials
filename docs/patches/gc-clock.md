# Local review · simonw/sqlite-utils

Keep the debugger out of routine CLI startup · [Source at ede1f8ff4d8b0c3de3559bebe92ee57c2d2bc564](https://github.com/simonw/sqlite-utils/tree/ede1f8ff4d8b0c3de3559bebe92ee57c2d2bc564)

The optional debugger is used only inside one error handler. Import it there so routine commands skip its initialization work.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Cold imports · 262 → 256 additional modules loaded (single observation per side)
- Warm imports · 0 → 0 additional modules loaded (single observation per side)

Use a fresh isolated interpreter and call the CLI directly twice. Convert a local row, then stub the debugger for a failing conversion. Import Click’s test runner only after measuring imports.

## Review scope

Review a patch · Run the full conversion suite and check the debug flag manually in a terminal. Keep test-runner imports outside the measured startup path.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_gc-clock.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/simonw/sqlite-utils/blob/main/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve help, successful conversion, rollback and the post-mortem callback when a conversion fails with the debug flag.
Primary test · Cold help imported 256 additional modules instead of 262. A successful conversion no longer imported pdb. Use a fresh isolated interpreter and call the CLI directly twice. Convert a local row, then stub the debugger for a failing conversion. Import Click’s test runner only after measuring imports.
Counterexample · A second help call loaded zero new modules in both builds. A host that already imported the debugger can hide the difference.
Trade-off · This moves import cost to an error path. Python and dependency versions affect the module set, and fewer imports may have little effect on startup.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_gc-clock.zip](../downloads/pickup_gc-clock.zip)

SHA-256 · `854c3ce4a0c991909da5d093a281972bfe69628a0f2c165abf87372a3f369b36`
