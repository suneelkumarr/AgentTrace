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

### Interpretation limits

- This is one synthetic workload on one machine, not a competitor comparison.
- Dashboard API load measures the sequential HTTP API calls, not browser rendering.
- Cold start measures process launch to the first successful health response; it does not include dashboard startup.
- A fair competitor benchmark must use equivalent event shapes, equivalent persistence/redaction behavior, the same hardware, the same dataset sizes, and documented warm-up, concurrency, durability, and run counts.
