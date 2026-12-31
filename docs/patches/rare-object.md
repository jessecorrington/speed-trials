# Local review · valyala/fastjson

Store object headers only for JSON objects · [Source at d652a1b1909d3520389b2c287ca3cf3aa3791451](https://github.com/valyala/fastjson/tree/d652a1b1909d3520389b2c287ca3cf3aa3791451)

Use the existing JSON type tag to identify objects. A stable side table supplies their headers in blocks of 16 instead of embedding a header in every Value.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS 27.0.1 (26A434), arm64. Go 1.27.0 with GOMAXPROCS=3.

- Object every 64 · 49,144 → 33,336 cache and header storage bytes (single observation per side)
- Object every 1 · 49,144 → 49,456 cache and header storage bytes (single observation per side)

Construct 512 entries at two object densities. Count allocated slice capacities and header sizes, repeat after a burst and exercise parser and arena mutation.

## Review scope

Check ownership · Audit shallow Value copies and existing cache work including #136. Require explicit copy and reset tests before discussing the layout.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_rare-object.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/valyala/fastjson/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Keep empty objects, nulls and missing keys distinct. Preserve live references when the directory grows and reset reused objects cleanly.
Primary test · With one object in every 64 entries, cache and header storage fell from 49,144 to 33,336 bytes. Construct 512 entries at two object densities. Count allocated slice capacities and header sizes, repeat after a burst and exercise parser and arena mutation.
Counterexample · For all objects, header storage grew to 49,456 bytes from 49,144. Reusing the cache retained its previous capacity.
Trade-off · An extra pointer changes aliasing risks for shallow copies and adds an indirection. Blocks and child buffers can remain live after a burst.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_rare-object.zip](../downloads/pickup_rare-object.zip)

SHA-256 · `ce2b3886b5853f21a10fbbcffb1eab9d970d688d68257b8fbce707a61e21a536`
