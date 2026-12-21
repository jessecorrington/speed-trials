# Speed Trials

**What does a 96-byte copy protect?** In one Go loop, adding `[:]` removes the copy. A tiny counterexample shows when those three characters change the answer.

[My project](#optimize-my-own-project) · [Start with an agent](#start-with-an-agent) · [Pick up a patch](#pick-up-a-patch) · [Speed](docs/learn/index.html) · [Memory](docs/memory/index.html) · [Choose a library](library-index/README.md) · [Try the toolkit](TOOLKIT.md) · [Inspect the evidence](verification.md)

Speed Trials is a collection of small performance investigations. Each starts with a change that looks promising, describes what must stay true and tests a case where the idea could fail. You can take the code, challenge the conclusion and share what you find without sending a patch upstream.

[Watch the 64-second walkthrough](docs/walkthrough.mp4) or open [the written guide](docs/walkthrough.html) locally. Follow one hiredis patch from an agent’s first review to a local pull request draft, then start a scan on your own code.

## Optimize my own project

Open [My project](docs/project.html) from either track or give your agent [PROJECT.md](PROJECT.md). Use the existing checkout and your regular review process. You can skip the public library index, forks and patch packages. A first prompt works without a profile or a toolkit download.

> Follow step 1 in the attached PROJECT.md for my own project. Inspect the current checkout read-only. Find one user action worth investigating, tell me what evidence supports it and what would disprove the idea. Stop with a local test plan. No execution, edits or publication.

Choose **Inspect**, **Test** or **Decide** to match the help you need. The page creates a prompt and a private Markdown plan. Keep frame time or tail latency in your own harness. For time per operation it can prepare `case.json` for the [Speed runner](starter/README.md#bring-a-different-project). For a byte metric it can prepare an empty `study.json` for the [Memory run log](docs/memory/runs.html). A plan has no result until you supply evidence.

## Start with an agent

For an **existing upstream patch**, open **Patches → Copy starter prompt** on the site. When working from this checkout, you can paste this directly into a coding agent.

> Read `docs/llms.txt` and follow the hiredis brief. Explain what changed, quantify the benefit and the competing cost, and propose one test that could change the conclusion. Separate historical observations from your own checks. Use only the supplied text. Do not run code, modify files or publish anything.

The [hiredis brief](docs/patches/hiredis.md) is enough for a first review. A web reader needs access to the site or an attached copy of the brief. A coding agent with a shell can verify the ZIP and rerun local checks after reviewing the scripts. See [the agent guide](docs/llms.txt) for the other projects.

To **work on a patch**, open its page and choose **Copy contribution prompt**. Paste it into a coding agent. The hosted prompt includes the ZIP URL and SHA-256. For the offline edition, attach the corresponding ZIP. You can also point a coding agent at this checkout.

> Follow `docs/patches/hiredis-contribute.md` using `docs/downloads/pickup_hiredis.zip`. Prepare a fresh workspace against the current upstream branch. Inspect the changes and run the reviewed formatter correctness checks locally. Report the benefit, competing cost and counterexample with a draft and chart if you have the evidence. Leave the existing checkout untouched. No timing, remote fork, commit, push or submission.

For a new investigation, choose [a library](docs/scans/index.md) or supply [the general scan brief](docs/scans/own.md) with a path to your own checkout. Automatic scanning covers Go source. The other languages have guided source reviews. Give an offline agent the matching ZIP along with the brief.

## Pick up a patch

Open `docs/index.html` locally and choose **Patches**. Start with the code and evidence, or download the ZIP and give your agent the matching brief. Every package pins its base, carries the patch and upstream notices, and shows how to prepare two disposable trees. A fork is useful when you have a reviewed change you want to share.

| Investigation | What to try first |
|---|---|
| [chi](docs/downloads/pickup_chi.zip) | Inspect the one-line router diff and [the snapshot counterexample](examples/array-copy/README.md). |
| [hiredis](docs/downloads/pickup_hiredis.zip) | Compare allocator calls with compiler frame size, including commands that miss the fast path. |
| [pgx](docs/downloads/pickup_pgx.zip) | Reproduce retained heap without a database. Discuss the cleanup point. |
| [Apache Arrow Rust](docs/downloads/pickup_arrowrs.zip) | Check issue ownership. Compare short ASCII and non-ASCII columns. |
| [Protobuf Go](docs/downloads/pickup_protobufgo.zip) | Discuss slice reservation, tiny messages and the effect on a full RPC. |

For a zero-timing walkthrough, unpack the hiredis ZIP into a fresh folder and review its files. Run inside that folder with Python 3.10+.

~~~sh
python3 -B take.py verify
python3 -B take.py archive ../history
~~~

Open `../history/preview.html` for the archived chart and GitHub Markdown. Visit [the local development guide](docs/patches/hiredis-contribute.md) to prepare a baseline and trial, stage your own work and export a separate review with `take.py finish`.

Use [the contributor guide](CONTRIBUTING.md) for the path from an observation to a local draft. Agents can start with [llms.txt](docs/llms.txt) and [the directory](docs/downloads/pickups.json). The directory separates available patches from fresh scan ideas. Check [source terms](SOURCES.md) before any redistribution.

## Study memory footprint

Open [Memory](docs/memory/index.html) in a browser. Toggle the extra owner of an 8 MiB response and watch a 32-byte copy change from a saving to an extra allocation. The [memory handbook](docs/memory/learn.html) has 36 interactive lessons in nine chapters. Each links to a related speed question. The numbers in the lessons are illustrative.

The [memory studies](docs/memory/patches.html) compare retained heap with reader size in pgx, and live heap requests with a compiler-reported stack frame in hiredis. They reuse two original patch kits. Read [what each counter means](docs/memory/methods.html) before interpreting either one. For an agent, try this read-only prompt.

> Read `docs/memory/llms.txt` and `docs/memory/scans/pgx.md`. Explain the lifetime question, name the memory boundary and give me a counterexample. Compare it with `docs/memory/patches/pgx.md`. Use the supplied evidence only. No code execution, edits or publication.

Try the [clickable Go example](docs/memory/toolkit.html#scan), choose one of [58 proposals](docs/memory/scans/index.md) or [supply a different project](docs/memory/scans/own.md). The [memory toolkit](memory/README.md) includes a read-only Go scanner, a deterministic Python exercise and an offline reporter. The [private run log](docs/memory/runs.html) accepts local records and exports raw rows, Markdown and charts. The two tracks have independent progress and study formats.

Use **Libraries → Shortlist** to restore or export a private list. The same file works in **Speed → Libraries → My queue**. Each track looks up project IDs in its own index and keeps its own selection. The [Memory feed](docs/memory/feed.json) includes only the archived comparisons with their limits.

## Learn the techniques

Open `docs/learn/index.html` or **Learn** on the site. The [handbook](docs/learn/index.html) covers every catalog entry across seven chapters. No downloads or test runs are needed. Try a [GPU table upload](docs/learn/gpu_transfer.html), a [pointer chase](docs/learn/pointers.html), [temporary storage](docs/learn/allocation.html), [garbage collection](docs/learn/runtime.html) or [competing writers](docs/learn/atomics.html). Pause a trace, select **Pin for comparison**, then change one input. The two diagrams move together. Share both examples with **Link to comparison**, or try [a GPU table that changes between queries](docs/learn/gpu_transfer.html?inputs=5,8,1&step=5&compare=5,8,8). Each page links to deeper reading and a test designer. **Copy investigation prompt** carries the current model into a read-only source review.

The numbers in these diagrams are consequences of explicit assumptions. Never use them as project measurements. An exported illustration is labeled accordingly.

## Try one without a stopwatch

Open `docs/copy.html` in a browser. Predict the output before revealing the answer. The example includes compiler listings for macOS ARM64 and Linux x86-64. With a local Go toolchain you can check the behavior and run the scanner from the repository root.

~~~sh
go test -v examples/array-copy/copy.go examples/array-copy/copy_test.go
go run scanner/scan.go ./examples/array-copy
~~~

The scanner flags the array loop in `Snapshot`. Read the test that replaces the next bucket, then decide when a slice is safe. The scanner only reads target source files. It automates nine Go checks. The broader collection of 41 techniques is a guide for investigations across languages.

## Explore the collection

Open `docs/index.html` locally. The interactive edition works offline. Browser queues and guesses stay local. The application has no account service, submission backend or remote execution. External references take you to their respective sites.

- Choose among 58 open-source libraries. The [published formula](library-index/README.md) ranks 43 for investigation using Debian observations and a judgment about repeated work. Fifteen lack comparable data. Every entry has a project-specific brief for a new scan and separates source evidence from the proposed test.
- Read the [Go URL study](field-notes/url-encode/README.md), including the [HTTP test](field-notes/url-encode/corpus/README.md). Its link between fewer allocations and service time was inconclusive. Six earlier notes have selected evidence only. A [separate GPU study](field-notes/gpu-offload/README.md) explores data movement.
- Use the [scanner](scanner/README.md), try the [C exercise](starter/README.md) or design a test with the [experiment procedure](procedure.md). Review code before running it. The runner executes trusted programs on your machine.

**Timing status.** The historical Mac sessions lack verified quiet conditions. Treat all elapsed times as exploratory. The [measurement policy](measurement_policy.md) describes the checks needed before new measurements and how to record competing activity. A locally passing comparison establishes no production or energy saving.

## Rebuild and check

Reading the site requires no toolchain. For a rebuild use Python 3.10+, Node and TypeScript 5.9.3. Set `TSC` to the executable if `tsc` is outside your PATH. The TypeScript checks below use Node 24+. The scanner needs Go 1.22 or later. Replaying the separate URL study requires the pinned Go 1.27.5 toolchain.

~~~sh
python3 -B prepare.py check field-notes/url-encode
python3 -B library-index/index.py check
python3 -B field-notes/gpu-offload/replay.py --verify
python3 -B build.py
python3 -B checks/check_onboarding.py
node checks/handbook_models.ts
node checks/memory_models.ts
python3 -B -m unittest discover -s checks
go test scanner/scan.go scanner/scan_test.go
go test memory/scan.go memory/scan_test.go
go test examples/array-copy/copy.go examples/array-copy/copy_test.go
~~~

The commands check existing data and correctness. They collect no new benchmark measurements. For optional browser checks, install `playwright-core` 1.65.2 and Chrome. Set `CHROME` to the executable outside the default macOS location. Run `node checks/browser_check.ts`, `node checks/handbook_browser.ts`, `node checks/handbook_browser.ts --memory` and `node checks/handbook_browser.ts --project`. The tests use disposable offline profiles. For a compatible WebKit installation, add `--webkit` to any `handbook_browser.ts` command.

## Reuse and corrections

The [MIT License](LICENSE) covers the original Speed Trials code, documentation and artwork. Each ZIP carries the license and a [source inventory](SOURCES.md). Third-party material keeps its own terms. Patch packages include the relevant upstream licenses and notices under `upstream/`.

Read [how to report a correction](CONTRIBUTING.md). The [edition guide](edition.md) explains how to rebuild with a site address, use GitHub Pages and keep private materials out of the release.
