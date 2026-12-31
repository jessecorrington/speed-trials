# Local review · gabime/spdlog

Reuse a formatting buffer across a ring dump · [Source at c8143c8df9ba3c3034be0e8f7b0a48409d1914d1](https://github.com/gabime/spdlog/tree/c8143c8df9ba3c3034be0e8f7b0a48409d1914d1)

Formatting 64 long log lines grew the scratch buffer on all 64 calls. Clearing the same local buffer between messages reduced that to one call. One large line also keeps more capacity around while the remaining short lines are formatted.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS arm64, Apple Clang 21.0.0 with C++17, -O2, header-only spdlog and bundled fmt.

- 64 long lines · 64 → 1 calls growing scratch (single observation per side)
- Capacity before last short line · 250 → 3,072 bytes (single observation per side)

Write 70 messages to a 64-entry sink and request the retained entries. The wrapper forwards each call to the normal pattern formatter. It checks the bytes after another append to detect aliasing. One separate C++20 std::format check exercised the same input. The archived CSV uses only bundled fmt.

## Review scope

Review a patch · Check the earlier ring buffer fix and the v1.x branch. Ask reviewers to try a formatter that appends into existing storage and another using their deployed fmt version. Include the capacity tradeoff.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_spdlog.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/gabime/spdlog/blob/v1.x/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Pass an empty destination to the formatter each time. Keep the buffer local to last_formatted. Preserve wrapping, limit, line endings, embedded zeros and independent ownership of returned strings.
Primary test · Observe the destination capacity immediately before and after each call to the normal %v formatter on 64 records of 2,048 bytes.
Counterexample · Check a short batch, one line and a long record followed by 63 short ones. Record capacity before formatting the last short line. Try both fmt and std::format.
Trade-off · On the bundled fmt build, capacity on the last short line rose from 250 to 3,072 bytes. Custom formatters can observe this difference. Counting calls that grew the destination does not count every allocation or the returned strings.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_spdlog.zip](../downloads/pickup_spdlog.zip)

SHA-256 · `66e1b4556c8114439524f38a62811f4cfe082cc49dcd287805abbcba50f6dbc4`
