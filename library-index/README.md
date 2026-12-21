# How the library index works

The index helps choose **where to inspect code next**. It contains an observation about each implementation with a source link, a proposed experiment, a primary workload, a counterexample, and a contract to preserve. Platforms are proposed test environments. Languages identify the implementation or interface under study. Neither list promises exhaustive platform support. A technique link establishes an example at the linked revision or documentation. Confirm the precise build and enabled options before testing.

## What the score means

The ID of this model is `debian-trixie-v1`. It estimates how widely a change might matter *if* it applies to the proposed path and succeeds. It is a screening preference on a 0–100 scale. It cannot predict how many people run the code, how much CPU it uses, whether any opportunity is left or how likely a fix is to ship. A score of 100 does not mean a 100% saving. Small point differences are weak evidence. The weights and thresholds are editorial choices, without a fitted model or a statistical error bound.

| Component | Points | Reason |
|---|---:|---|
| Installation reports | `50 × I / N` | Give half the weight to observed package presence in a single population. Popular base packages can be installed but idle. |
| Direct dependents | `30 × min(1, ln(1+D) / ln(10001))` | Count distinct downstream source packages. Log scaling gives diminishing weight to each additional relationship and caps the contribution at 10,000. These records partly overlap with installation reach. |
| Repeated work | `5 × T` | A human assigns the unit of repetition **if the proposed path runs**. This is a hypothesis about the work, without invocation counts or profiles. |

Add the unrounded terms and round to the nearest integer, with halves rounded up. Ties sort alphabetically. The data-only sort uses the first two terms, out of 80. It removes the manual repetition tier. The choice of population and weighting still affects that order. The sample uses no stars, raw downloads, AI-estimated installs, speed test results or past submissions.

T is 0 for startup or setup, 1 per job or connection, 2 per request or operation, 3 per field, row or block, and 4 per byte, pixel or scalar element. For example, a per-byte transform on a tiny string may cost less than a single database query. Use profiles and actual distributions whenever available. Changing the hypothesis can change its tier even when a library stays the same.

**Worked example from 19 December 2026.** zlib had 173,085 reports out of 173,101 and 1,414 distinct dependent sources. A proposed test concerned extra copies of input bytes, giving tier 4. The three contributions were 49.9954, 23.6304 and 20, for 94 points. Only the first two came from external observations. Recalculate after an update.

## Where the numbers come from

- **I and N** come from [Debian Popularity Contest stable reports](https://popcon.debian.org/stable/index.html), the [installation column](https://popcon.debian.org/stable/by_inst.gz) and the total submissions shown on that page. The stable group is identified by the survey client version, 1.78 for this snapshot. It spans architectures. A respondent with that version is not guaranteed to run a particular release. The [survey FAQ](https://popcon.debian.org/FAQ) covers participation and access-time limitations. We never use file access times to infer call counts.
- **D** uses [Debian trixie main on amd64](https://deb.debian.org/debian/dists/trixie/main/binary-amd64/) and the [Release manifest](https://deb.debian.org/debian/dists/trixie/Release). This graph covers one binary architecture plus architecture-independent records in its index. A consumer counts once per distinct external Debian source package, using the binary name when the Source field is absent. A source building several binaries counts once. Omit self-dependencies.
- A direct edge is a [Depends or Pre-Depends](https://www.debian.org/doc/debian-policy/ch-relationships.html) field naming the target or a virtual name it alone provides in this graph. Omit whole groups with a `|` alternative, recommendations, suggestions and transitive edges. Strip architecture qualifiers and version constraints. This counts declared names without solving installability or determining runtime behavior. A package can have zero qualifying edges and many users elsewhere.
- A **build reference** uses [Built-Using or Static-Built-Using](https://manpages.debian.org/trixie/dpkg-dev/deb-control.5.en.html), deduplicated by consumer source. These fields have limited coverage. Static libraries may ship inside applications. Such entries are shown separately, with no installation score. Entries without a reliable mapping or missing observations are also unrated. Unknown never becomes zero.
- Each rated library has a single explicit package mapping for one release. Debian overrepresents system libraries and misses many private services, custom builds, registries, containers, language distributions and hardware deployments. Neither report counts nor dependency counts are a census of servers. Do not sum reach across libraries or multiply it by a measured percentage.

The [registry](registry.json) contains the selected hypotheses and source links. [Observations](snapshot/observations.json) records source dates, cohort, denominator, package names, aliases, versions, counts and SHA-256 fingerprints. [Dependency evidence](snapshot/dependencies.csv.gz) gives one example binary, field and reference per counted consumer source. The live data changes. The stored extracts support recomputing all scores offline. Reproducing extraction from scratch needs the input files matching the recorded hashes. Hashes detect changes, but cannot authenticate an upstream data source.

## A separate signal for Go

[Go package importer counts](go_counts.json) come from the [pkg.go.dev package API](https://pkg.go.dev/v1/api) with the `imported-by-counts` option enabled. Each record identifies one import path and the number of known importing **modules** at retrieval. The Go sort compares these raw module counts. A library can have multiple paths. A module can import packages it rarely executes. Private code is missing. The numbers cannot be combined with survey presence or converted to installations. They have no effect on the Debian formula.

To inspect the available Go candidates use `python3 -B index.py list --go-imports`. For a separate manual network refresh, run `python3 -B go_imports.py ../go_candidate.json`. Verify the seven public paths, check differences, then replace `go_counts.json` after review. To change the list, update `PACKAGES` in `go_imports.py` as well as the registry and regenerate the counts.

## Estimate CPU time for your workload

Use observed eligible calls per second across your service, CPU microseconds spent in the path per call, estimated fraction of that time removed, and fraction of eligible calls receiving the change. Multiplying these four inputs by 24 and dividing by 1,000,000 gives hypothetical core-hours saved per day. For example, 20,000 calls/s × 50 µs × 10% × 50% × 24 / 1,000,000 gives 1.2 core-hours/day. Use fractions for percentages in the equation. This assumes steady volume. Net out overhead, include regressions, avoid double-counting nested paths, and vary assumptions. Waiting time is not CPU time. Energy, money and GPU costs need additional measurements.

## Maintain the index

Use Python 3.10+ with the standard library from this folder. The bundled version runs without network access.

```sh
python3 -B index.py check
python3 -B index.py list --language Go
python3 -B index.py list --technique cpu_copy
python3 -B index.py list --platform CUDA
python3 -B index.py export ../libraries_local.json
```

To add a candidate, copy a record in `registry.json`. Use a stable unique lowercase ID, upstream URL, review date, a link demonstrating the technique, a concrete caller and a workload that could reverse the result. Use catalog IDs for the two technique fields. Keep the hypothesis distinct from evidence. Map one runtime binary, a build source, or choose `unmapped` with a null name and a reason. Do not count a convenient developer package as deployment. A change in mapping requires a new snapshot. An unmapped addition needs no download.

For a **manual refresh**, choose fresh paths. Only `fetch` uses the network. It downloads public aggregate data and no target source code. Replace the example date with the actual UTC retrieval date.

```sh
python3 -B index.py fetch ../debian_inputs
python3 -B index.py snapshot ../debian_inputs ../review_snapshot --retrieved 2026-12-21
python3 -B index.py check --snapshot ../review_snapshot
python3 -B index.py compare ../review_snapshot
```

Check dates, unusual count changes, missing packages, alias changes and evidence links. Inspect each mapping change separately. The compare command assumes the same mapped IDs. If mappings change, retain the old registry with its old snapshot and compare exports from each version. Keep a previous copy. Replace the two snapshot files together only after review, then rebuild the static edition. Check for changes to Debian’s stable release before refreshing. A new cohort, weight or definition merits a new model ID. No job is installed or scheduled. The scan queue is local browser state. In My queue, export a JSON copy to carry it between editions. Restore adds known IDs from the file, with names, URLs and experiments taken from the current registry. Duplicates and retired IDs are skipped. Queue contents never enter the shared dataset.
