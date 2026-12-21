# Sources, scope and corrections

The MIT License covers the original Speed Trials code, documentation and artwork. Each ZIP contains the full text in `LICENSE`. Upstream code, third-party data and other external materials retain their respective terms. The examples are educational. A linked project has neither endorsed a finding nor promised to adopt it. Review the code and provenance before running or reusing a study.

## What travels in the packages

- **Array copy.** An original small Go example illustrates the array in [a pinned chi router](https://github.com/go-chi/chi/blob/7a71d40988a63728d8a700c0667325ed29fd3933/tree.go#L414). The download includes our Go source, tests and excerpts of the Go 1.27.0 compiler output from that example. See [Go Critic’s earlier check](https://github.com/go-critic/go-critic/blob/master/checkers/rangeExprCopy_checker.go) for related work.
- **URL encoding.** The replay script uses a locally installed [Go 1.27.5](https://github.com/golang/go/tree/go1.27.5) toolchain under [its own license](https://github.com/golang/go/blob/go1.27.5/LICENSE). It generates a local overlay without distributing that source tree. The corpus contains fields from 1,024 records from [OurAirports](https://ourairports.com/data/), released into the public domain by the provider. The sampling procedure and fingerprints travel in `corpus/dataset.json`. The requests are synthetic.
- **GPU and C.** The Metal and Accelerate study uses generated vectors. The C exercise uses generated commands and original teaching code. Both include their own instructions. They ship no system frameworks, third-party binaries or production traces.
- **Library index.** Each record points to the upstream project and evidence for a technique. The data sources include [Debian Popularity Contest](https://popcon.debian.org/stable/), [Debian trixie package metadata](https://deb.debian.org/debian/dists/trixie/main/binary-amd64/), and [the Go package API](https://pkg.go.dev/v1/api). The toolkit includes derived counts, selected package relationships, dates and input hashes. Original upstream exports are excluded. No rights in third-party data are granted here. The formula prioritizes inspection. It cannot predict CPU consumption or energy savings.
- **Earlier notes.** The six excerpts contain selected observations and links to pinned source. Their evidence files identify the original table, selection and hash. Those files alone cannot reproduce the experiments.

## Patch provenance

The patch packages contain proposed changes and lines of upstream context. They omit full upstream checkouts. Each ZIP carries the relevant pinned terms and notices under `upstream/`. Its `pickup.json` identifies the original commit, resulting Git trees, files changed and package hashes. The patches mark the modifications. Keep the upstream notices and review the applicable terms before redistribution.

| Project and base | Modified areas | Included upstream files |
|---|---|---|
| [chi](https://github.com/go-chi/chi/tree/7a71d40988a63728d8a700c0667325ed29fd3933) | Router traversal, with separate compiler excerpts | LICENSE |
| [hiredis](https://github.com/redis/hiredis/tree/19a4db2a35f566e1d3f515b11d031020e090bd2f) | Command formatter and tests | COPYING |
| [pgx](https://github.com/jackc/pgx/tree/e2af963a22aee973e9c4c407c2037c0fb78b65b3) | Protocol reader, frontend and tests | LICENSE |
| [Apache Arrow Rust](https://github.com/apache/arrow-rs/tree/45163a5a177c2bda191b10d8876abdd4628d0e87) | Inline byte-view validation, unit tests and benchmark | LICENSE.txt and NOTICE.txt |
| [Protobuf Go](https://github.com/protocolbuffers/protobuf-go/tree/f523cf3c589e22c9961bcb2833871a881321d747) | Generator, decoder, generated source, tests and benchmark | LICENSE and PATENTS |

The observations in `samples.csv` are selected series from prior local studies. The file retains repetitions for the listed cases. `sources.json` records the hashes of the historical inputs. Some of those original files and application harnesses are unavailable in the ZIP. The hiredis package also includes the formatter's original count and stack reports. The Arrow IPC study used [OurAirports](https://ourairports.com/data/) records. The kit omits the full dataset. The Protobuf slice reservation patch and the ARM64 decoding puzzle are separate experiments.

The measurements come from a single Mac with unverified idle conditions. They illustrate method and limitations. Recheck any timing under controlled conditions.

For a correction, use the issue tracker of the repository distributing this edition. Identify the note, build and input, explain the disagreement and include a public reproduction if possible. Keep credentials, customer inputs, private paths and vulnerability details out of public issues. Cite earlier work. Please avoid opening upstream issues or pull requests solely on the basis of a scanner match.
