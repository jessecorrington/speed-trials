# Speed Trials

[**Explore Speed Trials**](https://jessecorrington.com/projects/speed-trials/) · [Try the Go puzzle](https://jessecorrington.com/projects/speed-trials/copy.html) · [Speed handbook](https://jessecorrington.com/projects/speed-trials/learn/) · [Memory handbook](https://jessecorrington.com/projects/speed-trials/memory/learn.html)

**Pick up a performance patch, verify it on current code and take it upstream.** I built Speed Trials with AI so you can start with a real change and finish with evidence another developer can reproduce.

1. **Pick a patch.** [Choose one of five candidates](#pick-up-a-patch) or [start with hiredis](https://jessecorrington.com/projects/speed-trials/patches/hiredis). Check the project’s guidance, open issues and related pull requests. Some maintainers want a discussion first.
2. **Verify it.** Each kit prepares two copies of the same upstream commit, with the patch staged in one. Check that the output matches, measure the benefit and cost, and find an input where the change stops helping. [Try the Linux example](#try-one-on-linux) without a running Redis server.
3. **Bring the evidence upstream.** Export your diff, observations, chart and draft. [Follow the contribution guide](CONTRIBUTING.md#continue-an-investigation) to open a discussion or pull request, respond to review and retest revisions. You decide what to submit. Speed Trials never posts for you.

[Watch the 64-second walkthrough](https://jessecorrington.com/projects/speed-trials/walkthrough) or [follow it in text](docs/walkthrough.html#steps).

## Two results worth checking

These exploratory measurements came from one M4 Pro. The [Linux runs](https://jessecorrington.com/projects/speed-trials/linux) are a separate comparison.

- **[Building a DNS table 19× faster](https://jessecorrington.com/projects/speed-trials/notes/zones.html)**. Adding one zone at a time copied a growing routing table. Batching updates by class cut median in-memory setup time for 4,096 zones from 82.3 ms to 4.28 ms.
- **[46.9% less client CPU per Redis SET](https://jessecorrington.com/projects/speed-trials/notes/command.html)**. A [hiredis patch](https://jessecorrington.com/projects/speed-trials/patches/hiredis.html) cut allocator calls from eleven to one for a small SET. I measured the CPU savings with 64 commands in flight against a local Redis server.

I’m sharing the whole collection, including 77 interactive lessons and research prompts for 58 libraries. It’s a finished personal project. Feel free to fork it and take it wherever you like. I don’t plan regular updates or support.

## Try one on Linux

[See the independent Linux results](https://jessecorrington.com/projects/speed-trials/linux) or [download all ten changes](https://jessecorrington.com/projects/speed-trials/downloads/ten_changes.zip). Five are the original kits, three are library experiments and two change how an application uses a library. The Linux timings and the earlier Mac observations are separate.

A small Redis SET went from 11 allocator calls to one. With eight arguments the count fell from 26 to one. Add a ninth argument and both versions made 29 calls. To check the counts yourself, extract the ZIP and read its README and `first_run.py`. On Linux with Python 3.10+, Git, a C toolchain and internet access, run the following from the extracted `ten_changes` directory. It downloads the pinned source, compiles it and runs the formatter checks in a new folder.

~~~sh
python3 -B first_run.py --kit 01-hiredis/pickup_hiredis.zip my-trial
~~~

Open `my-trial/work/review/preview.html`. Compare the eight- and nine-argument cases and check the stack cost. This first run uses a pinned revision. To propose a change, follow the [hiredis contribution steps](docs/patches/hiredis-contribute.md) on the current upstream branch and record fresh results. Use `python3 -B stage.py 1 --history old-samples` with Python 3.12+ for a first look without a network or compiler.

## Open it offline

Download or clone this repository and open `docs/index.html` in a browser. Keep the folder together. The lessons, puzzles and archived results work without a server, an account or an AI assistant. The HTML links below refer to this local edition.

You can [pick up a patch](#pick-up-a-patch) with a local kit, [scan a repository](#find-a-lead), [explore your own code](#optimize-my-own-project) or [inspect the evidence](verification.md). Historical timings are exploratory. A scanner match is a lead to investigate.

## Try one without a stopwatch

Open [the Go puzzle](docs/copy.html) in a browser. Predict the output before revealing the answer. The example includes compiler listings for macOS ARM64 and Linux x86-64. With a local Go toolchain you can check the behavior and run the scanner from the repository root.

~~~sh
go test -v examples/array-copy/copy.go examples/array-copy/copy_test.go
go run scanner/scan.go ./examples/array-copy
~~~

The scanner flags the array loop in `Snapshot`. Read the test that replaces the next bucket, then decide when a slice is safe. The scanner only reads target source files. It automates nine Go checks. The broader collection of 41 techniques is a guide for investigations across languages.

## Learn the techniques

Open `docs/learn/index.html` or **Learn** on the site. The [handbook](docs/learn/index.html) covers every catalog entry across seven chapters. No downloads or test runs are needed. Try a [GPU table upload](docs/learn/gpu_transfer.html), a [pointer chase](docs/learn/pointers.html), [temporary storage](docs/learn/allocation.html), [garbage collection](docs/learn/runtime.html) or [competing writers](docs/learn/atomics.html). Pause a trace, select **Pin for comparison**, then change one input. The two diagrams move together. Share both examples with **Link to comparison**, or try [a GPU table that changes between queries](docs/learn/gpu_transfer.html?inputs=5,8,1&step=5&compare=5,8,8). Each page links to deeper reading and a test designer. **Copy investigation prompt** carries the current model into a read-only source review.

The numbers in these diagrams are consequences of explicit assumptions. Never use them as project measurements. An exported illustration is labeled accordingly.

## Study memory footprint

Open [Memory](docs/memory/index.html) in a browser. See how a 32-byte key can keep an 8 MiB response alive. Give the response a second owner and watch the copy change from a saving to an extra allocation. The [memory handbook](docs/memory/learn.html) has 36 interactive lessons in nine chapters. Each links to a related speed question. The numbers in the lessons are illustrative.

The [memory studies](docs/memory/patches.html) compare retained heap with reader size in pgx, and live heap requests with a compiler-reported stack frame in hiredis. They reuse two original patch kits. Read [what each counter means](docs/memory/methods.html) before interpreting either one. For an agent, try this read-only prompt.

> Read `docs/memory/llms.txt` and `docs/memory/scans/pgx.md`. Explain the lifetime question, name the memory boundary and give me a counterexample. Compare it with `docs/memory/patches/pgx.md`. Use the supplied evidence only. No code execution, edits or publication.

Try the [clickable Go example](docs/memory/toolkit.html#scan), choose one of [58 proposals](docs/memory/scans/index.md) or [supply a different project](docs/memory/scans/own.md). The [memory toolkit](memory/README.md) includes a read-only Go scanner, a deterministic Python exercise and an offline reporter. The [private run log](docs/memory/runs.html) accepts local records and exports raw rows, Markdown and charts. The two tracks have independent progress and study formats.

Use **Libraries → Shortlist** to restore or export a private list. The same file works in **Speed → Libraries → My queue**. Each track looks up project IDs in its own index and keeps its own selection. The [Memory feed](docs/memory/feed.json) includes only the archived comparisons with their limits.

## Explore the collection

Open `docs/index.html` locally. The interactive edition works offline. Browser queues and guesses stay local. The application has no account service, submission backend or remote execution. External references take you to their respective sites.

- Choose among 58 open-source libraries. The [published formula](library-index/README.md) ranks 43 for investigation using Debian observations and a judgment about repeated work. Fifteen lack comparable data. Every entry has a project-specific brief for a new scan and separates source evidence from the proposed test.
- Read the [Go URL study](field-notes/url-encode/README.md), including the [HTTP test](field-notes/url-encode/corpus/README.md). Its link between fewer allocations and service time was inconclusive. Six earlier notes have selected evidence only. A [separate GPU study](field-notes/gpu-offload/README.md) explores data movement.
- Use the [scanner](scanner/README.md), try the [C exercise](starter/README.md) or design a test with the [experiment procedure](procedure.md). Review code before running it. The runner executes trusted programs on your machine.

**Timing status.** The historical Mac sessions lack verified quiet conditions. Treat all elapsed times as exploratory. The [measurement policy](measurement_policy.md) describes the checks needed before new measurements and how to record competing activity. A locally passing comparison establishes no production or energy saving.

## Find a lead

1. Open [Scan a repo](docs/scan.html). Keep **My project** for the checkout already open in your agent. For a batch, paste public GitHub links or relative folder names, or open a saved library queue. Choose **PR / diff** for a change review.
2. Choose **Copy scan prompt** and paste into Codex or Claude Code. Your agent reads the selected code and returns a report. The website never accesses your repositories. Use an approved environment for private code.
3. In [Reports](docs/scan.html#report), open `speed-trials.json` or paste the JSON. Review the gaps, pick one finding and copy a follow-up prompt. You can save, resume or compare reports. Try the [fictional example](docs/scan.html#example) without an agent.

The [scan guide](SCAN.md) covers the five sources, focus and depth, report format and [optional terminal kit](docs/downloads/scan.zip). The kit checks a report with Node 24+ or runs 21 syntax checks across local Go folders with a Go 1.22+ toolchain. The 77 handbook techniques support agent review across languages. A match alone shows no measured benefit.

## Optimize my own project

Open [My project](docs/project.html) from either track or give your agent [PROJECT.md](PROJECT.md). Use the existing checkout and your regular review process. You can skip the public library index, forks and patch packages. A first prompt works without a profile or a toolkit download.

> Follow step 1 in the attached PROJECT.md for my own project. Inspect the current checkout read-only. Find one user action worth investigating, tell me what evidence supports it and what would disprove the idea. Stop with a local test plan. No execution, edits or publication.

Choose **Inspect**, **Test** or **Decide** to match the help you need. The page creates a prompt and a private Markdown plan. Keep frame time or tail latency in your own harness. For time per operation it can prepare `case.json` for the [Speed runner](starter/README.md#bring-a-different-project). For a byte metric it can prepare an empty `study.json` for the [Memory run log](docs/memory/runs.html). A plan has no result until you supply evidence.

## Start with an agent

1. **Pick a question.** Scroll to the hiredis patch on the Speed homepage or pgx on the Memory homepage. For another example, open **Patches** and choose a project.
2. **Copy once.** Keep **Work locally** to try a contribution, choose **Maintainer** to evaluate it in your project or **Explain only** to understand the evidence in any chat. Select **Copy agent prompt**. You can read the exact text before copying. If the browser blocks clipboard access, use your usual Copy shortcut on the selected text.
3. **Paste and send.** For a contribution, open a fresh folder in Codex or Claude Code. For a maintainer review, open your own project. The hosted prompt includes the ZIP link and checksum. For this offline edition, open the Speed Trials folder so the agent can read `docs/downloads/`, or put the matching ZIP in its workspace. The agent prepares the upstream checkouts. No skill installation, fork or manual clone is required to start.

**Maintainer** starts with your checkout open. Name a local commit or use HEAD. The agent treats the checkout as read-only, identifies uncommitted edits and evaluates the proposed patch in isolated copies of that committed revision. It checks relevance, behavior, risks and maintenance cost, then recommends whether to adopt, adapt, defer or decline. A conflict or an existing fix can end the review early.

**Explain only** includes the archived evidence and asks for the mechanism, the cost and one test that could change the conclusion. It needs no network, code access or attachment. For a text-only alternative in this checkout, paste the following.

> Read `docs/patches/hiredis.md`. Explain what changed, quantify the benefit and competing cost, and propose a test that could change the conclusion. Use the supplied observations only. Do not run commands, modify files or publish anything.

**Work locally** asks for a fresh comparison, reviewed correctness checks and a private draft appropriate to the project. If it lacks tools, source or evidence, the agent should report what it could verify and return a test plan. Timing, profiling, commits and sharing require separate approval. The site only copies text. It has no connection to your agent, files or GitHub account. Here is a shorter alternative for an agent already in this repository.

> Follow `docs/patches/hiredis-contribute.md` using `docs/downloads/pickup_hiredis.zip`. Prepare a fresh workspace against the current upstream branch. Inspect the changes and run the reviewed formatter correctness checks locally. Report the benefit, competing cost and counterexample with a draft and chart if you have the evidence. Leave the existing checkout untouched. No timing, remote fork, commit, push or submission.

For a new investigation, choose [a library](docs/scans/index.md) or supply [the general scan brief](docs/scans/own.md) with your local checkout. Automatic scanning covers Go source. Other languages have guided source reviews. [The agent guide](docs/llms.txt) indexes every brief.

## Pick up a patch

Open `docs/index.html` locally and choose **Patches**. Start with the code and evidence, or download the ZIP and give your agent the matching brief. Every package pins its base, carries the patch and upstream notices, and shows how to prepare two disposable trees. A fork is useful when you have a reviewed change you want to share.

| Kit | What to verify | How to approach upstream |
|---|---|---|
| [hiredis](https://jessecorrington.com/projects/speed-trials/patches/hiredis) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_hiredis.zip) | Compare allocator calls with stack use, including the ninth argument. | Prepare a PR if the trade-off holds. |
| [chi](https://jessecorrington.com/projects/speed-trials/patches/chi) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_chi.zip) | Inspect the one-line router diff and the [snapshot counterexample](examples/array-copy/README.md). | Show how the PR preserves traversal behavior. |
| [pgx](https://jessecorrington.com/projects/speed-trials/patches/pgx) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_pgx.zip) | Reproduce retained heap without a database. | Discuss when to release the old buffers first. |
| [Apache Arrow Rust](https://jessecorrington.com/projects/speed-trials/patches/arrowrs) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_arrowrs.zip) | Compare short ASCII and non-ASCII columns. | Check who is working on the issue and coordinate. |
| [Protobuf Go](https://jessecorrington.com/projects/speed-trials/patches/protobufgo) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_protobufgo.zip) | Try tiny messages and measure a full RPC. | Discuss the slice reservation strategy first. |

For a zero-timing walkthrough, unpack the hiredis ZIP into a fresh folder and review its files. Run inside that folder with Python 3.10+.

~~~sh
python3 -B take.py verify
python3 -B take.py archive ../history
~~~

Open `../history/preview.html` for the archived chart and GitHub Markdown. Visit [the local development guide](docs/patches/hiredis-contribute.md) to prepare a baseline and trial, stage your own work and export a separate review with `take.py finish`.

Use [the contributor guide](CONTRIBUTING.md) to prepare a draft, submit it to the right project and follow up on review. Agents can start with [llms.txt](docs/llms.txt) and [the directory](docs/downloads/pickups.json). The directory separates available patches from fresh scan ideas. Check [source terms](SOURCES.md) before any redistribution.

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

The commands check existing data and correctness. They collect no new benchmark measurements. For optional browser checks, install `playwright-core` 1.65.2 and Chrome. Set `CHROME` to the executable outside the default macOS location. Run `node checks/browser_check.ts`, `node checks/handbook_browser.ts`, `node checks/handbook_browser.ts --memory`, `node checks/handbook_browser.ts --project` and `node checks/handbook_browser.ts --scan`. The tests use disposable offline profiles. For a compatible WebKit installation, add `--webkit` to any `handbook_browser.ts` command.

## Reuse and corrections

The [MIT License](LICENSE) covers the original Speed Trials code, documentation and artwork. Each ZIP carries the license and a [source inventory](SOURCES.md). Third-party material keeps its own terms. Patch packages include the relevant upstream licenses and notices under `upstream/`.

Read [how to report a correction](CONTRIBUTING.md). The [edition guide](edition.md) explains how to rebuild with a site address, use GitHub Pages and keep private materials out of the release.
