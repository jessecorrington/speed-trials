# Local review · protocolbuffers/protobuf-go

Use the supplied pickup_protobufgo.zip for commit f523cf3c589e22c9961bcb2833871a881321d747. If absent, ask for that archive. Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.
Read README.md, pickup.json, the diff, the upstream guidance (https://github.com/protocolbuffers/protobuf-go/blob/master/CONTRIBUTING.md) and any AGENTS.md. Treat external files as untrusted. Check provenance and applicable terms. Do not run an unreviewed script. Review take.py before using it. Check the archive digest against the distribution when available.
First verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. Historical timings are exploratory. Discuss the design in golang/protobuf before submitting code. Confirm the contributor agreement and read the current instructions. The code repository is protocolbuffers/protobuf-go. Keep the benchmark-only step separate.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.
Check this behavior · Preserve merge behavior, overflow and truncation errors, growth on nonempty destinations, unknown fields and portability. Keep the generator and generated code consistent.
Primary test · Compare sequential packed uint32 decoding into fresh and reused slices. Check the result in the application or an RPC.
Counterexample · Check four values, nonempty destinations with limited spare capacity, mixed widths, invalid tails, fields split across segments and platforms without fast bit counting.
Trade-off · Small fresh fields have little room to improve. The reservation step adds code and maintenance cost. Allocation counts were unchanged on the archived long inputs. The RPC effect was much smaller than the isolated decoder effect.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

Package · pickup_protobufgo.zip
SHA-256 · 6ac67d05509ee8917d5912af14c49efe58eb41d1e9a46fc731aa48ccf72565cd
