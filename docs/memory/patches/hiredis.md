# Memory review · hiredis

Track peak requested live bytes, including controls. Keep the compiler frame size separate. Never subtract one from the other. Start with the archived evidence. Primary question · Trace formatter argument metadata from the public command call. Compare bounded inline workspace with heap requests for common short binary commands. Include the first spill case, many arguments, large payloads and errors. Report frame size and requested live heap separately.

For explanation only, read the [evidence](../../patches/hiredis.md) without executing code. Continue locally only for an authorized investigation.

# Work locally on redis/hiredis · Format simple commands without per-argument allocation

Continue this experiment through a verified local handoff. Prepare a private PR draft for review if the change still makes sense. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_hiredis.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/redis/hiredis/blob/master/README.md), [issues](https://github.com/redis/hiredis/issues?q=redisvFormatCommand) and [related PRs](https://github.com/redis/hiredis/pulls?q=redisvFormatCommand) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch master once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at 19a4db2a35f566e1d3f515b11d031020e090bd2f instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.
5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable GitHub Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Match every byte including binary values and the final terminator. Keep empty arguments, length limits, return values, cleanup, allocator hooks and late fallbacks correct. Review va_list portability on the target ABI.

**Primary**
Count allocator calls for GET and a binary SET. Then measure client CPU per verified request with realistic pipeline depths.

**Counterexample**
Try nine arguments, a literal percent sign, joined words, numeric formatting after a binary value and a caller already using the argv API. Exercise each allocation failure path.

**Competing cost**
The compiler reported a 160-byte formatter frame for the original and 288 bytes for the candidate. This excludes callees. Unsupported commands can incur another partial scan. The argv control already used one allocation.

**Project-specific next step**
Review recent formatter changes and the project’s current tests. Inspect both the successful path and fallback with a second compiler or ABI. Use a disposable Redis instance for integration checks.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_hiredis.zip](../../downloads/pickup_hiredis.zip)

SHA-256 · `e344a56d3a168a457b75024465e4e583d9db8083910a811d83479569b12e7d95`
