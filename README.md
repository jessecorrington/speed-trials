# Speed Trials

**84 candidate patches across 46 open-source projects in six languages.** Pick one, test it against current code and take the evidence upstream.

[**Explore Speed Trials**](https://jessecorrington.com/projects/speed-trials/) · [Try the Go puzzle](https://jessecorrington.com/projects/speed-trials/copy.html) · [Speed handbook](https://jessecorrington.com/projects/speed-trials/learn/) · [Memory handbook](https://jessecorrington.com/projects/speed-trials/memory/learn.html)

I built Speed Trials with AI so you can go from a performance question to a contribution someone else can reproduce. [Browse the 84 patch kits](https://jessecorrington.com/projects/speed-trials/patches/) or [choose a technique](https://jessecorrington.com/projects/speed-trials/patches/techniques.html). Each of the 41 speed lessons and 36 memory lessons has its own patch. Seven more kits explore alternatives and counterexamples.

1. **Pick a patch.** [Try the one-character parquet-go change](https://jessecorrington.com/projects/speed-trials/patches/boolean-runs) (**519 → 9 encoded bytes**) or [start with hiredis](https://jessecorrington.com/projects/speed-trials/patches/hiredis) (**11 → 1 allocator calls**). Check the project’s guidance, open issues and related pull requests. Some maintainers want a discussion first.
2. **Verify it.** Each kit prepares two copies of the same upstream commit, with the patch staged in one. Check that the output matches, measure the benefit and cost, and find an input where the change stops helping. [Try the Linux example](#try-one-on-linux) without a running Redis server.
3. **Bring the evidence upstream.** Export your diff, observations, chart and draft. [Follow the contribution guide](CONTRIBUTING.md#continue-an-investigation) to open a discussion or pull request, respond to review and retest revisions. You decide what to submit. Speed Trials never posts for you.

[Watch the 64-second walkthrough](https://jessecorrington.com/projects/speed-trials/walkthrough) or [follow it in text](https://jessecorrington.com/projects/speed-trials/walkthrough.html#steps).

## Two results worth checking

These exploratory measurements came from one M4 Pro. The [Linux runs](https://jessecorrington.com/projects/speed-trials/linux) are a separate comparison.

- **[Building a DNS table 19× faster](https://jessecorrington.com/projects/speed-trials/notes/zones.html)**. Adding one zone at a time copied a growing routing table. Batching updates by class cut median in-memory setup time for 4,096 zones from 82.3 ms to 4.28 ms.
- **[46.9% less client CPU per Redis SET](https://jessecorrington.com/projects/speed-trials/notes/command.html)**. A [hiredis patch](https://jessecorrington.com/projects/speed-trials/patches/hiredis.html) cut allocator calls from eleven to one for a small SET. I measured the CPU savings with 64 commands in flight against a local Redis server.

I’ve also included research prompts for 58 libraries. This is a finished personal project. Feel free to fork it and take it wherever you like. I don’t plan regular updates or support.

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

Open [the Go puzzle](https://jessecorrington.com/projects/speed-trials/copy.html) in a browser. Predict the output before revealing the answer. The example includes compiler listings for macOS ARM64 and Linux x86-64. With a local Go toolchain you can check the behavior and run the scanner from the repository root.

~~~sh
go test -v examples/array-copy/copy.go examples/array-copy/copy_test.go
go run scanner/scan.go ./examples/array-copy
~~~

The scanner flags the array loop in `Snapshot`. Read the test that replaces the next bucket, then decide when a slice is safe. The scanner only reads target source files. It automates nine Go checks. The broader collection of 41 techniques is a guide for investigations across languages.

## Learn the techniques

Open `docs/learn/index.html` or **Learn** on the site. The [handbook](https://jessecorrington.com/projects/speed-trials/learn/) covers every catalog entry across seven chapters. No downloads or test runs are needed. Try a [GPU table upload](https://jessecorrington.com/projects/speed-trials/learn/gpu_transfer.html), a [pointer chase](https://jessecorrington.com/projects/speed-trials/learn/pointers.html), [temporary storage](https://jessecorrington.com/projects/speed-trials/learn/allocation.html), [garbage collection](https://jessecorrington.com/projects/speed-trials/learn/runtime.html) or [competing writers](https://jessecorrington.com/projects/speed-trials/learn/atomics.html). Pause a trace, select **Pin for comparison**, then change one input. The two diagrams move together. Share both examples with **Link to comparison**, or try [a GPU table that changes between queries](https://jessecorrington.com/projects/speed-trials/learn/gpu_transfer.html?inputs=5,8,1&step=5&compare=5,8,8). Each page links to deeper reading and a test designer. **Copy investigation prompt** carries the current model into a read-only source review.

The numbers in these diagrams are consequences of explicit assumptions. Never use them as project measurements. An exported illustration is labeled accordingly.

## Study memory footprint

Open [Memory](https://jessecorrington.com/projects/speed-trials/memory/) in a browser. See how a 32-byte key can keep an 8 MiB response alive. Give the response a second owner and watch the copy change from a saving to an extra allocation. The [memory handbook](https://jessecorrington.com/projects/speed-trials/memory/learn.html) has 36 interactive lessons in nine chapters. Each links to a related speed question. The numbers in the lessons are illustrative.

The [memory patch directory](https://jessecorrington.com/projects/speed-trials/patches/#track=memory) covers all 36 lessons. The [two earlier memory studies](https://jessecorrington.com/projects/speed-trials/memory/patches.html) compare retained heap with reader size in pgx, and live heap requests with a compiler-reported stack frame in hiredis. They reuse two original patch kits. Read [what each counter means](https://jessecorrington.com/projects/speed-trials/memory/methods.html) before interpreting either one. For an agent, try this read-only prompt.

> Read `docs/memory/llms.txt` and `docs/memory/scans/pgx.md`. Explain the lifetime question, name the memory boundary and give me a counterexample. Compare it with `docs/memory/patches/pgx.md`. Use the supplied evidence only. No code execution, edits or publication.

Try the [clickable Go example](https://jessecorrington.com/projects/speed-trials/memory/toolkit.html#scan), choose one of [58 proposals](docs/memory/scans/index.md) or [supply a different project](docs/memory/scans/own.md). The [memory toolkit](memory/README.md) includes a read-only Go scanner, a deterministic Python exercise and an offline reporter. The [private run log](https://jessecorrington.com/projects/speed-trials/memory/runs.html) accepts local records and exports raw rows, Markdown and charts. The two tracks have independent progress and study formats.

Use **Libraries → Shortlist** to restore or export a private list. The same file works in **Speed → Libraries → My queue**. Each track looks up project IDs in its own index and keeps its own selection. The [Memory feed](docs/memory/feed.json) includes only the archived comparisons with their limits.

## Explore the collection

Open `docs/index.html` locally. The interactive edition works offline. Browser queues and guesses stay local. The application has no account service, submission backend or remote execution. External references take you to their respective sites.

- Choose among 58 open-source libraries. The [published formula](library-index/README.md) ranks 43 for investigation using Debian observations and a judgment about repeated work. Fifteen lack comparable data. Every entry has a project-specific brief for a new scan and separates source evidence from the proposed test.
- Read the [Go URL study](field-notes/url-encode/README.md), including the [HTTP test](field-notes/url-encode/corpus/README.md). Its link between fewer allocations and service time was inconclusive. Six earlier notes have selected evidence only. A [separate GPU study](field-notes/gpu-offload/README.md) explores data movement.
- Use the [scanner](scanner/README.md), try the [C exercise](starter/README.md) or design a test with the [experiment procedure](procedure.md). Review code before running it. The runner executes trusted programs on your machine.

**Timing status.** The historical Mac sessions lack verified quiet conditions. Treat all elapsed times as exploratory. The [measurement policy](measurement_policy.md) describes the checks needed before new measurements and how to record competing activity. A locally passing comparison establishes no production or energy saving.

## Find a lead

1. Open [Scan a repo](https://jessecorrington.com/projects/speed-trials/scan.html). Keep **My project** for the checkout already open in your agent. For a batch, paste public GitHub links or relative folder names, or open a saved library queue. Choose **PR / diff** for a change review.
2. Choose **Copy scan prompt** and paste into Codex or Claude Code. Your agent reads the selected code and returns a report. The website never accesses your repositories. Use an approved environment for private code.
3. In [Reports](https://jessecorrington.com/projects/speed-trials/scan.html#report), open `speed-trials.json` or paste the JSON. Review the gaps, pick one finding and copy a follow-up prompt. You can save, resume or compare reports. Try the [fictional example](https://jessecorrington.com/projects/speed-trials/scan.html#example) without an agent.

The [scan guide](SCAN.md) covers the five sources, focus and depth, report format and [optional terminal kit](https://jessecorrington.com/projects/speed-trials/downloads/scan.zip). The kit checks a report with Node 24+ or runs 21 syntax checks across local Go folders with a Go 1.22+ toolchain. The 77 handbook techniques support agent review across languages. A match alone shows no measured benefit.

### Scan across projects

To [try the approach behind this collection](https://jessecorrington.com/projects/speed-trials/scan.html#strategy), start with **GitHub**, **Folders** or **Queue**, choose both tracks and **Deep**, and leave the techniques open for the first pass. Import the report and open **Plan the next pass**. Pick an unexamined technique, find a project with the right workload and run a narrower review. A checked path with no useful change is worth recording, too.

The [follow-up strategy and example prompt](SCAN.md#plan-the-next-pass) explain how to track gaps, add projects and turn one promising lead into a testable patch. [Try the example report](https://jessecorrington.com/projects/speed-trials/scan.html#example) without giving an agent access to your code.

## Optimize my own project

Open [My project](https://jessecorrington.com/projects/speed-trials/project.html) from either track or give your agent [PROJECT.md](PROJECT.md). Use the existing checkout and your regular review process. You can skip the public library index, forks and patch packages. A first prompt works without a profile or a toolkit download.

> Follow step 1 in the attached PROJECT.md for my own project. Inspect the current checkout read-only. Find one user action worth investigating, tell me what evidence supports it and what would disprove the idea. Stop with a local test plan. No execution, edits or publication.

Choose **Inspect**, **Test** or **Decide** to match the help you need. The page creates a prompt and a private Markdown plan. Keep frame time or tail latency in your own harness. For time per operation it can prepare `case.json` for the [Speed runner](starter/README.md#bring-a-different-project). For a byte metric it can prepare an empty `study.json` for the [Memory run log](https://jessecorrington.com/projects/speed-trials/memory/runs.html). A plan has no result until you supply evidence.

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

[Browse 84 kits across six languages](https://jessecorrington.com/projects/speed-trials/patches/) or [download the complete collection](https://jessecorrington.com/projects/speed-trials/downloads/patch_kits.zip). Open `docs/index.html` locally and choose **Patches**. Start with the code and evidence, or download the ZIP and give your agent the matching brief. Every package pins its base, carries the patch and upstream notices, and shows how to prepare two disposable trees. A fork is useful when you have a reviewed change you want to share.

### Find work that fits

[See one patch for every technique](https://jessecorrington.com/projects/speed-trials/patches/techniques.html), including the case that can make it lose. Filter by language, handbook, project name or next step. Start with [patches to review](https://jessecorrington.com/projects/speed-trials/patches/#route=patch) if you want a concrete upstream candidate. You can also [look for existing work to help with](https://jessecorrington.com/projects/speed-trials/patches/#route=coordinate), [explore a design question](https://jessecorrington.com/projects/speed-trials/patches/#route=discuss) or [keep an experiment local](https://jessecorrington.com/projects/speed-trials/patches/#route=local).

The routes reflect an initial source and issue review. The 33 patches marked **Review a patch** still need a human review, project tests and a useful workload. For 18 kits, check who is already working on the problem. For 28, discuss the design first. The remaining five are local examples, including an inlining experiment that made every profile edge hot.

| Try a technique | What changed in the fixture | What could reverse it |
|---|---|---|
| [parquet-go · recognize Boolean runs](https://jessecorrington.com/projects/speed-trials/patches/boolean-runs.html) | **519 → 9 encoded bytes** after a one-character change. One mixed byte preceded 4,096 ones. | A four-byte input grew by one encoded byte. |
| [Pillow · reuse image blocks](https://jessecorrington.com/projects/speed-trials/patches/arena-fit.html) | **16 → 0 resize calls** across eight image allocations with a short final block. | The optional cache must be enabled. Check mixed image sizes. |
| [csv-parser · release the input buffer](https://jessecorrington.com/projects/speed-trials/patches/csv-tail.html) | **65,536 → 8 bytes retained** for an eight-byte tail. | Copying a large tail can waste work. |
| [bbolt · buffer a page dump](https://jessecorrington.com/projects/speed-trials/patches/dump-writes.html) | **257 → 4 write calls** for a 4 KiB page with identical output. | Check an already buffered writer and failures at flush. |
| [Emittery · release callbacks](https://jessecorrington.com/projects/speed-trials/patches/abort-cleanup.html) | **8 → 0 listeners left** on a live signal after removing eight subscriptions. | Check cancellation, repeated removal and a second signal. |
| [Flatbush · narrow the IDs](https://jessecorrington.com/projects/speed-trials/patches/small-heap.html) | **65,536 → 32,768 ID bytes** in a 16,383-point index. | Add one point and check the width boundary. |
| [MLX · quantize CLIP weights](https://jessecorrington.com/projects/speed-trials/patches/quant-scales.html) | **346,628 → 104,708 parameter bytes** for the tiny model, including conversion metadata. | Measure accuracy, peak memory during conversion and the cost to decode. |

These are observations for the cases shown. A count of writer calls, for example, cannot tell you how many system calls reached a disk.

### Other starting points

The timings below are exploratory medians on one Mac. Each comparison describes the stated workload.

| Kit | Result and what to verify | How to approach upstream |
|---|---|---|
| [hiredis](https://jessecorrington.com/projects/speed-trials/patches/hiredis) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_hiredis.zip) | **11 → 1 allocator calls** for a small SET. Check the 128 B of extra stack and the ninth argument. | Prepare a PR if the trade-off holds. |
| [Libevent](https://jessecorrington.com/projects/speed-trials/patches/libevent) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_libevent.zip) | **65,536 → 62 bytes passed to memchr** for a 64-byte window. Try a chain of buffers. | Compare early hits before proposing a PR. |
| [Undici](https://jessecorrington.com/projects/speed-trials/patches/undici) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_undici.zip) | **1,791 → 0 temporary array slots** for a 1,024-entry form. Check duplicate names and a live iterator. | Retest against the browser compatibility suite. |
| [miekg/dns v2](https://jessecorrington.com/projects/speed-trials/patches/dns) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_dns.zip) | **1,024 → 1 table updates** during startup. Exercise a reload. | Discuss the API on Codeberg issue #1256. |
| [spdlog](https://jessecorrington.com/projects/speed-trials/patches/spdlog) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_spdlog.zip) | **64 → 1 calls that grew the buffer** over 64 long lines. Check capacity after one large line. | Include both fmt and std::format results. |
| [Prometheus Go client](https://jessecorrington.com/projects/speed-trials/patches/prometheus) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_prometheus.zip) | **4,096 → 1 label lookups** across 4,096 metrics. Include the empty-vector cost. | Coordinate on scope and the experimental package. |
| [urllib3](https://jessecorrington.com/projects/speed-trials/patches/urllib3) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_urllib3.zip) | **64 → 0 temporary BytesIO objects** on a single 64 KiB chunk. Check fragmented data. | Check for overlapping work before opening a PR. |
| [json-c](https://jessecorrington.com/projects/speed-trials/patches/jsonc) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_jsonc.zip) | **2 → 1 key hashes** for a plain JSON Pointer key. Check null and escaped keys. | Bring the null-versus-missing regression. |
| [chi](https://jessecorrington.com/projects/speed-trials/patches/chi) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_chi.zip) | **55.305 → 51.565 ns per traversal** on one Mac. Check the [snapshot counterexample](examples/array-copy/README.md) and different route sets. | Show how the PR preserves traversal behavior. |
| [pgx](https://jessecorrington.com/projects/speed-trials/patches/pgx) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_pgx.zip) | **8 → 0 large objects after idle** across eight connections. Check the larger reader size. | Discuss when to release the old buffers first. |
| [Apache Arrow Rust](https://jessecorrington.com/projects/speed-trials/patches/arrowrs) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_arrowrs.zip) | **75.166 → 15.752 µs per batch** for fixed-length ASCII views. Repeated non-ASCII strings took longer. | Check who is working on the issue and coordinate. |
| [Protobuf Go](https://jessecorrington.com/projects/speed-trials/patches/protobufgo) · [ZIP](https://jessecorrington.com/projects/speed-trials/downloads/pickup_protobufgo.zip) | **3.167 → 2.356 µs per decode** for 2,048 values with slice reuse. Try tiny messages and a full RPC. | Discuss the slice reservation strategy first. |

### Reproduce a work count

79 kits include `probe.py`. Each checks behavior and compares work or storage on two source exports. Check the kit’s setup section before choosing one. Some cases require Arm instructions, an Apple GPU, a matching Go toolchain or optional Python packages. A lower count alone cannot establish a speedup. The [dated Linux study](https://jessecorrington.com/projects/speed-trials/linux.html) has its own ten examples and different revisions. Its elapsed times belong to that study.

For a first run, open `undici/kit` from the combined download. Use Python 3.10+, Git 2.23+ and a recent Node.js with a global File API. Node 26 was checked. Read the README, patch, scripts and project rules first.

~~~sh
python3 -B take.py verify
python3 -B take.py start ../work --current
git -C ../work/trial diff --cached
~~~

Inspect `../work/CHECKS.md` and both source trees. Omit `--current` for the recorded commit. When ready to run the reviewed code in isolation, use `python3 -B probe.py ../work ../counts`. It checks both builds, writes the full observation set, and starts a review form tied to this exact revision and candidate tree. For the Undici case, verify the duplicate layout and the absent-key control. Add your own checks, machine, limitations and credit to `../counts/measured.json` before exporting.

~~~sh
python3 -B take.py finish ../work --evidence ../counts/measured.json
python3 -B take.py check ../work --review ../work/review
~~~

Read `../work/review/preview.html` and `next.md`. A useful outcome can be a counterexample, an issue or a patch. No command sends anything upstream.

### Read the archive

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
