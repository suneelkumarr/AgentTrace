# AgentTrace Benchmarks

AgentTrace publishes benchmark results only with the workload, environment, commit, and working-tree state needed to reproduce them. Synthetic single-machine results describe AgentTrace under that workload; they do not prove superiority over another product.

## Existing 10,000-event benchmarks

- [`ingestion/run_benchmark.sh`](ingestion/run_benchmark.sh) — parse, validate, redact, and persist 10,000 canonical JSONL events through the CLI.
- [`parsing/run_parse_bench.sh`](parsing/run_parse_bench.sh) — parse and validate 10,000 events with `--dry-run`.
- [`memory/run_memory_bench.sh`](memory/run_memory_bench.sh) — peak RSS for a 10,000-event CLI import.

## Scale benchmark: 100,000 and 1,000,000 events

Run the scale benchmark in WSL2/Linux from the repository root:

```bash
python3 benchmarks/scale/run_scale_bench.py \
  --sizes 100000 1000000 \
  --http-events 100000 \
  --query-repeats 20 \
  --output /tmp/agenttrace-scale-results.json
```

The script builds the release binary (including `blood pkg fetch` for fresh checkouts), then measures:

- CLI import time, throughput, and peak RSS for each size
- SQLite database size after import and after queries
- verified overview counts
- server cold-start time to `/v1/health`
- median and p95 latency for overview, project/session/trace search and lists, error traces, trace detail, and session intelligence
- dashboard-style sequential API load (overview + projects + sessions + traces)
- HTTP JSONL ingestion throughput against a fresh database

### Workload shape

The synthetic workload is deterministic:

- 100 events per session/trace
- 10 projects
- 10 span IDs reused within each trace
- mixed session, LLM, tool, file, command, and occasional failure events
- model, token, duration, file-path, and command attributes
- a fake command-line token every 1,000 events so redaction is exercised

### Ingestion limits reflected in the methodology

- CLI import accepts at most **100,000 lines per file**, so the 1,000,000-event run imports ten sequential 100,000-event chunks into one database.
- HTTP JSONL/provider ingestion accepts at most **10,000 lines per request** and also enforces a request body-size limit, so HTTP ingestion uses sequential batches of up to 1,000 synthetic events (about 0.5 MB per batch).
- Generation time is reported separately and is not included in import time.
- Query timings include two warm-up calls before the measured repeats.

### Recorded clean-clone results (2026-12-28)

Measured at **06:48 UTC** from a clean clone of commit `8967fe0` on WSL2 `Linux 6.18.58.1-microsoft-standard-WSL2 x86_64`, Intel Core i7-13700HX, 24 vCPUs, approximately 15.5 GiB RAM, and `blood 0.0.25 --release`. The benchmark reported `working_tree=clean`. Each query result is the median/p95 of 20 repeats after two warm-up calls.

| Events | CLI import | Peak import RSS | SQLite DB | Cold start | Overview median/p95 | Trace detail median/p95 | Dashboard API median/p95 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100,000 | **11.445 s** (**8,737 events/sec**) | **318.5 MiB** | **69.8 MB** | **75.8 ms** | **10.901/11.681 ms** | **0.560/0.665 ms** | **13.001/13.550 ms** |
| 1,000,000 | **130.470 s** (**7,665 events/sec**) | **337.3 MiB** | **716.6 MB** | **675.8 ms** | **118.198/140.785 ms** | **0.568/0.660 ms** | **111.685/115.588 ms** |

HTTP JSONL ingestion of 100,000 events took **24.116 s** (**4,147 events/sec**) using 100 sequential batches of 1,000 events. The HTTP server peak RSS was **29.5 MiB**, and its database was **68.4 MB**.

Detailed query latency (median/p95):

| Query | 100,000 events | 1,000,000 events |
|---|---:|---:|
| Projects search | 0.289/0.456 ms | 0.328/0.431 ms |
| Sessions list | 0.521/0.658 ms | 2.750/3.400 ms |
| Sessions search | 0.634/0.730 ms | 3.387/3.801 ms |
| Traces list | 0.510/0.596 ms | 2.628/3.003 ms |
| Error traces | 0.710/0.806 ms | 4.649/5.005 ms |
| Traces search | 0.584/0.657 ms | 3.595/4.015 ms |
| Trace detail | 0.560/0.665 ms | 0.568/0.660 ms |
| Session intelligence | 0.550/0.641 ms | 0.569/0.712 ms |

Findings from this run:

- CLI throughput fell by about **12%** from 100,000 to 1,000,000 events.
- Peak import RSS rose only about **6%** because the 1,000,000-event import was processed as ten 100,000-event chunks, but the absolute peak of roughly **318–337 MiB** shows that a 100,000-event chunk is held substantially in memory.
- Indexed trace-detail and session-intelligence queries remained below **1 ms median** at both sizes.
- Overview latency grew from **10.901 ms** to **118.198 ms median** and dominates the dashboard-style API load at 1,000,000 events.
- Sequential HTTP ingestion, at **4,147 events/sec**, was less than half the 100,000-event CLI import rate.
- The synthetic failure cadence made every generated trace an error trace, so error-trace latency does not represent a database with sparse errors.

### Interpretation limits

- This is one synthetic workload on one machine, not a competitor comparison.
- Dashboard API load measures the sequential HTTP API calls, not browser rendering.
- Cold start measures process launch to the first successful health response; it does not include dashboard startup.
- A fair competitor benchmark must use equivalent event shapes, equivalent persistence/redaction behavior, the same hardware, the same dataset sizes, and documented warm-up, concurrency, durability, and run counts.
