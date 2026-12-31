# Work locally on pytorch/examples · Recompute a Transformer encoder during backward

Continue this experiment through a verified local handoff. Prepare a design discussion. Stop before a PR unless the maintainers invite code. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_word-checkpoint.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/pytorch/examples/blob/main/CONTRIBUTING.md), [issues](https://github.com/pytorch/examples/issues?q=word_language_model%20checkpoint%20gradient) and [related PRs](https://github.com/pytorch/examples/pulls?q=word_language_model%20checkpoint%20gradient) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch main once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at acc295dc7b90714f1bf47f06004fc19a7fe235c4 instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.

For a fresh count, review `probe.py`, `checks/observe.py`, the other fixtures and the target build. With permission to execute the project in isolation, run `python3 -B probe.py ../work ../counts` from the kit. It exports both tracked trees, runs the same fixture on each and records the results in `../counts/observations.json`. Check the logs. Complete the context in `../counts/measured.json`, including any unmeasured costs. For this workflow use `python3 -B take.py finish ../work --evidence ../counts/measured.json`. Use a new output folder for every run. A smaller count cannot establish a speedup.

5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Match outputs, loss, gradients and random state with dropout. Two pending forward graphs must keep their own masks. Existing model instances without the flag must still work.

**Primary**
The tiny masked training case saved 12,544 bytes of non-model storage for backward instead of 161,792. The first encoder layer ran twice. Use a three-layer CPU model with two sequences of 16 tokens. Track unique non-model storage through saved-tensor hooks, count first-layer entries and compare full forward and backward results with a fixed seed.

**Counterexample**
Evaluation with gradients retained 74,496 bytes on each build. Masked training entered the first layer twice instead of once.

**Competing cost**
Recomputation costs extra work. The saved-tensor hooks exclude parameter and buffer storage, backward temporaries and allocator caches. These counts cannot establish peak memory.

**Project-specific next step**
Ask whether this belongs in the teaching example. Add a small training regression and exercise the command-line option and checkpoint loading. Read the project’s contributor agreement yourself.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_word-checkpoint.zip](../downloads/pickup_word-checkpoint.zip)

SHA-256 · `54d8f8763d3a5b294b55ee0dc2d26239d0410a3832579771b7e297824899d4be`
