# Work locally on apache/arrow-rs · Skip redundant UTF-8 decoding for inline ASCII views

Continue this experiment through a verified local handoff. Check ownership and prepare a coordination note. Stop before proposing a PR. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_arrowrs.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/apache/arrow-rs/blob/main/CONTRIBUTING.md), [issues](https://github.com/apache/arrow-rs/issues?q=inline%20ASCII%20StringView%20validation) and [related PRs](https://github.com/apache/arrow-rs/pulls?q=inline%20ASCII%20StringView%20validation) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch main once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at 45163a5a177c2bda191b10d8876abdd4628d0e87 instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.
5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable GitHub Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Never skip the padding check. Preserve UTF-8 rejection, validation errors, BinaryView behavior, non-inline bounds and prefix checks. Verify that every caller of the shared helper can safely skip the ASCII callback.

**Primary**
Test fixed and random inline lengths, then compare full in-memory IPC reads on a disclosed mix of values.

**Counterexample**
Include truncated UTF-8, repeated short non-Latin names, a 12-to-13-byte boundary, external values and a BinaryView control.

**Competing cost**
The extra branch can cost time for short non-ASCII strings. The repeated 東京 case went in the wrong direction in the archived run.

**Project-specific next step**
Check issue ownership, comments and related PRs under AGENTS.md before taking work. Issue #7014 concerns a different SIMD strategy. Do not claim or close it based on this example. Coordinate first. Keep the benchmark as the first commit. Follow the current fork Actions instructions and disclose AI assistance.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_arrowrs.zip](../downloads/pickup_arrowrs.zip)

SHA-256 · `3bebaa118df13978bead99177545e84f1fe65c975c52f49a05a373b0881c0e3d`
