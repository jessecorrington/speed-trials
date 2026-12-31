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
| [nodejs/undici](https://github.com/nodejs/undici/tree/24e27aeef35993cb2dfd2fc4bdf76d0c732f659c) | In-place compaction and regression coverage | LICENSE |
| [miekg/dns v2](https://codeberg.org/miekg/dns/src/commit/74d65bbdc421c328c14a916cf985d16e7e05da98) | Batch publication and regression coverage | LICENSE and COPYRIGHT |
| [libevent/libevent](https://github.com/libevent/libevent/tree/d7e23b675629eab2fa8d3caa330c088209fee6f9) | Bounded search and regression coverage | LICENSE |
| [prometheus/client_golang](https://github.com/prometheus/client_golang/tree/07a649b587de471c21cbd692ed2a9164a445ff9f) | Hoisting invariant work and regression coverage | LICENSE and NOTICE |
| [json-c/json-c](https://github.com/json-c/json-c/tree/c378624bcd0beb4b47ff4869c954f6603e9963e0) | Single-key fast path and regression coverage | COPYING |
| [gabime/spdlog](https://github.com/gabime/spdlog/tree/c8143c8df9ba3c3034be0e8f7b0a48409d1914d1) | Scratch buffer reuse and regression coverage | LICENSE |
| [urllib3/urllib3](https://github.com/urllib3/urllib3/tree/7323ae37bcb51dca5d9f02d54c49e351e63bb58c) | Single-chunk reads and regression coverage | LICENSE.txt |
| [allegro/bigcache](https://github.com/allegro/bigcache/tree/25d034f110c52a44735d537dcf633b35c98a48b7) | Hot and cold fields, Bounds-check elimination, Optional metadata, Capacity after a burst, Go field layout and size classes | LICENSE |
| [axiomhq/hyperloglog](https://github.com/axiomhq/hyperloglog/tree/2543215c099aa4ece7cfee879c7c4a23ed5a9193) | Delta-coded IDs, Sparse merge | LICENSE |
| [benoitc/gunicorn](https://github.com/benoitc/gunicorn/tree/5ced50eedef45f46fa77702f6a6c5e3272bb9278) | Copy-on-write | LICENSE, NOTICE |
| [d3/d3-dsv](https://github.com/d3/d3-dsv/tree/485751b00344f95f0fd9aee75e262ee09eef7f88) | Bounded schema specialization | LICENSE |
| [DaveGamble/cJSON](https://github.com/DaveGamble/cJSON/tree/6d9f2443ab071f86e5d9b43025a40929ec41c46c) | Arm SIMD | LICENSE |
| [etcd-io/bbolt](https://github.com/etcd-io/bbolt/tree/3c1726465466b079b045ddd0c8c67629f606296b) | Page granularity, Buffered output, Bit packing, Mapping advice | LICENSE |
| [GeeeekExplorer/nano-vllm](https://github.com/GeeeekExplorer/nano-vllm/tree/bb823b3e06983d71485a8e1f23715ebd87d98ef8) | Paged attention | LICENSE |
| [golang/go](https://github.com/golang/go/tree/371ba8d4f3f1af045923d00f53984f48568b7818) | Field order, Packing and alignment, Profile-guided inlining, PGO counterexample | LICENSE |
| [karpathy/llama2.c](https://github.com/karpathy/llama2.c/tree/350e04fe35433e6d2941dce5a1f53308f87058eb) | Mapped tensor storage, Register tiling, Paged attention storage, Disjoint scratch lifetimes, Lazy weight decoding | LICENSE |
| [karpathy/minGPT](https://github.com/karpathy/minGPT/tree/37baab71b9abea1b76ab957409a1cc2fbfba8a26) | Activation checkpointing | LICENSE |
| [KimMachineGun/automemlimit](https://github.com/KimMachineGun/automemlimit/tree/6f653a60367e9d72f32b4b1201fb3d9ad866e643) | GC headroom | LICENSE |
| [leethomason/tinyxml2](https://github.com/leethomason/tinyxml2/tree/8224e427b655b83dae5e2298f1e6919523a78737) | Pointer chasing | LICENSE.txt |
| [mafintosh/csv-parser](https://github.com/mafintosh/csv-parser/tree/3629a97cc456d009686656b4df4aee860ef781fe) | CSV buffer ownership, Backpressure inside a chunk | LICENSE |
| [mapbox/geobuf](https://github.com/mapbox/geobuf/tree/30e3c72136f1785ebd2d6e88a472f7de9e15806e) | Dictionary order, Property dictionaries | LICENSE |
| [ml-explore/mlx-examples](https://github.com/ml-explore/mlx-examples/tree/796f5b53cab69a3d48a44233ce21aae889e94a08) | Bounded reads, Fused attention, GPU batching, Sparse graph convolution, Weight quantization, Device working set, Device preprocessing | LICENSE |
| [mourner/flatbush](https://github.com/mourner/flatbush/tree/6fe1b26ce0582c65947ceed2dea59dbaa92bdc25) | Bounded node offsets | LICENSE |
| [mourner/kdbush](https://github.com/mourner/kdbush/tree/a54aba994dd208665e71875e083407959c5d4617) | Structure of arrays | LICENSE |
| [msiemens/tinydb](https://github.com/msiemens/tinydb/tree/378f4af53c4f02fa70228fc21e2658fc2ec7c2db) | Query cache, Weighted LRU | LICENSE |
| [nmslib/hnswlib](https://github.com/nmslib/hnswlib/tree/b3f1fcc45747df9a89a0bc44ab07226b344aa5d5) | Prefetch, SIMD and tail dispatch, False sharing, Private accumulation, Page footprint | LICENSE |
| [parquet-go/parquet-go](https://github.com/parquet-go/parquet-go/tree/94272fb36efba59465ceea2c00b73f66288ffd9c) | Run-length encoding | LICENSE |
| [phoboslab/qoi](https://github.com/phoboslab/qoi/tree/ffb2d2cb74a1de60819b21b939f7209aa53e91c1) | Run-length decoding, Allocator size classes | LICENSE |
| [python-pillow/Pillow](https://github.com/python-pillow/Pillow/tree/348a2eef5b5d4e77770ed74f363ff81fc2ee1341) | Allocator reuse | LICENSE |
| [pytorch/examples](https://github.com/pytorch/examples/tree/acc295dc7b90714f1bf47f06004fc19a7fe235c4) | Activation checkpointing | LICENSE |
| [redis/redis-py](https://github.com/redis/redis-py/tree/c1cf11f90790154ce94d09da017d3a52b89c7615) | Gathered socket writes | LICENSE |
| [rsennrich/subword-nmt](https://github.com/rsennrich/subword-nmt/tree/92d6139d07d30e12735a0af9e7f7f925ebe62c54) | Native counting, Worker limits | LICENSE |
| [simonw/sqlite-utils](https://github.com/simonw/sqlite-utils/tree/ede1f8ff4d8b0c3de3559bebe92ee57c2d2bc564) | SQLite result limit, Cold and warm imports, SQLite schema lookup | LICENSE |
| [sindresorhus/emittery](https://github.com/sindresorhus/emittery/tree/01326449864d598fa13e94f14d106516332326cc) | Listener ownership | license |
| [spotify/annoy](https://github.com/spotify/annoy/tree/379f744667aba6b40ba3db8a07678df173a88f74) | Stack budgets, CPU worker selection | LICENSE |
| [syndtr/goleveldb](https://github.com/syndtr/goleveldb/tree/126854af5e6d8295ef8e8bee3040dd8380ae72e8) | Prefix sharing in sorted tables | LICENSE |
| [tidwall/geoindex](https://github.com/tidwall/geoindex/tree/63355af83f730166f8fd4b0d93c54067cdddf0c9) | Hot pages | LICENSE |
| [tidwall/hashmap](https://github.com/tidwall/hashmap/tree/e128c7c0599b6d15d68345d07dd373cf26c8904d) | Growth on overwrite | LICENSE |
| [tqdm/tqdm](https://github.com/tqdm/tqdm/tree/58cfdc637a73d96aa9b0869438727e6eb1e47585) | Callback lifetime | LICENCE |
| [valyala/fastjson](https://github.com/valyala/fastjson/tree/d652a1b1909d3520389b2c287ca3cf3aa3791451) | Parser return cutoff, Rare fields, Separate arena lifetimes | LICENSE |
| [VictoriaMetrics/fastcache](https://github.com/VictoriaMetrics/fastcache/tree/091c9d553e4e182cc9df7f5389df2b6365b5ed1f) | Slab fragmentation, Returning pages, Worker admission, Counter sharding | LICENSE |

The 79 kits with `probe.py` include their complete work-count fixtures and the observed rows under `release/`. Each ran on fresh source exports with identical checks on both versions. Each counter describes an operation, layout or resource in its fixture. Models and source-level counts carry their own limits. The Go compiler kits read existing profiles distributed with Go. They do not run a training workload. No elapsed time was collected for this series. The DNS v2 kit extends the earlier atomdns experiment at a different revision. Keep the December 30 Linux numbers with that separate study.

For the original five kits, the observations in `samples.csv` are selected series from prior local studies. The file retains repetitions for the listed cases. `sources.json` records the hashes of the historical inputs. Some of those original files and application harnesses are unavailable in the ZIP. The hiredis package also includes the formatter's original count and stack reports. The Arrow IPC study used [OurAirports](https://ourairports.com/data/) records. The kit omits the full dataset. The Protobuf slice reservation patch and the ARM64 decoding puzzle are separate experiments.

The measurements come from a single Mac with unverified idle conditions. They illustrate method and limitations. Recheck any timing under controlled conditions.

For a correction, use the issue tracker of the repository distributing this edition. Identify the note, build and input, explain the disagreement and include a public reproduction if possible. Keep credentials, customer inputs, private paths and vulnerability details out of public issues. Cite earlier work. Please avoid opening upstream issues or pull requests solely on the basis of a scanner match.
