# From a scan to a finding

The goal is to give somebody a result they can evaluate and use without asking us for help. A run can end with no publication. A negative result can be worth publishing.

[Methods](docs/index.html#methods) · [Complete example](field-notes/url-encode/study.json) · [Build and checks](README.md)

## Choose the outcome

For your own code use [My project](docs/project.html) and the [owner guide](PROJECT.md). Start at the caller and its actual constraint. A local decision, test and rollback condition can finish the work. Follow the upstream selection and contribution steps only when pursuing a change to somebody else's project.

For speed, follow the path below. For [memory footprint](docs/memory/index.html), name the boundary and the moment first. Is the constraint live payload at a peak, capacity after a burst, or the resident set of a whole process? Trace the final owner and draw the interval where old and new storage overlap. A smaller allocation count alone cannot answer those questions.

Pick a [memory brief](docs/memory/scans/index.md) or design a test in the [Memory toolkit](docs/memory/toolkit.html). Plan a case where the saving could disappear. For a copy, keep another owner of the original buffer. Record the same inputs, concurrency, allocator, warm state and release policy on both sides. Use the [memory reporting format](memory/README.md#compare-new-observations) and the [run log](docs/memory/runs.html) for observations. Keep the primary result and the competing cost in their own units. Follow the measurement policy and the review rules below for both paths.

## 1. Keep a small private list

Start with the [library index](docs/index.html#libraries). Filter by implementation language, test platform or current technique. An unrated candidate can still be valuable. Use the [scoring rules](library-index/README.md) to check why it ranks. Compare source evidence and your own traffic before selecting a target. Save interesting entries in the browser queue, then export the queue if it needs to persist. Nothing is scheduled or shared.

Choose one public repository, pin the revision and check recent issues, changes and contribution preferences. Scan a **local copy**. For example, from this folder with an installed Go toolchain run the scanner on the URL package.

```sh
go run scanner/scan.go -json "$(go env GOROOT)/src/net/url" > leads.json
```

The nine [Go checks](scanner/README.md) include four for CPU copies. The [catalog](source/catalog.json) supplies 41 experiments across algorithms, allocation, memory layout, compiler behavior, native code, synchronization, I/O, runtimes, database access, hardware and accelerators. The tool cannot establish how often code runs. In the first study we saw the candidate manually, then checked the scanner against the package. It also flagged a generator excluded from an ordinary build.

On later scans compare repository, file, function and rule against the last private list. Treat line numbers as navigation aids. Revisit a lead only when a caller, workload, source change or contrary result gives a reason. Keep false positives, duplicate leads and sensitive project details out of the feed. No raw lead is a reported performance improvement.

## 2. State a testable claim

Before trying variants, write the baseline, primary outcome, meaningful effect, comparison unit, workload, behavior contract, plausible failure, control and stopping rule. The toolkit's **Design a test** form exports both `case.json` and a human-readable plan. Record changes to the plan. Mark a finding exploratory when the winner, threshold or workload was selected after looking at results. Use fresh data or new schedules to test an idea found during exploration.

| Scope | Claim the evidence can support | Question that remains |
|---|---|---|
| Static or theoretical | The loop may repeatedly grow or copy memory. An operation count may scale quadratically under stated assumptions. | Does the caller spend material time there? |
| Function | Elapsed time per encode or reported bytes per operation on a specified input. | Does it help the caller? |
| Caller | The chosen parse, edit and encode path took less time in memory. | How much does it matter with transport and concurrency? |
| Controlled service | The specified local service changed on the tested load and topology. | Does the deployed workload have the same bottleneck? |
| Recorded workload replay | A replay of sampled inputs or arrivals behaved differently in a specified environment. | Did capture, sampling, anonymization, cache state or missing dependencies alter the result? |
| Production | A specific deployment changed over a defined window versus credible controls. | What else changed, who was affected and where does the result generalize? |

Scope, dataset origin and replication are separate dimensions. A real library may be tested on synthetic data. A public dataset may be used to construct a workload no user has ever sent. A VM can test a configuration while sharing its host's physical processor. A person rerunning our script on another machine is separate evidence from us rerunning it ourselves.

## 3. Record what went into the result

- **Inputs.** Source and version, permission, immutable file hash or generator, sampling rule, seed, count, sizes, distribution, alignment, ordering, invalid cases, empty inputs, cache reuse and exclusions. Record any split between tuning and evaluation. For sensitive data, keep it private and generate a safe substitute. Say what was lost.
- **Hardware and software.** CPU model and ISA, physical and logical cores, RAM, topology if relevant, OS, bare metal versus VM, compiler and flags, runtime, dependencies, allocator, worker count, background load, power and thermal controls. State what was uncontrolled. Keep hostnames, paths, serial numbers and identifiers out of public artifacts.
- **Measurement.** Units, exact boundary of the timer, work completed, whether warm-up, startup, connection setup, GC, queueing and verification count. Document error rate, service load pattern, concurrency, backpressure and tail measurement. A closed-loop rate can miss rising queue delays.
- **Profiling.** Capture the tool, event, sampling scope, input and overhead in a separate run. Inspect both builds and the full caller. A hot stack is evidence for investigation. A profile percentage alone cannot establish an elapsed-time saving.
- **Counterexamples.** Include a small case, a representative case, a stress case and an expected failure mode. Preserve all attempts that inform the claim. Report time, memory, CPU, throughput and tail behavior separately when relevant.

The featured study demonstrates the distinction between a microbenchmark, an in-memory caller and a loopback HTTP service. The HTTP workload used a fixed subset of the [OurAirports public dataset](https://ourairports.com/data/). Its [sampling record](field-notes/url-encode/corpus/dataset.json) permits inspection without referring to a changing download.

## 4. Check behavior and measure

**Wait for a free machine.** The current Mac timings are exploratory. Read the [host and copy accounting rules](measurement_policy.md) first. Record quiet conditions before, during and after each session. Keep interrupted work separate. Count CPU copies even when heap allocations are zero.

Start with upstream tests, an independent oracle or differential checks. Include errors and failure paths. Use race checks, sanitizers, fuzzing or compatibility tests as warranted. A benchmark digest catches some output changes. It cannot replace code review or prove behavior on all possible inputs. Never execute submissions from strangers on a trusted machine.

Use the [local runner](starter/README.md) for initial screens. It measures elapsed time and an optional reported byte budget. Reuse more suitable native tools for other metrics. The eight reversed-order blocks expose drift and preserve individual outcomes. The block is the comparison unit. Repeating one operation thousands of times does not create thousands of independent experiments. Avoid mixing inputs, compiler settings or hardware when attributing causation.

For a stronger claim, preselect the main comparison, estimate useful precision and repeat at the levels that can vary, including builds, hosts and operators. Use uncertainty estimates suited to that sampling design and account for the number of attempts. Eight blocks on one laptop are a starting point. The study reports observed ranges, paired medians, directional counts and repeated-baseline variation. It makes no claim of statistical significance or equivalence. See [Kalibera and Jones on performance effect sizes](https://arxiv.org/abs/2007.10899), [Gregg's benchmarking checklist](https://www.brendangregg.com/blog/2018-06-30/benchmarking-checklist.html) and the [Go benchstat documentation](https://pkg.go.dev/golang.org/x/perf/cmd/benchstat) for additional designs and tools.

CPU time saved can motivate an energy experiment. Measure joules per successful unit on a defined system boundary, including idle treatment and uncertainty, before making energy claims. Deployment frequency, adoption, hardware mix and avoided capacity require separate evidence. The [Software Carbon Intensity specification](https://sci.greensoftware.foundation/) describes the additional inputs to a carbon calculation.

## 5. Make a reviewed draft

Start with two separately seeded runs on the same host, workload, binary pair and comparison settings. Use the [toolkit commands](TOOLKIT.md) to make a private folder. Preserve the two original results. Fill in `study.json` and `note.json`. An uncollected profile needs an explicit explanation. Record source and command details without embedding secrets. For a study with a second workload family use the featured example as the guide and add the matching render and validation path. The general draft command handles one dataset and two schedules.

**The short human review** asks whether the headline names what was measured, whether the representative input and counterexample are both visible, whether the result exceeds observed variation, and whether a reader can reproduce or refute it. Check prior work and explain which contributions are ours. Check rights, source provenance, privacy and upstream status again. Do not publish a speculation as a saving. A brief about a hypothesized bottleneck can remain in the private queue until measured.

## 6. Make a finding reusable

Decide whether to offer a research question, a reproducer, a replayable study or a code patch. An index entry can carry a brief before any experiment. A patch requires a known source base and enough detail for a stranger to verify it. See the [contributor workflow](CONTRIBUTING.md).

When shipping a patch, store the reviewed diff, selected samples and upstream notices in `pickups/<id>/`. Use an existing `study.json` to describe scope, costs, prior work, guidance and the route to a contribution. Split any benchmark-only change from the implementation. Record the base commit and `git write-tree` after each staged step. Test against the current branch as a separate checkout. Give the recorded revision for both. Preserve the original sample design and source fingerprints. Mark the limits of what can be replayed.

List only the reviewed patch, samples, source hashes, checks, reports and upstream notices with their SHA-256 digests in [the patch selection](pickups/selection.json). The build reads metadata separately and creates the local report form, instructions, manifest and ZIP. Verify the downloaded package on a clean checkout. Recheck guidance, issue ownership and permissions before sharing. A permanent fork per investigation adds maintenance without improving reproducibility.

## 7. Build a local edition

For a full study, set `"visibility": "preview"` and add the reviewed slug to [selection.json](source/selection.json) in display order. Patch packages have their own selection above. Check the output in a **new empty directory** before any potential release. Keep this as a review step. The builder performs no deployment and requires no hosting account.

For corrections preserve prior results, identify the input or method that changed, link both records and state whether the interpretation changed. A materially different workload gets a new version. Avoid ranking across versions. If maintainers later implement a similar idea, link public evidence precisely and avoid implying they adopted our work unless they say so.

Start with occasional manual scans. Judge the effort by whether anyone can rerun or extend a study without support. Retain a reusable archive even when no further work is planned.
