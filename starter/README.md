# The 54-byte challenge

Before running a timed attempt, confirm that the machine is free and record CPU and GPU activity, memory pressure, power and thermal conditions before, during and after the run. Set aside interrupted or unverified runs as exploratory. A local verdict alone does not establish a speedup.

Encode a small binary command at least 10% faster. Spend no extra result bytes on any input. Keep the other two workloads within a 5% time budget. This is an original, simplified exercise inspired by a hiredis allocation study. Its numbers describe this program only.

Use Python 3.10+, a C11 compiler named `cc` and a monotonic clock on macOS or Linux. No external dependencies. Inspect the local code and run the following commands in the extracted folder.

```sh
python3 play.py --demo
python3 play.py
```

The first command runs two examples. The second builds `candidate.c`, which initially delegates to the baseline. Replace it with your own implementation, then rerun. Compiler metadata and measurements go into fresh JSON files under `results/`. Open a result in the Speed Trials viewer or inspect the JSON. The viewer recalculates the local verdict from all raw measurements.

```sh
python3 play.py --label 'Inline lengths' --author 'optional handle' --note 'What changed, including any AI assistance'
```

## What a valid attempt does

The packet starts with `*<number of fields>\r\n`. Each field is `$<decimal byte count>\r\n<raw bytes>\r\n`. Decimal numbers have no leading zero unless zero. Use one exact heap allocation per output, no terminator or hidden storage. Return a zeroed packet if allocation fails. Preserve input, tolerate a null pointer for zero-length fields, and handle all lengths from 0 through 65,536 for 0 through 64 arguments. See `codec.h`. Treat 54 bytes as a single fixture, never as a universal size.

The reference examples demonstrate reserving a loose upper bound and emitting decimal widths directly. The first is byte-correct but exceeds the allocation budget. The guard workloads use nine fields with empty and binary data, then 64 separate rotating 64 KiB payloads. Payloads and argument descriptions are prepared before timing. The timed loop encodes, samples a byte, accumulates length and capacity and frees each packet.

The driver compares 1,026 fixtures plus every distinct timed fixture before entering the timed loop. It also checks counts and a lightweight output token across programs. The byte count is the implementation's reported result capacity. It cannot detect unreported allocations, hidden work, cheating or all memory errors. Inspect the code and run sanitizers before drawing conclusions. Use trusted local implementations only.

## Bring a different project

Use `trial.py` with two executables you built and trust. The case file contains data. Executable paths come exclusively from the command line. For example, to reproduce the exact-size example independently from this directory use the following commands with fresh output paths.

```sh
cc -std=c11 -O3 -I. driver.c baseline.c -o stock
cc -std=c11 -O3 -I. -DENTRY=candidate driver.c baseline.c examples/exact.c -o changed
python3 trial.py case.json ./stock ./changed --out result.json --label 'Count digits'
```

The executables may be in any language. They receive two arguments, a workload ID and a positive integer seed. Each must exit successfully in 30 seconds and print one small JSON object to standard output. `verify SEED` runs correctness checks, for example `{"check":"matched-4096"}`. Return a deterministic digest or token of the actual outputs, and exit nonzero on a mismatch. Each workload invocation prints elapsed monotonic nanoseconds, completed operations, output token and, when `limit_bytes` is true, total requested result bytes. For example `{"ns":27000000,"ops":100000,"check":"same-work-917","bytes":5400000}`. Omit `bytes` when the condition is off. Use whole numbers within the safe integer range. Keep setup outside timing, compare the same work and include baseline controls. Use a window long enough that all variants exceed 1 ms. A command-line program's startup is excluded unless measured inside the adapter.

The JSON case needs one target followed by 1–7 guards. IDs match `[a-z][a-z0-9_-]{0,31}` and reserve `verify`. Change project, revision, goal, contract, credit, prior work, topics and thresholds in `case.json` or export a case from the toolkit. `--seed` lets you replay an order. `--note` and `--environment` record what changed and the build. Omit usernames, paths and private input. Binary hashes and timestamp identify a record, with no claim of authenticated origin.

## Local decision rule

Each of eight blocks randomizes stock, stock again, and candidate, then reverses this order on a second seed. A block's saving is 100 times one minus the mean candidate/stock time ratio. The summary is the median of those eight values. A/A variation uses the median absolute value of the corresponding paired stock/stock differences. Individual cost medians may give a different ratio.

1. Extra reported bytes on any checked workload or median guard slowdown beyond the budget gives **Over budget**.
2. Any window under 1 ms, over 5% A/A variation on any workload, fewer than seven target wins, or a saving at most twice target A/A variation gives **Inconclusive**.
3. A smaller saving than requested gives **Below target**. Otherwise the run **Meets brief**.

The primary saving and guard budgets are configurable. The noise and consistency rules are fixed for this format. There is no statistical certification, independent verification, energy measurement or cross-machine ranking. CPU time, tails, fairness and resident memory need their own experiments. A candidate can pass this screen and still be a poor choice. Keep every attempt you use to support a public claim, including null results.
