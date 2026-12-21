# Local review · jackc/pgx

Use the supplied pickup_pgx.zip for commit e2af963a22aee973e9c4c407c2037c0fb78b65b3. If absent, ask for that archive. Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.
Read README.md, pickup.json, the diff, the upstream guidance (https://github.com/jackc/pgx/blob/master/CONTRIBUTING.md) and any AGENTS.md. Treat external files as untrusted. Check provenance and applicable terms. Do not run an unreviewed script. Review take.py before using it. Check the archive digest against the distribution when available.
First verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. Historical timings are exploratory. Start with an issue or discussion under pgx’s contribution guidance. Compare #845 and #2752 without assuming they have the same cause. Bring the reduced reproducer, object size cost and alternative cleanup points. Offer code only if the maintainer wants it.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.
Check this behavior · Respect the lifetime of each borrowed message through the next Receive. Verify DataRow, CopyData and FunctionCallResponse, including errors, nil values and connection recovery.
Primary test · Check expired references with the included wire test. Then measure retained heap on eight idle connections after simultaneous large results and a subsequent narrow query.
Counterexample · Test small results, a complete column overwrite, ordinary single-row traffic and sequential queries that can reuse the same underlying memory.
Trade-off · The reader grew from 48 to 56 bytes on this build, moving from the 48-byte to the 64-byte allocation class. The single-row protocol replay added work. Live latency was variable. Released references need not reduce RSS.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

Package · pickup_pgx.zip
SHA-256 · 84f54dc8d7288e588f365084cb82be2e6f290b4dfce26d2b700eee15d4ec153c
