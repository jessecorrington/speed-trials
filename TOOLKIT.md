# Speed Trials toolkit

Read the [measurement policy](measurement_policy.md) before timing. Collect performance numbers only in a confirmed free window. Keep CPU and GPU copy counts distinct from allocated bytes.

This toolkit lets you find a lead in Go code, benchmark trusted programs in any language, and record a result that others can examine. Nothing here sends a report, schedules a job or creates a pull request.

## Choose a starting point

- **One or several repositories.** Open **Scan a repo** on the site for a read-only prompt. Use **Reports** to inspect, resume or compare the returned `speed-trials.json`. The separate `downloads/scan.zip` combines both Go scanners and a CLI that checks the report format. Its README covers supported inputs and sampling.
- **Your own project.** Start with [the local guide](PROJECT.md). Use the project's actual caller, current build and tests. The website's **My project** page turns that context into a private plan. To compare time per operation, prepare `case.json` there. Open the file in **Toolkit → Design a test** to refine it, or follow the [adapter guide](starter/README.md#bring-a-different-project) for `starter/trial.py`. Load a complete `result.json` in **Run log**. Keep frame times, percentiles and throughput in the project's own harness.

- **Existing work.** In the static site, open Patches. Read the project guidance and download the ZIP. For an agent, include the matching brief. Each package has a separate `take.py` helper and its own checks. Use the README in the package for the exact commands.
- **A new library scan.** On a library page, copy the scan brief and give it to an agent with a local checkout and this toolkit. For an unlisted library, use the generic brief under Toolkit. See [agent instructions](AGENTS.md). The first pass reads source and should stop with concrete evidence, a test plan or no useful lead.
- **Memory footprint.** Choose Memory on the site for a separate toolkit, a read-only Go scanner, a Python ownership exercise and a portable observation format. Start with `memory/llms.txt` relative to the site root. The Memory toolkit has its own README and downloadable archive.
- **A library suggestion.** Start with [the suggestion template](suggestion.md). Share it manually with the project distributing this edition, or use the registry maintenance steps in [the index guide](library-index/README.md). The site stores no submissions.

## Local tools

- To try the idea, start with the [54-byte challenge](starter/README.md) and run `python3 play.py --demo` from `starter/`.
- Choose a candidate in the [library index](library-index/README.md). Run `python3 -B library-index/index.py list --technique cpu_copy` or `python3 -B library-index/index.py list --go-imports`. The first view shows Debian-based scan priority. The second sorts Go paths by known importing modules, outside that scoring model.
- To inspect a checkout, use the [source scanner](scanner/README.md). Its nine Go checks include explicit copies, bulk appends, clones and fixed-array value iteration. It cannot tell you what is hot or prove a speedup.
- To test another project, copy `starter/case.json` and write two small adapters that accept the same workloads and emit the measurement format in the [runner instructions](starter/README.md#bring-a-different-project). Keep the original benchmark in the source language if it already exists.
- For other ideas see `catalog.json` in the toolkit ZIP or `source/catalog.json` in the site source. The 41 designs each include an experiment and a counterexample. Separate GPU offloading, transfers, fused kernels and precision trade-offs. Always charge for wait time, updates and returned results.

## Before you share anything

In the site, use **Libraries → My queue** to save a shortlist, export it and restore known IDs on another machine. Restore merges with the current list and uses this edition’s metadata. Source links refer to the inspected implementation. Confirm the code in the version you intend to measure.

The site’s **Toolkit → GPU copy experiment** offers a separate Metal and Accelerate example. Its raw measurements came from a busy Mac. Use the archive’s offline check to recompute the tables without a GPU or a timing run.

Pin the code and build. Identify the behavior people rely on, where the time goes and what population the benchmark represents. Check for prior work. Write down the primary goal and at least one way the proposed improvement could fail. Test correctness, the full caller and expected failure paths. Preserve the baseline, negative controls and all measured attempts behind a claim. A fast isolated loop does not establish a faster service.

Publish only reviewed data you have permission to share. Remove sensitive inputs and local identifiers. Credit earlier reports, benchmark work, the change and independent replications separately. Explain known trade-offs. A downstream author may take an idea and write different code. Link their work when you have evidence for the connection. No upstream contact is required.

A local result is self-reported. Do not treat someone else's executable, benchmark script, manifest or analysis as trustworthy. The measurement runner is a local process launcher for code you already trust. It has no sandbox. Review source and isolate external work separately.

The original Speed Trials code and documentation use the [MIT License](LICENSE). Check [the source inventory](SOURCES.md) for third-party materials and their separate terms before redistribution.

## Make a study from two runs

From the toolkit root, run these commands on trusted local files. In the example, `play.py --demo` writes two files per seed. Select the matching exact-size examples for the draft. Use fresh output folders when repeating the walkthrough.

```sh
python3 starter/play.py --demo --seed 17305 --out first
python3 starter/play.py --demo --seed 64211 --out second
python3 prepare.py draft first/exact_*.json second/exact_*.json encoder-test \
  --root starter --include case.json driver.c codec.h baseline.c candidate.c \
  examples/exact.c examples/reserve.c play.py README.md
```

The command expects one matching file per schedule. It copies only the named materials into a new folder. Review them before including them. For another language use the same study command with the appropriate input files, exact case, source code, build instructions and corpus or generator. Use relative paths beneath your explicit `--root`. Keep the same runner version. The tool requires matching conditions, distinct compiled baseline and candidate files, different schedules, a public-safe build description and the same declared host. Passing these checks does not prove a physical machine's identity.

Edit `encoder-test/study.json` and `encoder-test/note.json`. Fill every bracketed prompt. For a local machine study use `synthetic`, `public_sample` or `test_fixture` as the dataset origin. If no profile was taken, say so in each profile field, including why it is unavailable and what inference that prevents. Include a pinned HTTPS source, a replay command for the reader and a headline with scope. Choose `Promising`, `Trade-off` or `No clear gain` as the editorial assessment. The study example in the toolkit ZIP (`study_example.json`) illustrates the metadata for this edition when using the downloaded toolkit. It has a second set of observations beyond this simple draft.

```sh
python3 prepare.py check encoder-test
```

Until you complete the context, a check failure is expected. A passing check leaves the draft private. No text, measurement or code is uploaded. For the included C challenge you can use `python3 play.py --demo` to replay both variants. In a portable replay pack, include the matching `starter/trial.py` alongside the measurement scripts. The local edition builder does this automatically when a study is selected.
