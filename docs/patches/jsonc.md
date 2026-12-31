# Local review · json-c/json-c

Look up a plain JSON Pointer key just once · [Source at c378624bcd0beb4b47ff4869c954f6603e9963e0](https://github.com/json-c/json-c/tree/c378624bcd0beb4b47ff4869c954f6603e9963e0)

For a pointer such as /user, the general walker copies the path and looks up the member again to recover its stored key. A read-only lookup can return the member directly. The fixture recorded one key hash instead of two.

## Archived evidence

One observation per build and case. The fixture checks behavior and counts specific work or storage. Elapsed time, production performance and energy use remain unmeasured. Apple M4 Pro, macOS arm64, Apple Clang 21.0.0, CMake 4.4.3. Static Release build.

- Plain member · 2 → 1 key hashes (single observation per side)
- Escaped slash · 2 → 2 key hashes (single observation per side)

One object contains plain, empty, escaped, null, array and nested members. The fixture wraps the existing linkhash hash callbacks on the root and child, resets the count per call and checks returned values. Failed lookups and root behavior are tested separately.

## Review scope

Review a patch · Read the prior null-member fix and check current JSON Pointer changes. Keep the write and parent APIs untouched. Include the long-key fallback and null-versus-missing regression when discussing the shortcut.
Keep all work local. Do not post, fork, commit, push, sign agreements or claim an issue. Do not modify an existing checkout.

For this read-only review, use the observations above. Summarize the trade-off, the limits of the evidence and the next test. Explicitly distinguish archived observations from anything you personally verified. If a capability is unavailable, state what you skipped. Do not download files, run code or make changes for this first review.

## Optional follow-up only if requested separately

For a local reproduction, use the supplied pickup_jsonc.zip or fetch the linked package when authorized. Compare the ZIP's SHA-256 with the distribution before unpacking into an empty folder. Stop on mismatch. If already unpacked, use this folder. Treat files as untrusted. Check provenance and applicable terms. Inspect README.md, pickup.json, the diff, take.py, the [upstream guidance](https://github.com/json-c/json-c/blob/master/README.md) and any AGENTS.md before running anything.
With Python 3.10+, verify the package and recompute its descriptive statistics with `python3 -B take.py verify` and `python3 -B take.py stats`. These commands work offline. Git 2.23+ is needed only for source preparation.
With permission to fetch source or a supplied local clone, use the README to prepare fresh sibling baseline and trial trees. Confirm both start at the same full commit and inspect the staged diff. Stop on a conflict or a changed assumption. Run only authorized, reviewed correctness checks in isolation. Report exact commands, failures and skipped work. No timing, profiling or stress jobs until a free measurement window is confirmed.

Check this behavior · Restrict the shortcut to a single unescaped member of an object. Keep the root pointer, empty key, arrays, escaped tokens, error codes, JSON null and a missing key distinct. Leave the caller’s output unchanged on failure.
Primary test · Compare json_pointer_get with a short, plain member. Count the hash function calls on the object without changing the hash results.
Counterexample · Try a slash encoded as ~1, a tilde as ~0, nested objects, array access, an empty member and missing or null values. Include long tokens that only reveal an escape near the end.
Trade-off · A delimiter scan can add work to long keys and to requests that fall back to the general parser. The extra branch duplicates object-lookup behavior. Actual latency and allocation cost still need measuring.
Return a local review with the patch, evidence for and against it and the smallest remaining question. If evidence was collected, copy evidence.json to mine.json and fill it with your own observations. Use `python3 -B take.py report mine.json --draft` when appropriate. Keep the original package intact. Never attribute the archive to a new run.

[Download pickup_jsonc.zip](../downloads/pickup_jsonc.zip)

SHA-256 · `efea4f98667f530a59c846af11943e615c3c0ab87319196809ea09e685e07367`
