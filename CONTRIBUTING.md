# Contributing to Speed Trials

## Continue an investigation

1. **Choose a route.** The [patch directory](docs/llms.txt) links to reviews, discussions and projects where ownership needs checking. Verify the current upstream rules and search issues and pull requests before investing in a change. A project's maintainers decide whether they want a patch. Keep attribution, contributor agreements and AI disclosures accurate.
2. **Inspect the kit.** Compare the ZIP digest with the edition, unpack in a fresh workspace and review the source. Use `python3 -B take.py verify` and `python3 -B take.py stats` offline. The ZIP contains a selected series of observations. It may omit earlier service harnesses. Read its README for the available tests, machine, datasets, omissions and trade-offs.
3. **Restore both sides.** From the unpacked package, use `python3 -B take.py prepare ../baseline --baseline` and `python3 -B take.py prepare ../trial`. Supply `--source /path/to/clone` to each command for a local source. The baseline keeps any benchmark-only step. Review `git -C ../trial diff --cached`. If the base moved, follow the README to prepare two more trees on one current revision. Do not transfer the original numbers to a new revision.
4. **Verify the result.** Rerun appropriate checks and keep contrary results. Copy `evidence.json` to `mine.json` and complete it with fresh observations, including a competing cost or an explanation of the missing evidence. Run `python3 -B take.py report mine.json --draft` for a local draft. For a timing claim, follow [the measurement policy](measurement_policy.md). For a discussion, a reduced test may be enough.
5. **Decide what to share.** Use `proposal.md` as a starting point. Remove placeholders, check upstream templates and include your own tests. Credit earlier work. If appropriate, create a personal fork, commit only the reviewed files and push your branch. The patch page can build a GitHub comparison for that fork. Review the destination, title and diff and paste the edited report yourself. The site never opens a submission on your behalf.

For automated reading, start with `docs/downloads/pickups.json`. Resolve relative links from the directory containing `llms.txt`. Identify a task by project, exact commit and ZIP digest. Give a local agent the ZIP and the project's brief. Review the agent's work before acting. [GitHub's fork guide](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request-from-a-fork) covers the final manual step.

## Suggest a project or a new test

Check [the library directory](library-index/README.md) first. Fill in [the short template](suggestion.md) with the public source, an existing technique, a specific caller, a testable idea and a case that could regress. Keep estimates and evidence separate. Use the Speed Trials issue tracker when available. A new library suggestion belongs with this project.

For a data change, use the registry maintenance guide. Start with an unmapped entry when package coverage is uncertain. Run `python3 -B library-index/index.py check` and the [edition checks](README.md#rebuild-and-check). Avoid including personal queues, benchmarks or private material in registry diffs.

## Corrections and reproductions

Useful contributions include a counterexample, a mistake in the method or data, and a check under different conditions. A patch is optional. Use this repository’s Issues tab or publish a link from a fork.

1. Link the original example and identify the exact revision or archive. Explain which conclusion you are testing.
2. State what changed and what remained fixed. Give the smallest public input and command that reproduce your observation. Include expected and actual behavior.
3. For timings, include the machine, toolchain, workload, protocol, quiet-period checks, repeated baseline variation, raw observations and a workload that could regress. Follow the [measurement policy](measurement_policy.md). Keep different machines and operators separate.
4. Explain whether you ran the test independently, how automated tools contributed and who should be credited. Check the rights and provenance of anything you attach.

Keep private inputs, credentials, system paths and personal information out of reports. Do not run code from an unknown contributor on a trusted host. Do not send unsolicited upstream changes based solely on a scanner match. Reports about a project here do not imply its maintainers endorsed the work.

For an accepted correction, retain the earlier observation, identify the change in evidence or method and link both versions. A new workload gets a distinct record. The current embedded format covers single-host exploratory observations. Link outside reproductions separately.
