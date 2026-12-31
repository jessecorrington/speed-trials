# Memory review · pgx

Report the signed change from warm separately from size per reader. Respect borrowed views. Follow the discussion-first route. Start with the archived evidence. Primary question · Follow a wide DataRow followed by a narrow query on a pooled connection. Find the last reference to each distinct receive buffer when the connection goes idle. Keep a permitted row view alive, overwrite all columns and include the next read. Check reader size, clearing work and protocol lifetime.

For explanation only, read the [evidence](../../patches/pgx.md) without executing code. Continue locally only for an authorized investigation.

# Work locally on jackc/pgx · Release large result buffers after ReadyForQuery

Continue this experiment through a verified local handoff. Prepare a design discussion. Stop before a PR unless the maintainers invite code. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_pgx.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/jackc/pgx/blob/master/CONTRIBUTING.md), [issues](https://github.com/jackc/pgx/issues?q=DataRow%20buffer%20retention) and [related PRs](https://github.com/jackc/pgx/pulls?q=DataRow%20buffer%20retention) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch master once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at e2af963a22aee973e9c4c407c2037c0fb78b65b3 instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.
5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Respect the lifetime of each borrowed message through the next Receive. Verify DataRow, CopyData and FunctionCallResponse, including errors, nil values and connection recovery.

**Primary**
Check expired references with the included wire test. Then measure retained heap on eight idle connections after simultaneous large results and a subsequent narrow query.

**Counterexample**
Test small results, a complete column overwrite, ordinary single-row traffic and sequential queries that can reuse the same underlying memory.

**Competing cost**
The reader grew from 48 to 56 bytes on this build, moving from the 48-byte to the 64-byte allocation class. The single-row protocol replay added work. Live latency was variable. Released references need not reduce RSS.

**Project-specific next step**
Start with a minimal issue under pgx’s contribution guidance. Unless an exception applies, an unsolicited PR may be closed without review. Compare #845 and #2752 without assuming the same cause. Bring the reduced reproducer and reader size cost. Offer code if the maintainer wants it.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_pgx.zip](../../downloads/pickup_pgx.zip)

SHA-256 · `f10f19760c8a12ebad049cb701990717d2093e082093af4578ffda2517fb40e2`
