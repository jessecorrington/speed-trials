# Read-only Go scan

Run with Go 1.22+ from this directory. Only the scanner is built. The target is parsed as source.

```sh
go run scan.go "$(go env GOROOT)/src/net/url"
go run scan.go -json "$(go env GOROOT)/src/net/url" > leads.json
go test scan.go scan_test.go
```

Use a local checkout or one file as the last argument. The scanner skips symlinks, hidden subdirectories, dependency and test-data folders, test files and comments marking generated code. It reports a build constraint if present. It does not apply platform selection or execute any target code. Results list relative filenames, function names, locations, rule names and test ideas. Keep reports private until you have checked their contents.

Add `-snapshot` to `-json` for an optional `Snapshot` field. It contains the SHA-256 of the ordered, length-prefixed relative paths and bytes read, including inputs later recognized as generated. It identifies the scanner inputs, which can differ from the committed source. It does not identify a compiled build.

The nine checks cover repeated builder writes without a visible reservation, appends to initially nil slices, string concatenation, general formatting, launching goroutines in loops and four possible CPU copy patterns.

| Copy rule | What triggers it | Check before changing code |
|---|---|---|
| `copy-loop` | A built-in `copy` inside a loop | Count returned elements times their width. Test overlap and short destinations. |
| `append-bulk` | Appending an expanded slice or string inside a loop | Separate growth copies from copying a new payload. Preserve alias and lifetime behavior. |
| `clone-loop` | A call to `bytes.Clone`, `slices.Clone` or `strings.Clone` in a loop | Check who retains or mutates the data. A small owned copy may release a large source. |
| `array-range` | Value iteration over a resolved, nonempty fixed array | Inspect the optimized binary for a snapshot. A slice or pointer can expose later mutations and change results. |

In the inspected [chi loop](https://github.com/go-chi/chi/blob/7a71d40988a63728d8a700c0667325ed29fd3933/tree.go#L414), the fixed array held four slice headers. A 64-bit build copied 4 × 3 × 8 bytes on the stack. Allocations alone missed it. The scanner flagged the original loop and stopped flagging it after a slice view was substituted. This is a structural observation without a timing claim.

One location per rule per function is emitted. Nested closures are skipped. The scanner uses `go/types` for file-local information without a package importer. Unknown declarations can hide copies. Names from other files, aliases, reachability, reserved capacity and call frequency remain uncertain. A match may be harmless. Check emitted code and count logical bytes separately from allocations and hardware memory traffic. See the [measurement policy](../measurement_policy.md).

Before benchmarking, check the deployed build, representative call volume, cost in a profile, existing issues and changes, licenses and the behavior that must stay fixed. An ignored build-time generator can be interesting for compiler work and irrelevant to a server request. No scan result belongs on a public leaderboard by itself.
