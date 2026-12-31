# Work locally on nmslib/hnswlib · Separate cosine scratch buffers across workers

Continue this experiment through a verified local handoff. Prepare a design discussion. Stop before a PR unless the maintainers invite code. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_cosine-scratch.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/nmslib/hnswlib/blob/develop/CONTRIBUTING.md), [issues](https://github.com/nmslib/hnswlib/issues?q=normalization%20false%20sharing) and [related PRs](https://github.com/nmslib/hnswlib/pulls?q=normalization%20false%20sharing) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch develop once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at b3f1fcc45747df9a89a0bc44ab07226b344aa5d5 instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.

For a fresh count, review `probe.py`, `checks/observe.py`, the other fixtures and the target build. With permission to execute the project in isolation, run `python3 -B probe.py ../work ../counts` from the kit. It exports both tracked trees, runs the same fixture on each and records the results in `../counts/observations.json`. Check the logs. Complete the context in `../counts/measured.json`, including any unmeasured costs. For this workflow use `python3 -B take.py finish ../work --evidence ../counts/measured.json`. Use a new output folder for every run. A smaller count cannot establish a speedup.

5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Keep dimension checks, cosine normalization, result order and single-thread capacity. Verify scratch offsets on both graph and brute-force paths.

**Primary**
With seven floats per worker, 31 of 32 possible starting offsets shared a 128-byte line. Padding eliminated all 31 at a cost of 128 bytes per worker. Build the Python extension in a fresh directory. Observe the actual worker stride. Enumerate all float-aligned offsets for 64- and 128-byte lines. Compare single- and three-thread queries on the same 32 vectors.

**Counterexample**
Use seven, 31, 32 and 33 dimensions. Vary the starting offset and consider a target with a smaller line. Compare one worker to three.

**Competing cost**
The test computes overlap from the compiled stride. A shared cache line in the address model does not establish simultaneous writes or measured invalidations. More space may harm cache locality.

**Project-specific next step**
Ask about portable cache-line policy first. Show evidence from both index implementations and consider whether a per-worker allocation would simplify the bindings.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_cosine-scratch.zip](../downloads/pickup_cosine-scratch.zip)

SHA-256 · `e459bb3748ded1194d3c466acc757938ae75e04e3a8dc5c277be9b070fc85aa8`
