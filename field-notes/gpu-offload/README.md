# When does a GPU pay for vector search?

**Exploratory only · machine busy.** The owner reported competing work on this Mac. Quiet conditions were never established, and the cause of the timing variation is unknown. The results below describe these runs only. They cannot substantiate a speedup or select a deployment threshold. Wait until the machine is free, document CPU and GPU activity, memory and thermal conditions throughout, then repeat the full comparison separately. The offline verification command needs no timing run.

**Local experiment · 21 December 2026 UTC · synthetic data · one Apple M4 Pro**

Of 12 workloads, **one met the numerical screen in both sessions**. It searched a reused table of 32,768 vectors with 768 components each, with 128 queries ready together. Compared with Accelerate using parallel result selection, Metal reduced elapsed time by **28.5% to 42.1%** across the four runs. A fresh copy of the 96 MiB table on every call erased the gain in every run. For one query the CPU won at both widths.

This is an example for the Speed Trials accelerator category. It compares two ways to perform a full search. It makes no claim about an improvement to an existing search library, a production service, power use or money saved.

## Observations from two sessions

Elapsed times are **milliseconds per completed batch of 128 queries** at width 768. The CPU path uses Accelerate and parallel selection. The two Metal paths reuse GPU-accessible data or first copy the full table into another shared buffer. The last two columns compare reuse with the CPU, using the paired method below.

| Session | Seed | CPU ms | Metal ms | Metal with copy ms | Time saved | Positive blocks |
|---|---:|---:|---:|---:|---:|---:|
| Initial | 819127 | 2.797 | 1.563 | 3.521 | 42.1% | 8 / 8 |
| Initial | 6493519 | 2.813 | 1.691 | 3.525 | 42.1% | 8 / 8 |
| Replay | 819127 | 2.971 | 2.454 | 3.782 | 28.5% | 7 / 8 |
| Replay | 6493519 | 3.162 | 2.003 | 4.391 | 31.2% | 7 / 8 |

The initial session suggested that 32 queries could be enough. At that size, the replay produced smaller median savings and only 6 of 8 positive blocks for each seed. The time recorded for GPU commands also changed. We did not isolate a cause. Both sessions ran minutes apart on the same machine with identical executable hashes, inputs and schedules. This tests local repeatability only.

## All tested sizes

Each column of percentages gives the paired time saved with a reused table versus parallel selection, for seeds 819127 and 6493519 in order. Negative numbers indicate a slowdown. Passing requires consistent improvement against **both** CPU versions on **both** seeds in that session. No copy-per-call case passed.

| Width | Queries | Initial savings | Replay savings | Passed in |
|---:|---:|---:|---:|---|
| 128 | 1 | −303.0% / −288.6% | −393.5% / −378.3% | Neither |
| 128 | 8 | −27.7% / −8.2% | −125.9% / −127.4% | Neither |
| 128 | 32 | −36.4% / −44.8% | −42.0% / −117.0% | Neither |
| 128 | 64 | −11.0% / −8.1% | −66.7% / −73.2% | Neither |
| 128 | 128 | +13.4% / +3.6% | −62.7% / −73.1% | Neither |
| 128 | 256 | +1.9% / +8.4% | −31.8% / −32.0% | Neither |
| 768 | 1 | −38.7% / −45.7% | −57.4% / −55.1% | Neither |
| 768 | 8 | +24.6% / +17.6% | +10.2% / −3.3% | Neither |
| 768 | 32 | +40.0% / +39.1% | +31.1% / +16.8% | Initial only |
| 768 | 64 | +44.0% / +42.6% | +21.4% / +24.1% | Initial only |
| 768 | 128 | +42.1% / +42.1% | +28.5% / +31.2% | **Both** |
| 768 | 256 | +42.1% / +38.5% | +17.4% / +13.4% | Initial only |

The 768-component case was an **exploratory follow-up** after shorter vectors proved inconclusive. It changed arithmetic volume and memory footprint together. Both widths used the same [screening procedure](plan.md). The full replay was added to check repeatability. The overlap between the two sessions is descriptive. The observations do not establish a universal batch threshold.

### Three ways to get the wrong answer

1. **Time only the GPU.** With 128 components and 32 queries, the first run recorded 129 µs of GPU time. The caller waited 330 µs. The CPU answered in 243 µs. Device timestamps alone invert the decision.
2. **Stop optimizing the CPU too early.** In the initial session with 128 components and 128 queries, Metal saved 25.7% and 27.1% against serial result selection. Parallel selection reduced the apparent gains to 13.4% and 3.6%, with just 6 and 4 positive blocks out of 8.
3. **Count the batch as free.** The successful 128-query batches saved roughly 0.5 to 1.2 ms when comparing the displayed medians. If unrelated requests arrive evenly at 10,000/s and dispatch waits for 128 with no timeout, mean formation delay alone is (128 − 1) / (2 × 10,000) seconds, or **6.35 ms**. This is an illustration, with zero prior backlog. Either backend would incur it under the same policy. A service needs its own arrival trace and an independently tuned policy for each backend.

## What ran

- **Machine.** Apple M4 Pro, 10 performance and 4 efficiency CPU cores, 20 GPU cores, 48 GiB unified memory. macOS 27.0.1 build 26A434, SDK 27.2, Apple clang 21.0.0, arm64, `-O3 -fobjc-arc`. AC power before the run. Background activity, thermal state, affinity and clocks were uncontrolled. [Host details and build fingerprints](host.json).
- **Inputs.** Two processes per width in each session, seeds 819127 and 6493519. Each generates a row-major table of 32,768 vectors and a pool of 1,024 queries. Values are integral FP32 numbers from −15 through 15, produced by xorshift32 with modulo 31. The reference table takes 16 or 96 MiB. Each call searches a contiguous slice of the query pool. Inputs repeat. There are no recorded embeddings or production traces.
- **Contract.** Score every row by inner product and return a maximum score and one maximizing row ID. Ties permit any maximizing ID. All integer partial sums fit exactly in FP32. Before timing, the program computes reference scores with batched Accelerate and checks every sixteenth query by exhaustive integer search, 64 checks per process. After every timed call it checks every score and ID, including an integer dot product at the returned row. All 64,512 timed calls across both sessions completed those checks. Arbitrary floating-point embeddings and near ties need separate validation.
- **CPU side.** Apple's [Accelerate BLAS](https://developer.apple.com/documentation/accelerate/blas) uses SGEMV for one query and SGEMM for batches. vDSP selects the maximum from each score row, either serially or in eight work items. Both use the system library's default scheduling. The two arms coincide for one query. Each runs a second time as a noise control. These are optimized library baselines with no claim of optimality or a particular hardware instruction mix.
- **Metal.** [MPSMatrixMultiplication](https://developer.apple.com/documentation/metalperformanceshaders/mpsmatrixmultiplication) and [MPSMatrixFindTopK](https://developer.apple.com/documentation/metalperformanceshaders/mpsmatrixfindtopk) run in the same command buffer. Both Metal arms copy queries into shared storage and return scores and IDs to ordinary CPU arrays. One reuses a populated shared table. The other first copies the full table into a different reusable shared buffer with `memcpy`. This extra copy is a sensitivity test on unified memory. It does not measure a discrete GPU bus or model rebuilding an index.
- **Clock.** One warm batch in flight at a time. Wall time starts before the call and includes query staging, submission, waiting and output retrieval. Device time uses the command buffer's GPU timestamps. Setup, allocation of reusable buffers, initial loading, warm-up, correctness checks and CSV logging sit outside the timer. Per-call allocations internal to the libraries remain charged. No hardware counters were collected.
- **Analysis.** Each seed has eight blocks. Batch order and arm order are shuffled, with the arms reversed in the second half. All arms use the same query offsets within a half. Repetitions per half are 32, 20, 12, 10, 6 and 4 in increasing batch order. The time columns are medians of the 16 half means. For each block compute 100 × (1 − mean of its two Metal/CPU ratios), then take the median of the eight results. This paired percentage can differ from dividing displayed time medians. Repeated calls within a block are correlated.
- **Screen.** Require at least 10% paired time saved, at least seven positive blocks out of eight, and a saving above twice the median absolute CPU repeat difference in percent. Require all three against both CPU arms for both seeds. In the initial session at 768 × 32 every block favored reuse against each CPU arm. In that session at 768 × 8 the second seed had just six positive blocks against serial selection. These are investigation thresholds. No significance, universal crossover or fleet impact is implied. The initial [128](data/comparisons.csv) and [768](wide/comparisons.csv) tables and the replay [128](replay/data/comparisons.csv) and [768](replay/wide/comparisons.csv) tables include every comparison, observed range, noise and per-arm result. [Replay host record](replay/host.json).

## Reproduce

From the extracted directory, run this offline check using Python 3.10+ with the standard library. It checks file digests, schedule, matched input offsets, clock bounds and exact regeneration of all four summaries, leaving the original measurements intact.

```sh
python3 -B replay.py --verify
```

On a Mac with unified memory, Metal Performance Shaders and Xcode command-line tools, choose new output directories. The first command tests both widths quickly. The second builds both executables and collects all four runs with device details, logs, raw timings and regenerated tables.

```sh
python3 -B replay.py --smoke ../gpu-smoke
python3 -B replay.py ../gpu-replay
```

In both the root and `replay/`, each of `data/` and `wide/` contains `first.csv` and `repeat.csv`. Each row identifies seed, block, query count, half, arm position, implementation, repetition, query offset and elapsed nanoseconds. CPU device time is zero by convention. `analyze.py` regenerates `comparisons.csv` in the specified folder. `search.m` contains the generator, checks and both execution paths.

## Where to look next

Prefer stages with independent work already available in bulk, a large input reused across calls and small outputs. Start with an existing accelerated implementation where possible. The [Faiss GPU guide](https://github.com/facebookresearch/faiss/wiki/Faiss-on-the-GPU) discusses batching and [NVIDIA's best practices](https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html) cover transfer overhead. The results above apply to the measured Metal workload.

For a deployment decision, replay actual request sizes and arrivals. Compare against the best available CPU path under the same quality requirement. Include batch timeouts, queueing, contention, updates, cold starts, host transfers, fallbacks and memory limits. Report throughput at the same tail-latency target. Measure full-machine joules and cost per successful request separately before making efficiency claims.
