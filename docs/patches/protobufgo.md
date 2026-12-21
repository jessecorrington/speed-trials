# Local review · protocolbuffers/protobuf-go

Size packed varint slices in eight-byte groups · [Source at f523cf3c589e22c9961bcb2833871a881321d747](https://github.com/protocolbuffers/protobuf-go/tree/f523cf3c589e22c9961bcb2833871a881321d747)

Skip counting when spare capacity covers every byte. Otherwise count varint terminators in eight-byte groups and handle the tail byte by byte. Apply the same reservation logic to seven generated decoders. The per-value decoder still validates each value.

## Archived evidence

The recorded host was an Apple M4 Pro Mac. Quiet conditions were unverified. All archived timings are exploratory. These extracts cannot establish a service or energy saving. Go 1.27.0 on macOS arm64. The server and client for the unary RPC ran locally over a Unix socket.

- 2048 · reused · 3167 → 2356 ns/op (medians, 12 per side, separate)
- 4 · fresh · 48.715 → 47.665 ns/op (medians, 12 per side, separate)

Twelve samples per side with 4, 128 or 2,048 consecutive uint32 values. The RPC row is server CPU for 2,048 token IDs in one part over 12 paired trials. The token and RPC harnesses are outside this package. This change is distinct from the ARM64 assembly experiment in the notes.

## Review scope

Discuss first · Discuss the design in golang/protobuf before submitting code. Confirm the contributor agreement and read the current instructions. The code repository is protocolbuffers/protobuf-go. Keep the benchmark-only step separate.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_protobufgo.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/protocolbuffers/protobuf-go/blob/master/CONTRIBUTING.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Preserve merge behavior, overflow and truncation errors, growth on nonempty destinations, unknown fields and portability. Keep the generator and generated code consistent.
Primary test · Compare sequential packed uint32 decoding into fresh and reused slices. Check the result in the application or an RPC.
Counterexample · Check four values, nonempty destinations with limited spare capacity, mixed widths, invalid tails, fields split across segments and platforms without fast bit counting.
Trade-off · Small fresh fields have little room to improve. The reservation step adds code and maintenance cost. Allocation counts were unchanged on the archived long inputs. The RPC effect was much smaller than the isolated decoder effect.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_protobufgo.zip](../downloads/pickup_protobufgo.zip)

SHA-256 · `14e25d00d089baa9a974ac2e4879dbdb2c3581709242932fc617b0c29c8b4036`
