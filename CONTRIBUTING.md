# Contributing with Speed Trials

**Want to improve a library?** [Pick a candidate patch](README.md#pick-up-a-patch), compare it with current upstream code and prepare a reproducible case for the people who maintain that library. The kits help you get as far as a local draft. You own the submission and the conversation that follows.

**Want to improve Speed Trials itself?** See [corrections and reproductions](#corrections-and-reproductions) or [suggest a project](#suggest-a-project-or-a-new-test). This is a finished collection. I may miss issues and pull requests, so forks and independent experiments are welcome.

## Continue an investigation

1. **Choose a route.** The [patch directory](docs/llms.txt) links to reviews, discussions and projects where ownership needs checking. Verify the current upstream rules and search issues and pull requests before investing in a change. A project's maintainers decide whether they want a patch. Keep attribution, contributor agreements and AI disclosures accurate.
2. **Choose how far to go.** On a patch page choose **Work locally** for local development or **Explain only** for a first reading. Choose **Copy agent prompt** and paste it into your agent. The explanation includes the evidence. Local work needs a fresh workspace, shell, Git 2.23+, Python 3.10+ and the project-specific toolchain. The hosted prompt contains the kit URL. Offline, open Speed Trials in the agent or supply the matching ZIP. The project's `-contribute.md` link covers the manual steps.
3. **Verify the source.** Match the full ZIP digest before extraction. Review file paths, the README, the patch, scripts, project rules and dependencies. Run `python3 -B take.py verify` from the extracted kit. To recompute earlier evidence without fetching source, run `python3 -B take.py archive ../history`. Open `../history/preview.html`.
4. **Prepare the comparison.** Run `python3 -B take.py start ../work --current` once to fetch the upstream branch and prepare both checkouts at the same commit. For the recorded base omit `--current`. For a local source append `--source /path/to/clone`. Review `git -C ../work/trial diff --cached`. A shared benchmark, when present, goes into both trees. The original clone stays untouched. No fork is needed.
5. **Develop and test.** Edit and stage only intended changes in `../work/trial`. Leave `../work/baseline` untouched. Read `../work/CHECKS.md`. Use `python3 -B take.py scratch ../work ../fixture` for temporary test files. From the kit, run `python3 -B take.py check ../work`. For each additional path use `--include relative/path` on subsequent workspace checks and exports. After an edit use `python3 -B take.py form ../work ../work/revised.json` and repeat the relevant tests for that new tree.
6. **Record your own evidence.** Fill `../work/mine.json` for the original candidate or the fresh form for the revised candidate. Include your host, inputs, build, commands, failures, counterexample and competing cost. Explain an unmeasured cost. Follow [the measurement policy](measurement_policy.md) before timing. Use the supplied `proposal.md` for a discussion if you have no measurements. Never transfer archived observations into a new comparison.
7. **Export a review.** Run `python3 -B take.py finish ../work`. For a new form append `--evidence ../work/revised.json`. For CSV input add `--samples observations.csv` as described in the kit. Use `--out` for another export. Open `../work/review/preview.html` for the draft and labeled chart. Review `stats.json`, `samples.csv`, `evidence.json`, `candidate.patch` and `next.md` as well. Verify the comparison with `python3 -B take.py check ../work --review ../work/review`. To switch agents, use **Copy follow-up prompt** or `resume.md` and provide the kit, workspace and review directory. Keep the original files intact. Tailor a separate `submission.md` to the project. Check for private data before sharing any file.
8. **Decide what to share.** A discussion or ownership check can be the right stopping point. If the project welcomes a PR, verify the current base and edit your draft for its actual template. Credit prior work and disclose assistance. After an approved commit use the preceding check with `--committed`. Inspect every commit before publishing to your fork. The patch page can build a GitHub comparison. The Markdown includes a table and a plain-text chart. Optionally attach the PNG saved from the preview. Review the rendered comparison, title and text before submitting. Public actions require explicit approval and happen outside Speed Trials.

For automated reading, start with `docs/downloads/pickups.json`. Resolve relative links from the directory containing `llms.txt`. Identify a task by project, exact commit and ZIP digest. The `brief` field starts a review, `contribution` continues the work and `lesson_urls` points to the handbook. Give an offline agent the ZIP with the corresponding brief. Review the agent's work before acting. [GitHub's fork guide](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork) covers the final manual step.

## Check a specific operation on both builds

The [combined download](docs/downloads/patch_kits.zip) has separate folders for all 84 kits. Open one candidate’s `kit` folder. For a kit with `probe.py`, follow steps 1 through 5, review the fixture and the build rules, then run `python3 -B probe.py ../work ../counts` when you have permission to run the code. This creates scratch copies of both tracked trees outside the checkouts. Use a fresh output folder every time.

Read both logs and `../counts/observations.json`. Fill in the context and missing costs in `../counts/measured.json`. Use `python3 -B take.py finish ../work --evidence ../counts/measured.json` for step 7 and verify the review. If the guard stayed flat, report that. If the primary count fell, still check what else got more expensive. Run timing studies on clean, uninstrumented builds only after confirming a quiet window.

## Take the result upstream

Check the latest project instructions and related work again. A kit’s suggested route reflects what was known when it was prepared.

- **Keep local.** Use the diff to test a mechanism or break an assumption. For example, QOI discourages performance PRs. Keep the experiment in your own copy.
- **Someone is already working on it.** Offer a reproducer, an additional test or a review on the existing thread. Coordinate before opening another PR.
- **The design needs agreement.** Start a discussion with the workload, the competing cost and the decision you need from maintainers. For example, ask when pgx should release a large buffer and show the case where overwriting every column removes the benefit.
- **The project welcomes a patch.** Follow its contribution process. Keep the diff focused and include a regression test. In your PR, give the source revision, the exact commands, the input, a before/after comparison and a case that got worse or stayed the same. Link related work and disclose assistance according to project rules.

Respect contribution rules even when the code applies cleanly. For example, hnswlib targets `develop`, Go uses Gerrit, and TinyDB asks contributors to write their own issue and PR descriptions. The local notes are for your own review.

Keep the original export intact. A change to your patch or the upstream base can invalidate the measurements. Recheck the new diff, rerun the affected tests and update your evidence before replying to review. Follow CI and answer maintainers’ questions. If a regression outweighs the gain, explain what you learned and withdraw or revise the proposal.

## Suggest a project or a new test

Check [the library directory](library-index/README.md) first. Fill in [the short template](suggestion.md) with the public source, an existing technique, a specific caller, a testable idea and a case that could regress. Keep estimates and evidence separate. Use the Speed Trials issue tracker when available. A new library suggestion belongs with this project.

For a data change, use the registry maintenance guide. Start with an unmapped entry when package coverage is uncertain. Run `python3 -B library-index/index.py check` and the [edition checks](README.md#rebuild-and-check). Avoid including personal queues, benchmarks or private material in registry diffs.

## Memory investigations

The [memory directory](docs/downloads/memory_index.json) lists hypotheses separately from archived studies. To extend the library index, add a corresponding investigation and control to `memory/projects.json`. Confirm that the lesson ID in `memory/catalog.json` fits the caller. A new lesson needs a worked example, an alternate case, a speed question in `source/lessons/tradeoffs.ts` and a check in `checks/memory_models.ts`. Rebuild both editions using [the edition guide](edition.md).

For an observation, follow the [memory protocol](memory/README.md). Identify which bytes, whose ownership and what point in time. Keep a competing cost and an adverse workload with the result. Preserve signed warm deltas. A local report is private by default. Check provenance and remove sensitive information before sharing anything.

## Corrections and reproductions

Useful contributions include a counterexample, a mistake in the method or data, and a check under different conditions. A patch is optional. Use this repository’s Issues tab or publish a link from a fork.

1. Link the original example and identify the exact revision or archive. Explain which conclusion you are testing.
2. State what changed and what remained fixed. Give the smallest public input and command that reproduce your observation. Include expected and actual behavior.
3. For timings, include the machine, toolchain, workload, protocol, quiet-period checks, repeated baseline variation, raw observations and a workload that could regress. Follow the [measurement policy](measurement_policy.md). Keep different machines and operators separate.
4. Explain whether you ran the test independently, how automated tools contributed and who should be credited. Check the rights and provenance of anything you attach.

Keep private inputs, credentials, system paths and personal information out of reports. Do not run code from an unknown contributor on a trusted host. Do not send unsolicited upstream changes based solely on a scanner match. Reports about a project here do not imply its maintainers endorsed the work.

For an accepted correction, retain the earlier observation, identify the change in evidence or method and link both versions. A new workload gets a distinct record. The current embedded format covers single-host exploratory observations. Link outside reproductions separately.
