# Speed Trials · Memory

Choose an owner and a moment. Count comparable bytes at that boundary. A small view can keep a large allocation alive. Freeing it may leave resident pages unchanged. A lower idle footprint may require a higher peak. The 36 techniques in `catalog.json` are grouped by chapter. `projects.json` pairs each library ID with a proposed lesson, investigation and control. The downloadable ZIP includes `library_index.json` for language, platform, project URLs and reach inputs. The original library score concerns the speed track.

## Work on your own project

Read `PROJECT.md` at the root of either toolkit or the source tree. The site's **My project → Memory** page starts with a read-only prompt for your current project. Use a representative workload, a specific owner and an observation point. No upstream patch package is needed. For a private project, use only an approved agent and sanitized data.

The page can generate a `study.json` template for a byte metric. Choose **Run log → Open study or template** or complete it by hand. Supply both builds, the actual control outcome, workload, method, competing cost and observations before reporting. A template starts with no samples and unverified host conditions. It cannot be used as evidence.

For fresh leads across one project, a public PR or a group of repositories, use **Scan a repo** on the site and see `SCAN.md` in the toolkit, or `SCAN.md` at the source root. Open the returned `speed-trials.json` in **Reports**. Only measured studies belong in the run log.

## Try the ownership exercise

Verify the archive digest against the distribution before extracting into a fresh folder. Read the files first. The following examples run only this toolkit. Use Python 3.10+ for the exercise. It counts lengths of distinct backing objects by identity for two explicit sets of roots, tests equal bytes, and does no profiling. It excludes object headers and allocator overhead. Nothing is uploaded.

```sh
python3 -B ownership.py
python3 -B ownership.py --other-owner
python3 -B ownership.py --study > example.json
```

For the following commands, use the extracted toolkit. In the source tree, run `python3 -B build.py` from the repository root and extract `docs/downloads/memory.zip` into a new temporary directory to obtain the compiled CLI. Its full source is in `report.ts` and `cli.ts`.

```sh
node report.cjs example.json > exercise.md
node report.cjs example.json --svg > exercise.svg
node report.cjs archives/pgx.json --stats
node report.cjs archives/hiredis.json --csv
```

Node 22+ runs the bundled CLI without npm. The exercise is illustrative. The two archived records use an Apple M4 Pro with unverified load conditions. The full database harness for pgx is outside the package. For original source, controls, notices and patch checks, get the corresponding patch kit separately from the Memory section. Verify its checksum before use. Keep archived and new records apart.

## Read-only review

With local authorization, use a trusted Go 1.22+ toolchain from this directory. Never run from the target or load its modules. The commands below use POSIX shell syntax. Omit the fixture copy if you already have a source file. On other platforms create a fresh `example.go` from `demo.go.txt` and set the environment variables in your shell.

```sh
cp -n demo.go.txt example.go
GOWORK=off GOENV=off GOTOOLCHAIN=local GOPROXY=off go run scan.go -json example.go
GOWORK=off GOENV=off GOTOOLCHAIN=local GOPROXY=off go run scan.go -json /path/to/checkout > leads.json
GOWORK=off GOENV=off GOTOOLCHAIN=local GOPROXY=off go test scan.go scan_test.go
```

Add `-snapshot` to `-json` for an optional `Snapshot` field. It contains the SHA-256 of the ordered, length-prefixed relative paths and bytes read, including inputs later recognized as generated. It identifies the scanner inputs, which can differ from the committed source. It does not identify a compiled build.

The scanner parses Go source. It skips symlinks encountered during traversal, hidden files and directories, vendor, node_modules, testdata, tests and correctly marked generated files. Select a trusted path to a stationary local checkout. It considers all build variants without type checking, does no escape analysis or interprocedural reasoning, and fails on unreadable files or syntax errors. Parse large trees in sections. File names and output are untrusted. Inspect results locally. The website reads the JSON under Toolkit.

- `return-view`, `store-view` and `append-view` identify range expressions that may share storage. `reset-length` and `splice-tail` suggest checking stale slots after slicing or deleting. Compare the fixture result with `demo_scan.json`. Appending a slice as an element and appending its contents have different ownership implications.
- `slice-reserve`, `map-hint` and `channel-capacity` identify initial capacity decisions.
- `whole-input` looks for selected standard-library full reads, including import aliases. `possible-pool` and `possible-reuse` rely on method names and can match unrelated objects. `concurrent-work` asks how many goroutines can own buffers at once.

A lead indicates syntax only. For another language, use the catalog directly. Trace one real caller, record the revision and line, verify ownership, and identify a counterexample, a competing cost and a condition that would refute the idea. Stop if the contract rules it out. Do not install dependencies or execute target code during the review.

## Compare new observations

Follow `measurement_policy.md`. Wait for an authorized measurement window and document the machine, system load and instrumentation. The source Mac remains on hold. Use one study per metric, workload, host, phase and pair of builds. For a peak, state how it was captured, how often and what lives on either side of the boundary. Sampling can miss a spike. For an idle snapshot, specify the prior burst, quiescence and collection policy. Report allocator, process, device and container values separately. Never add them.

Copy `study.json` to a fresh file. Use `kind` of `local` for your own records. Enter one line for each descriptive field, with 110 characters for the title and 640 for other fields. Include any failures, unknowns and unmeasured costs. Use `load` of `unverified`, `busy`, `interrupted`, `idle observed` or `controlled load`. Record the supporting checks in `order`. These labels cannot verify a machine.

- `endpoint` uses one of `backing`, `stride`, `capacity`, `overlap`, `requested`, `volume`, `active`, `live`, `delta`, `frame`, `object`, `resident`, `rssPeak`, `pss`, `anonymous`, `group`, `groupPeak`, `device`, `devicePool` or `storage`. Units are integer bytes. Only `delta`, signed heap change relative to warm, permits negatives. Consult `report.ts` for the exact labels.
- `cost` uses another endpoint or `requests`, `faults`, `misses` in counts, or `latency` in ns/op. With no cost observation, leave `cost` and `costDesign` empty and explain why in `competing`.
- Use `design` and `costDesign` of `paired` for genuine matched trials, `separate` for two independent series of equal length, or `count` for a single observation. A paired difference is candidate minus baseline per matched row. Ranges are observed extremes. A median alone cannot establish a result.
- Supply `samples` as arrays of `[role, positive integer ID, baseline, candidate]`, or leave them empty for a separate CSV with header `role,sample,base,change`. Enter `primary` or `competing_cost` only. Use unique integer IDs per role, plain decimal values, up to 4,096 rows and 1 MiB per file. Counts and bytes are whole numbers, times have up to three decimals. Values must be within 10¹⁵.

```sh
node report.cjs mine.json samples.csv --json > complete.json
node report.cjs complete.json > review.md
node report.cjs complete.json --stats > stats.json
node report.cjs complete.json --svg > chart.svg
```

Open `complete.json` in the Memory run log for a PNG, table and a GitHub-ready Markdown preview. Review private data and attribution. CSV drops context, so keep the JSON with it. Only your independently checked fresh samples with the same design and units belong in a patch kit’s `take.py finish --samples` workflow. Fill the kit’s evidence form separately. Never submit, commit or publish automatically.
