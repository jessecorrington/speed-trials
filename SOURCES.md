# Sources, scope and corrections

The project license, when present, covers the original Speed Trials software and text. Upstream projects and their materials retain their own terms. The examples are educational. A linked project has neither endorsed a finding nor promised to adopt it. Review the code and provenance before running or reusing a study.

## What travels in the packages

- **Array copy.** An original small Go example illustrates the array in [a pinned chi router](https://github.com/go-chi/chi/blob/7a71d40988a63728d8a700c0667325ed29fd3933/tree.go#L414). The download includes our Go source, tests and excerpts of the Go 1.27.0 compiler output from that example. See [Go Critic’s earlier check](https://github.com/go-critic/go-critic/blob/master/checkers/rangeExprCopy_checker.go) for related work.
- **URL encoding.** The replay script uses a locally installed [Go 1.27.5](https://github.com/golang/go/tree/go1.27.5) toolchain under [its own license](https://github.com/golang/go/blob/go1.27.5/LICENSE). It generates a local overlay without distributing that source tree. The corpus contains fields from 1,024 records from [OurAirports](https://ourairports.com/data/), released into the public domain by the provider. The sampling procedure and fingerprints travel in `corpus/dataset.json`. The requests are synthetic.
- **GPU and C.** The Metal and Accelerate study uses generated vectors. The C exercise uses generated commands and original teaching code. Both include their own instructions. They ship no system frameworks, third-party binaries or production traces.
- **Library index.** Each record points to the upstream project and evidence for a technique. The data sources include [Debian Popularity Contest](https://popcon.debian.org/stable/), [Debian trixie package metadata](https://deb.debian.org/debian/dists/trixie/main/binary-amd64/), and [the Go package API](https://pkg.go.dev/v1/api). The toolkit includes derived counts, selected package relationships, dates and input hashes. Original upstream exports are excluded. No rights in third-party data are granted here. The formula prioritizes inspection. It cannot predict CPU consumption or energy savings.
- **Earlier notes.** The six excerpts contain selected observations and links to pinned source. Their evidence files identify the original table, selection and hash. Those files alone cannot reproduce the experiments.

The measurements come from a single Mac with unverified idle conditions. They illustrate method and limitations. Recheck any timing under controlled conditions.

For a correction, use the issue tracker of the repository distributing this edition. Identify the note, build and input, explain the disagreement and include a public reproduction if possible. Keep credentials, customer inputs, private paths and vulnerability details out of public issues. Cite earlier work. Please avoid opening upstream issues or pull requests solely on the basis of a scanner match.
