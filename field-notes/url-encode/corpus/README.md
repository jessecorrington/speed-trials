# A second question, tested with public field values

Does the estimate that helps a synthetic encoder affect actual local HTTP requests? Our minimum of interest was 3% less elapsed time per successful request in **both** schedules. The result was inconclusive. The first schedule had a 2.0% estimated slowdown. The second had a 1.7% estimated saving. Stock-to-stock median absolute variation was 8.1% and 4.7% respectively. This comparison cannot establish that the variants are equivalent.

## Reproduce

Use the same requirements as the [parent experiment](../README.md). The executable starts a local HTTP server on a temporary port bound only to 127.0.0.1. It uses an explicit HTTP transport without a proxy. In this directory run the following command.

```sh
python3 repeat.py --out fresh --profiles
```

Omit `--profiles` for timings only. Use a new output directory on repetition. Inspect the four diagnostic reports and use `go tool pprof -top fresh/stock_http.pb.gz` on regenerated profiles. No network input, environment proxy, TLS or remote server is needed. The timing test needs permission to bind a loopback TCP port. Its output is local.

## Corpus

The [OurAirports download page](https://ourairports.com/data/) describes its CSV as public domain. The 12,790,372-byte source is the archived snapshot used in our earlier Arrow study. Its file hash, selection algorithm and output hash are in [dataset.json](dataset.json). Downloading today's CSV may yield different data. We include exactly the 1,024 selected rows and six fields per row as [airports.json](airports.json). There are no real search records or traffic weights. Derive the sample from the original snapshot if available with `python3 derive.py /path/to/airports.csv checked`. No external file is necessary to replay the measurements.

Name-only encoding uses one parameter. Six-field encoding uses name, municipality, country, region, type and airport ID. The URI rewrite parses a preconstructed request URI, replaces or adds a page parameter, re-encodes and renders it. The HTTP test sends GET requests to that same handler shape over HTTP/1.1 with one client, one service in the same process, one reusable connection and a single Go execution slot. Request parsing inside net/http differs from calling ParseRequestURI directly. Each response is read fully and checked. The loop includes client work, server work, TCP loopback and body comparisons. It excludes TLS and all external networks.

Every process checks a complete pass of 1,024 fixtures before the timed loop and hashes their length-framed outputs for cross-build comparison. The HTTP loop runs 2,048 requests, the URI loop 16,384 rewrites, the six-key test 32,768 encodes and the one-key test 65,536. A warm-up pass and explicit GC precede the clock. Clock time is divided by completed operations. The profile commands run separately with a fixed duration, so they perform different operation counts. Read the CPU profile tables as diagnostics only. Profile metadata identifies binary and raw-profile hashes. The binary profiles are locally reproducible, with environment-dependent contents and sample counts. They are excluded from the portable pack because their embedded paths can disclose machine details.
