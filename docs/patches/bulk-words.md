# Local review · rsennrich/subword-nmt

Count a line of vocabulary in one call · [Source at 92d6139d07d30e12735a0af9e7f7f925ebe62c54](https://github.com/rsennrich/subword-nmt/tree/92d6139d07d30e12735a0af9e7f7f925ebe62c54)

Pass the nonempty words of each line to Counter.update. Keep the exact space separator so an embedded tab still belongs to a word.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. CPython 3.13.15.

- Text · 0 → 128 tokens handled by native counter (single observation per side)
- Empty · 0 → 0 tokens handled by native counter (single observation per side)

Use repeated words, a tab, Unicode and empty fields in the vocabulary reader. Wrap the CPython counting helper and inspect a worker’s serialized shard in memory.

## Review scope

Review a patch · Run the subword-nmt tests and add fixtures for split boundaries across worker counts before proposing a shared helper.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_bulk-words.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/rsennrich/subword-nmt/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Return the same frequencies and first-seen order for text, byte input, dictionary mode and worker shards.
Primary test · CPython’s native counter handled all 128 tokens instead of zero in each text and byte example. Use repeated words, a tab, Unicode and empty fields in the vocabulary reader. Wrap the CPython counting helper and inspect a worker’s serialized shard in memory.
Counterexample · Empty input sent no words down either path. Short lines can spend more time constructing iterators than they save.
Trade-off · The improvement depends on interpreter internals. Alternative runtimes may implement Counter.update differently.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_bulk-words.zip](../downloads/pickup_bulk-words.zip)

SHA-256 · `39d82a207eb54ae9fbfe86150df3e4dec707768a48952a09ad44b5b31399779e`
