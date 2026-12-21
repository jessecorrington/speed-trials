# Speed Trials

**What does a 96-byte copy protect?** In one Go loop, adding `[:]` removes the copy. A tiny counterexample shows when those three characters change the answer.

[Read the example](examples/array-copy/README.md) · [Choose a library](library-index/README.md) · [Try the toolkit](TOOLKIT.md) · [Inspect the evidence](verification.md)

Speed Trials is a collection of small performance investigations. Each starts with a change that looks promising, describes what must stay true and tests a case where the idea could fail. You can take the code, challenge the conclusion and share what you find without sending a patch upstream.

## Try one without a stopwatch

Open `docs/copy.html` in a browser. Predict the output before revealing the answer. The example includes compiler listings for macOS ARM64 and Linux x86-64. With a local Go toolchain you can check the behavior and run the scanner from the repository root.

~~~sh
go test -v examples/array-copy/copy.go examples/array-copy/copy_test.go
go run scanner/scan.go ./examples/array-copy
~~~

The scanner flags the array loop in `Snapshot`. Read the test that replaces the next bucket, then decide when a slice is safe. The scanner only reads target source files. It automates nine Go checks. The broader collection of 41 techniques is a guide for investigations across languages.

## Explore the collection

Open `docs/index.html` locally. The interactive edition works offline. Browser queues and guesses stay local. The application has no account service, submission backend or remote execution. External references take you to their respective sites.

- Choose among 58 open-source libraries. The [published formula](library-index/README.md) ranks 43 for investigation using Debian observations and a judgment about repeated work. Fifteen lack comparable data. Every entry distinguishes existing code from an untested proposal.
- Read the [Go URL study](field-notes/url-encode/README.md), including the [HTTP test](field-notes/url-encode/corpus/README.md). Its link between fewer allocations and service time was inconclusive. Six earlier notes have selected evidence only. A [separate GPU study](field-notes/gpu-offload/README.md) explores data movement.
- Use the [scanner](scanner/README.md), try the [C exercise](starter/README.md) or design a test with the [experiment procedure](procedure.md). Review code before running it. The runner executes trusted programs on your machine.

**Timing status.** The historical Mac sessions lack verified quiet conditions. Treat all elapsed times as exploratory. The [measurement policy](measurement_policy.md) describes the checks needed before new measurements and how to record competing activity. A locally passing comparison establishes no production or energy saving.

## Rebuild and check

Reading the site requires no toolchain. For a rebuild use Python 3.10+ and TypeScript 5.9.3. Set `TSC` to the executable if `tsc` is outside your PATH. The scanner needs Go 1.22 or later. Replaying the separate URL study requires the pinned Go 1.27.5 toolchain.

~~~sh
python3 -B prepare.py check field-notes/url-encode
python3 -B library-index/index.py check
python3 -B field-notes/gpu-offload/replay.py --verify
python3 -B build.py
python3 -B -m unittest discover -s checks
go test scanner/scan.go scanner/scan_test.go
go test examples/array-copy/copy.go examples/array-copy/copy_test.go
~~~

The commands check existing data and correctness. They collect no new benchmark measurements. For optional browser checks, install Node 24+, `playwright-core` 1.65.2 and Chrome. Set `CHROME` to the executable outside the default macOS location. Run `node checks/browser_check.ts`. The test uses a disposable offline browser profile.

## Reuse and corrections

Check [sources and scope](SOURCES.md) and the license in your distribution before reuse. Read [how to report a correction](CONTRIBUTING.md). The [edition guide](edition.md) explains how to rebuild with a site address, use GitHub Pages and keep private materials out of the release.
