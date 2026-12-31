# What the evidence supports

**20 December 2026 · one MacBook Pro, Apple M4 Pro, 10 performance and four efficiency cores, 48 GiB RAM, macOS 27.0.1 arm64.** This is a local engineering demonstration. It does not establish demand for the product, production savings, independent replication or a comparison across architectures.

## Timing status and index evidence

**21 December 2026 UTC.** Other work was running during the GPU study. Earlier Mac results lack a verified idle window. Treat every archived comparison below as exploratory. No new performance runs took place while adding the index and four CPU copy checks. Follow the [measurement policy](measurement_policy.md) before further timing.

The [index](library-index/README.md) contains 58 candidate libraries. A second parser checked the original survey and Debian metadata against all package mappings, scores and exclusions. The 31,938 qualifying external binary references reduced to 20,303 distinct consumer relationships across direct dependencies and separate build references. A second download and refresh reproduced both snapshot files. The public Go package pages and API agreed on the seven importing-module counts. These are checks of extraction and calculations, with no independent validation of representativeness.

The copy scanner found the value iteration in [chi’s router](https://github.com/go-chi/chi/blob/7a71d40988a63728d8a700c0667325ed29fd3933/tree.go#L414). Replacing just that range expression with a slice removed the warning, leaving five other leads unchanged. This scan did not run chi or measure its speed.

## Compiler example

The [array example](examples/array-copy/README.md) uses original code. A single host compiled Go 1.27.0 for darwin/arm64 and linux/amd64. The test of callback semantics ran locally on macOS. The two compiler listings show different instruction sequences copying the same 96 bytes into a stack temporary. This is a build observation. No second machine or runtime gain is implied.

## Patch packages

**31 December 2026 UTC.** All [84 patch kits](docs/patches/index.html) reproduced their pinned candidate Git trees from the recorded source. The ZIP rehearsal checked the digest, unpacked each kit separately, verified its contents and prepared both sides using local copies of the named projects. All 77 lessons have distinct lead kits. The [directory](docs/downloads/pickups.json) maps lessons to projects. A related lesson link does not count as a second patch.

For the 79 kits with a probe, the packaged checks reproduced all 437 before-and-after rows. The rehearsal also exercised rejection of incomplete evidence, local export and review verification. These are individual observations for the fixture in each package. They include work counters, storage sizes, compiler output and explicitly labeled models. When a probe emits output digests, the two builds must agree. The Mac was in ordinary development use. The exercises provide no new timing or energy measurements. The five older timing archives remain separate.

The newer cases include CPython, Go, C, C++ and JavaScript. The MLX examples used tiny local inputs on Apple silicon, with Metal for GPU cases. The PyTorch fixtures used local CPU tensors. The Go compiler examples read existing profiles from the Go source tree. None of this replaces a project's complete test suite, deployment-specific measurements or a maintainer’s judgment.

One counterexample comes from Prometheus. Resolving a label once reduced name lookups from 4,096 to one on a full vector but added a lookup on an empty one. Confirm your caller’s workload before proposing a change.

The [December 30 Linux study](docs/linux.html) covers the five original projects, an earlier DNS experiment and four other examples. Keep those results with their recorded source and workloads. In particular, the new DNS kit counts registrations for 1,024 zones, while the Linux study timed setup for 4,096.

### Original five packages

On 21 December 2026 UTC, the five packages restored their pinned source and produced the recorded Git tree after each patch. Each also applied to the upstream branch revision recorded in its manifest. Arrow and Protobuf had moved forward. The files affected by the patches were unchanged between the two tested revisions. This check concerns those specific commits. Future application and acceptance remain open.

| Case | Correctness evidence in this review | Remaining uncertainty |
|---|---|---|
| chi | Focused tree and routing tests passed on both versions. | The callback counterexample demonstrates a change of semantics in the teaching example. Check all mutation paths in the intended router build. |
| hiredis | Identical wire output on 20,018 commands. All 149 original and 74 candidate failure points passed. The nine release reports matched a fresh local build byte for byte. | The SET fixture used 11 allocator calls and then one. The compiler reported a 160-byte formatter frame and then 288 bytes. Neither count estimates latency or total stack depth. |
| pgx | A small wire test failed on the pin with an expired column retained, then passed on the patch. The focused regression test passed. | No new database experiment. A prior full run had an intermittent pool assertion on both versions. |
| Apache Arrow Rust | Rust 1.100.1, locked dependencies, macOS arm64. The recorded base and trial passed 109 and 110 `arrow-data` tests including doctests. At `84c8e82d`, both passed with 112 and 113 respectively. Both candidates passed formatting. | These are crate-level correctness checks. Review the non-ASCII case separately and run the relevant workspace CI before submitting. |
| Protobuf Go | Selected growth, reservation and malformed-input tests passed on the candidate at the pinned and newer revisions. | Regenerate and check the complete upstream suite and actual message distribution before proposing the change. |

The [agent directory](docs/downloads/pickups.json) links to per-study datasets and limitations. Counts are direct observations. Paired series use the median of within-pair differences. Separate series display separate medians. The listed ranges span the observed samples. They give no confidence level. No new timing, profiling, load testing or independent replication took place in this review.

## First-visit checks for the original five packages

The [onboarding check](checks/check_onboarding.py) starts with a homepage and uses only its exposed links. In a local Cloudflare Workers preview under `/projects/speed-trials/`, it reached the five patch packages, the general scan and all 58 library briefs. The delivered ZIPs passed their digest checks.

After review, the packaged helpers recomputed 37 series from 880 archived rows and restored the pinned baseline and trial trees for all five projects. The hiredis fixture matched the stored wire comparison, allocation counts and compiler stack reports in a fresh release build without timing. The standalone Go scanner found the fixed-array copy in the original chi router. Only that finding disappeared in the patched checkout.

In a separate read-only session, a fresh coding agent received the local homepage address and a request to review hiredis. It found the plain-text guide and brief, verified the package digest and recomputed the pairs from the CSV in memory. It identified the stack cost, the eight-word limit and the omitted live server harness. It ran no downloaded code.

The agent spotted a difference in direction between two summaries for numeric formatting. The candidate had a slightly lower standalone median. Its value was lower in only four of twelve matched pairs, with a median paired change of +15.69 CPU ns/op. Both views now share a table with paired differences and lower counts. The same check flags Arrow’s external values case. These historical timings remain exploratory.

The independent session checked first-visit comprehension. A separate local rehearsal followed the contributor path for all five ZIPs, including pinned and current revisions, staged comparisons and offline archive export. The hiredis example went through local checks, CSV input, the Markdown draft, statistics, SVG and PNG output and an applicability check of the exported patch. A synthetic Git fixture tested editing, committing and detecting stale results. No contributor account, upstream fork, push, PR creation, public access or independent performance replication was exercised. See [the release check](edition.md#check-a-first-visit).

The same agent later received the offline review bundle and a local hiredis Git repository standing in for upstream. It prepared its own checkouts, built the formatter fixture, decoded the wire records and made a new report with a chart and an edited PR draft. All nine check logs, the exported patch and the sample CSV matched the first local rehearsal byte for byte. Both runs used the same Mac and compiler. This tests the handoff and cannot establish an effect on another host. In the SET example, peak live heap bytes requested fell from 151 to 55. The frame and heap counters have different scopes and lifetimes. Subtracting them cannot establish a total memory saving.

Chrome and WebKit opened both contributor reviews and all five archived comparisons. The [offline export check](checks/review_browser.ts) verifies the copied text, the chart shown in the preview, PNG downloads, refusal of clipboard access and narrow layouts. Recreating the hiredis comparison from a separate ZIP matched the exported report. A subsequent staged edit caused the helper to reject that report as stale.

## Handbook models

Each [lesson](docs/learn/index.html) shows a deterministic illustration. Counts, byte totals, traces and hypothetical times follow from the stated workload and rules. They are separate from the study records. The [model checks](checks/handbook_models.ts) exercise worked examples, edge cases and the full range of each input independently. The [browser checks](checks/handbook_browser.ts) compare the static pages and the app, exercise controls and check diagrams, pinned comparisons, saved settings and experiment links. Chrome and WebKit each passed 185 layout checks covering the 41 lessons. Passing these checks does not establish performance on a real machine.

## Memory footprint

The [Memory handbook](docs/memory/learn.html) treats retained bytes, peak live storage, allocator requests and resident memory as separate questions. The [model checks](checks/memory_models.ts) cover 36 demonstrations, including cases where the extra copy increases live storage or where representation overhead outweighs a smaller value. The [ownership exercise](memory/ownership.py) counts distinct backing payloads under specified roots. It does not measure the allocator or the process.

The [two comparisons](docs/memory/patches.html) reanalyze existing files. For pgx, six matched trials compare signed heap changes from warm across eight connections. The reader size is a separate layout observation. The small field, narrow overwrite and full overwrite controls have distinct workloads. For hiredis, the single formatter trace tracks peak live requested bytes. Its compiler-reported frame excludes callees. The archived host load is unverified. Neither result establishes a net change in process residency.

The [toolkit checks](checks/test_memory.py) exercise a Go syntax fixture, archive identity, CSV interchange with the patch workflow and report export. The [browser rehearsal](checks/memory_browser.ts) also tests switching goals with a selected project, transferring a shortlist, following a scan into a test plan, opening a local record and exporting a chart. All 58 research briefs are proposed checks. A scanner match cannot establish how long the storage lives.

## Earlier Go observations

The featured [Go study](docs/notes/url-encode.html) uses Go 1.27.5, one runtime execution slot and two separately seeded schedules for each workload family. The experimental overlay estimates raw output lengths. Stock and candidate passed the Go net/url tests and their paired output checks. Each table entry is the median percent time saved from eight blocks, with the same variant order reversed in the other half of each block. Positive means less time.

| Workload | Schedule 1 | Schedule 2 | Replay from ZIP |
|---|---:|---:|---:|
| 12 generated ASCII keys | +14.5% | +14.7% | +14.5% |
| One short key and value | −2.6% | −2.6% | −2.5% |
| Generated URL parse, edit, encode and render | +7.9% | +8.9% | +8.0% |
| Six public airport fields in a generated query | +17.8% | +16.6% | +17.4% |
| Request URI rewrite with public values | +6.8% | +5.9% | +6.8% |
| Local HTTP/1.1 with those public values | −2.0% | +1.7% | −2.5% |

The full tables include escaped values, repeated keys, omitted entries and one airport name. The timing sets and allocation observations are in [synthetic results](field-notes/url-encode/results/) and [public-values results](field-notes/url-encode/corpus/results/). The [separate reruns from the ZIP files](checks/rehearsal/) use seed 761823 in freshly unpacked files on the same host. Compare each column separately. They were **never pooled** into a new estimate. The original two HTTP comparisons each fell below the 3% target, with more variation in the unchanged program than the measured difference. Existing evidence supports a narrow encoder result. It leaves the service question open.

The profiling runs use the same sampled airport fields with seed 719114 in separate four-second executions. The stock and variant HTTP profiles put a large share of sampled time in system calls. In the URI-only profiles much time appears under runtime event polling. Sampling and runtime effects limit attribution. No timing headline depends on interpreting those stack percentages.

## The C teaching problem

The exercise uses Apple Clang 21 with optimization enabled, generated inputs and a monotonic clock. The early large-message case reused nearly the same source address. Two full schedules showed 5.8% and 6.5% baseline variation for the exact-size variant. We preserved [those earlier runs](samples/pilot/) and changed the exercise revision. The revised guard rotates 64 distinct 64 KiB input regions and runs a longer window. The two modifications were made together. The experiment cannot tell which affected variability.

On two fresh schedules in [the revised exercise](samples/), counting decimal widths saved 91.3% and 90.7% of short-command elapsed time, with the same 54-byte result allocation. Reserving the largest possible prefix saved 46.6% and 46.3% but requested 68 bytes. The unchanged starter was inconclusive. A later fresh build on **this same machine** reached 5.3% baseline variation for the large guard and remained inconclusive under the original rule. Normal noise remains a limitation. No result measures hiredis itself.

The [first calibration](checks/calibration/) includes the original sample outputs from seed 238501 and their runner, before an optional test-credit field was added. It uses the [pilot driver and case](samples/pilot/) with the remaining starter sources. The [toolkit walkthrough](checks/tutorial/) produced two additional pairs of runs under the revised exercise, seeds 17305 and 64211. These checks of authoring and packaging are excluded from the exercise comparisons above.

## What was checked

- The selected 12 historical comparisons matched the older study CSVs. Their [evidence extract](source/evidence.json) carries selectors and file digests. The six earlier notes are explicitly marked excerpts. The original full studies remain separate.
- The Go trial used two build overlays of the same pinned change, one per benchmark family. Both used the same pinned upstream source digest. The original dataset and deterministic 1,024-row extract have independent hashes. The raw Go profiles were excluded from portable files after checking for embedded machine paths.
- The C implementation, its two examples and guards completed with AddressSanitizer and UndefinedBehaviorSanitizer. Go scanner tests, including race checks, and vet checks completed. The scanner flags source patterns only.
- Python tests check evidence, schedules, measurement rules, graph extraction, aliases, missing data, scoring, registration, draft state and portable downloads. The offline browser suite visited all 58 entries and exercised 17 views at six widths, including filters, preview downloads, queue restore, the scenario calculator, the GPU worksheet, an added guard, six puzzles, malformed files and the private run log. No page network requests were observed under the offline test.
- A separate test edition was built from an unpacked toolkit and two fresh C schedules. The builder refused a selected, unreviewed draft. After completing the test metadata in a temporary copy, the new note and its two records appeared alongside the original seven. Article links, run data and follow-up case selection were checked in Chrome. The temporary note is excluded from this edition.

## Limits of automation

A complete record can still be wrong. The local tools cannot establish ownership, interestingness, a representative workload, equivalence on all inputs, real CPU energy, truthfulness of supplied adapter measurements, or independent verification. The screen accepts one local host and one team to keep its assumptions explicit. Adding independent or production observations will require a suitable record of their provenance, scope and controls. No hosted execution or production collection is included.
