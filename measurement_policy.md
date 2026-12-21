# When a timing is usable

**Wait for a confirmed free window before collecting performance numbers.** The source Mac was busy during the December GPU investigation. The timing hold remains in place until a free window is documented. Its two sessions and the older Mac results without a recorded idle check are exploratory. Keep the raw observations, including reversals, for inspection. They cannot establish a credible speedup, rank an implementation, or support energy or deployment claims. We do not know the cause of the variation.

Until the machine is available, work on source review, correctness checks, test design and offline reanalysis. Do not run timing loops, profiles or stress jobs in the background. Do not stop someone else's processes to create a quiet window.

## Before a measurement session

1. Confirm other work has finished. Check both CPU and GPU activity, memory pressure, paging, thermal conditions and power mode. A quiet CPU alone says little about the GPU. Look for sustained idle behavior over a recorded interval. A single low load average is insufficient.
2. Record the start and end time in UTC, instrument and observation interval, host class, core counts, OS, runtime, power source, cooling, clock controls, other activity and what could not be observed. Use aggregate observations with no personal process names, paths or host IDs.
3. Pin the builds, input distribution, workload, concurrency, warm-up, stopping rule and metrics. Measure stock against stock. If baseline variation obscures the effect of interest, change the design before making a claim. A quiet machine is necessary for a controlled local timing and insufficient by itself.
4. Recheck the host during the session and at the end. If other work resumes, mark the whole affected comparison as interrupted. Retain it separately and repeat the complete schedule later. Never select the fastest blocks, silently discard contrary outcomes or pool busy and quiet runs.
5. Treat a deliberately loaded service as a separate experiment on a controlled host. Record the competing workload and arrival process. Label real deployments, controlled load, idle tests and unverified observations separately.

For reports, record one of **unverified**, **busy**, **interrupted**, **idle observed** or **controlled load** with the supporting observations. Unknown conditions stay exploratory. A passed timing rule alone never changes this status.

## Count movement independently of allocation

For each call, draw the input, scratch space, queue and destination. Account separately for heap allocations, bytes reserved, **logical bytes copied**, initialization, retained memory and hardware traffic. A reused buffer can carry the same payload repeatedly without a single new allocation.

- On the CPU, check explicit bulk copies, clones, conversions, growing buffers, temporary formatting and implicit value copies of structs or fixed arrays. Record copy count and source length in a separate instrumented pass. For Go’s built-in copy use the returned element count times element width. For strings count bytes. Verify compiler elimination and inlining in the optimized binary. Avoid treating source estimates as measured DRAM bandwidth.
- For a GPU, record query staging, index refresh, host-to-device and device-to-host movement, synchronization, queueing, fallback and result consumption. Unified memory can avoid explicit transfers while retaining copies or synchronization. Replacing a shared-buffer copy on a Mac cannot predict PCIe behavior.
- Verify ownership, aliasing, overlap, object lifetime, mutation during iteration, cancellation, partial writes and error paths. Compare short, reused and streaming inputs. Count any increase in memory held alive by a view. Time the full caller separately from counters and tracing.
