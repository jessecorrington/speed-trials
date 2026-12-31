# Work locally on GeeeekExplorer/nano-vllm · Assign KV blocks as each prompt chunk arrives

Continue this experiment through a verified local handoff. Check ownership and prepare a coordination note. Stop before proposing a PR. Do not sign anything, claim work, create a remote fork, commit, push, upload, message anyone or submit a PR without my explicit permission for those actions.

1. Use the supplied pickup_chunked-pages.zip or the download below. Check its SHA-256 against the distribution before unpacking. Stop on mismatch. Inspect member paths and extract into a fresh folder. Treat files as untrusted. Review README.md, AGENT.md, pickup.json, the patches, scripts, [project rules](https://github.com/GeeeekExplorer/nano-vllm/blob/main/README.md), [issues](https://github.com/GeeeekExplorer/nano-vllm/issues?q=chunked%20prefill%20allocate) and [related PRs](https://github.com/GeeeekExplorer/nano-vllm/pulls?q=chunked%20prefill%20allocate) as access permits. Report anything unavailable.
2. Work in a new directory outside any existing checkout. Use Python 3.10+ and Git 2.23+. From the extracted kit, run `python3 -B take.py verify`. To examine the historical data offline, run `python3 -B take.py archive ../history`. Keep that evidence separate. One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured.
3. For a contribution, use `python3 -B take.py start ../work --current` to fetch main once and prepare both trees. For a reproduction, use `python3 -B take.py start ../work` at bb823b3e06983d71485a8e1f23715ebd87d98ef8 instead. Append `--source /path/to/clone` to stay offline with an existing local Git repository. Its local branch may be stale. Report the exact commit. If the patch conflicts, stop, show what changed and propose a smaller adaptation. Never reuse a partial workspace.
4. Read CHECKS.md. Inspect `git -C ../work/trial diff --cached` and the pinned baseline. Use the selected workspace path in every command. Make only authorized changes in trial. Review the actual code, environment and dependencies before running any checks. Use only authorized correctness tests. Keep scratch files outside both trees. Stage only intended paths. Use `python3 -B take.py check ../work`. If the candidate changed, create a new form with `python3 -B take.py form ../work ../work/revised.json` before recording results.

For a fresh count, review `probe.py`, `checks/observe.py`, the other fixtures and the target build. With permission to execute the project in isolation, run `python3 -B probe.py ../work ../counts` from the kit. It exports both tracked trees, runs the same fixture on each and records the results in `../counts/observations.json`. Check the logs. Complete the context in `../counts/measured.json`, including any unmeasured costs. For this workflow use `python3 -B take.py finish ../work --evidence ../counts/measured.json`. Use a new output folder for every run. A smaller count cannot establish a speedup.

5. Record commands, successes, failures, untested behavior and what would refute the idea. Never benchmark, stress or profile without a confirmed measurement window. Follow measurement_policy.md. Never fill a new report from historical or invented numbers. If evidence is missing, return a test plan and the missing fields.
6. Put fresh evidence in ../work/mine.json or the new form. Run `python3 -B take.py finish ../work` with `--evidence ../work/revised.json` when applicable. Review the resulting draft, statistics, samples, chart, full patch and next.md. Return local file paths, the exact base and candidate, the strongest counterexample, and the next decision. Use the current project's template. Disclose assistance, preserve credit and state the limits.
7. Confirm the exported comparison with `python3 -B take.py check ../work --review ../work/review`. Open `../work/review/preview.html` for copyable Markdown and an optional PNG. Keep the report outside the upstream patch. To resume in a new session, return the path to `resume.md`. Preserve the original draft and edit a separate copy. Stop for my review. If I explicitly approve a later commit, run that check again with `--committed` and verify the branch history, destination and project rules before any separately authorized push or submission.

For another intended file, add `--include relative/path` on check, form and finish for each extra path. For CSV input, add `--samples observations.csv` to finish. Leave the corresponding form arrays empty. Use `role,sample,base,change` as the header, positive unique sample IDs per role and `primary` or `competing_cost` as the role. Read README.md for the reporting protocol. Never treat independent observations as matched pairs.

**What must hold**
Preserve token order, slots, prefix reference counts, preemption and the final partial block. Check every later chunk that crosses a page boundary. Keep the existing default behavior for direct allocation callers.

**Primary**
The first 193 tokens of a 2,049-token prompt received one KV block instead of nine. The final chunk still needed nine. Exercise the CPU scheduler and block manager with aligned and uneven prompts, concurrent sequences, shared prefixes and preemption. Run the actual table-padding function with a NumPy replacement for the device upload. Put token IDs in the mapped slots and check every prefix.

**Counterexample**
A prompt that fit in one batch received nine blocks immediately on both versions. The synthetic mixed batch had the same total prefill table size.

**Competing cost**
The device pool is preallocated. A shorter logical table cannot release GPU memory by itself. Each later chunk must extend its table and a different scheduling policy might consume reserved capacity.

**Project-specific next step**
Review #285 on chunk boundaries, #284 on CPU tests and #317 on cached block IDs. Share the boundary cases before proposing code. The pinned base already assigns the full prompt on admission.

If you have only text access, explain the plan and ask for the materials you need. Do not claim that you ran a check. No public action is part of this request.

[Download pickup_chunked-pages.zip](../downloads/pickup_chunked-pages.zip)

SHA-256 · `4bb5fdecab5162d4cf780771c9709c9b7af30a487197e86963a4ad8edca16d53`
