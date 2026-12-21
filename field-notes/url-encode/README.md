# Fewer allocations in Go query encoding

**Exploratory only.** Quiet conditions on the source Mac were never verified. These elapsed times cannot establish a deployment benefit. Wait for the machine to be free before collecting new performance observations. Record CPU and GPU activity, memory pressure and thermal conditions throughout, and keep interrupted runs separate.

This is a local experiment against [Go 1.27.5](https://github.com/golang/go/blob/go1.27.5/src/net/url/url.go#L1015). An overlay estimates a builder capacity while collecting keys. No source in the installed toolchain is edited. There is no upstream submission.

## Run

Use Python 3.10+ and an installed Go 1.27.5 toolchain on macOS or Linux. Select it before running. The replay disables the module proxy and requires a matching source hash. It runs the stock and candidate net/url tests, builds two executables in a temporary folder and writes new JSON files. Review the code, then run from this directory.

```sh
go version
python3 replay.py --out fresh --seed 751028
python3 replay.py --out fresh --seed 620109
```

If the system Go version differs, select the matching installation first. With automatic Go toolchain downloads available, the following optional setup asks Go for the pinned compiler. The first command can fetch it if absent. The benchmark scripts themselves turn off the module proxy.

```sh
GOTOOLCHAIN=go1.27.5 go version
export GOTOOLCHAIN=go1.27.5
```

Use another seed or output directory for later attempts. Each seed takes a few seconds after the initial compilation. The stock and candidate programs hash the full outputs of 4,101 checks and each measured input set outside the timer. A mismatch, nonzero exit, file mismatch or timeout in a timed run stops that comparison. The timed loop cycles through 64 prepared inputs. It retains the last string. Runtime allocation deltas are collected separately, using four alternating process pairs per case and seed. They measure total allocations during each window, including runtime activity.

## Limits

The timing screen compares a target and five other workloads. Each block runs the stock executable twice and a candidate once, then reverses that order on another input seed. The median over eight blocks uses the average candidate-to-stock ratio within each block. Savings are positive when faster. A/A is the median absolute paired difference between the two stock runs. The rules in `case.json` and `trial.py` make a local screening decision. They do not test statistical equivalence or represent production workloads.

The input fixtures are synthetic. Query rewriting parses a URL, changes its page, encodes it and renders the URL. Timing excludes sockets, application logic, TLS and response handling. A reservation up to 1 MiB is an experimental policy. Empty, tiny, skewed and percent-expanded inputs deserve particular scrutiny. The raw estimate can undershoot. The cap limits the first reservation only. The stock implementation handles growth after that.

The two original sets are in `results/`. Open a file named `encode_*.json` in the local results viewer. The `allocations_*.json` files contain separate memory observations. The scan also matched a code generator with an ignore build tag. Its presence illustrates why raw matches need human triage.

In a downloaded replay pack, `trial.py` is adjacent. In the source tree the script imports the common copy from `starter/`. The overlay is generated against the user's installed [Go sources](https://github.com/golang/go/blob/go1.27.5/LICENSE). The generated toolchain source and executables are omitted.
