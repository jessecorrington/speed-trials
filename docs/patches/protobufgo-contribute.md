# Work locally on protocolbuffers/protobuf-go · Size packed varint slices in eight-byte groups

Continue this experiment through a verified local handoff. Prepare a design discussion. Stop before a PR unless the maintainers invite code. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_protobufgo.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/protocolbuffers/protobuf-go/blob/master/CONTRIBUTING.md), [issues](https://github.com/golang/protobuf/issues?q=packed%20varints%20capacity) and [related PRs](https://github.com/protocolbuffers/protobuf-go/pulls?q=packed%20varints%20capacity) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch master once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at f523cf3c589e22c9961bcb2833871a881321d747 instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.
5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable GitHub Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Preserve merge behavior, overflow and truncation errors, growth on nonempty destinations, unknown fields and portability. Keep the generator and generated code consistent.

**Primary**
Compare sequential packed uint32 decoding into fresh and reused slices. Check the result in the application or an RPC.

**Counterexample**
Check four values, nonempty destinations with limited spare capacity, mixed widths, invalid tails, fields split across segments and platforms without fast bit counting.

**Competing cost**
Small fresh fields have little room to improve. The reservation step adds code and maintenance cost. Allocation counts were unchanged on the archived long inputs. The RPC effect was much smaller than the isolated decoder effect.

**Project-specific next step**
Discuss the design in golang/protobuf before submitting code. Confirm the contributor agreement and read the current instructions. The code repository is protocolbuffers/protobuf-go. Keep the benchmark-only step separate.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_protobufgo.zip](../downloads/pickup_protobufgo.zip)

SHA-256 · `14e25d00d089baa9a974ac2e4879dbdb2c3581709242932fc617b0c29c8b4036`
