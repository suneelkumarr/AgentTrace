#!/usr/bin/env python3
"""Reproducible AgentTrace scale benchmark.

Measures, for each requested event count:
  * chunked CLI import time/throughput and peak RSS (CLI limit: 100k/file)
  * SQLite database size and verified overview counts
  * server cold-start time (process launch to /v1/health)
  * HTTP query latency (median/p95) for overview, search/list, trace detail,
    session intelligence, and a dashboard-style sequential API load

Separately measures HTTP JSONL ingestion throughput in 1,000-event batches
(within both the 10,000-line HTTP limit and the server body-size limit) against a fresh database.

This is a synthetic, single-machine benchmark. It does not compare AgentTrace
with any competitor; see benchmarks/README.md for methodology and caveats.
"""

import argparse
import json
import math
import os
import platform
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE_DIR = ROOT / "crates" / "agenttrace-core"
EVENTS_PER_SESSION = 100
BASE_TIME = datetime(2026, 12, 28, tzinfo=timezone.utc)
EVENT_TYPES = [
    "llm.response",
    "tool.completed",
    "file.modified",
    "command.executed",
    "tool.completed",
    "command.executed",
]


def run(cmd, cwd=None, check=True):
    proc = subprocess.run(cmd, cwd=cwd, text=True, capture_output=True)
    if check and proc.returncode != 0:
        raise RuntimeError(
            f"command failed ({proc.returncode}): {' '.join(map(str, cmd))}\n"
            f"stdout:\n{proc.stdout}\nstderr:\n{proc.stderr}"
        )
    return proc


def environment_metadata():
    cpu_model = "unknown"
    mem_total_kb = None
    try:
        for line in Path("/proc/cpuinfo").read_text().splitlines():
            if line.startswith("model name"):
                cpu_model = line.split(":", 1)[1].strip()
                break
    except OSError:
        pass
    try:
        for line in Path("/proc/meminfo").read_text().splitlines():
            if line.startswith("MemTotal:"):
                mem_total_kb = int(line.split()[1])
                break
    except (OSError, ValueError, IndexError):
        pass
    git_commit = run(["git", "-C", str(ROOT), "rev-parse", "--short", "HEAD"], check=False).stdout.strip() or "unknown"
    git_dirty = bool(run(["git", "-C", str(ROOT), "status", "--porcelain"], check=False).stdout.strip())
    blood = run(["blood", "--version"], check=False).stdout.strip() or "unknown"
    return {
        "date_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "platform": platform.platform(),
        "uname": " ".join(platform.uname()),
        "cpu_model": cpu_model,
        "cpu_count": os.cpu_count(),
        "mem_total_kb": mem_total_kb,
        "blood_version": blood,
        "git_commit": git_commit,
        "working_tree": "dirty" if git_dirty else "clean",
        "python_version": platform.python_version(),
    }


def event_line(i, prefix):
    session_idx = i // EVENTS_PER_SESSION
    within = i % EVENTS_PER_SESSION
    if within == 0:
        event_type = "session.started"
    elif within == EVENTS_PER_SESSION - 1:
        event_type = "session.completed"
    elif i % 97 == 0:
        event_type = "tool.failed"
    else:
        event_type = EVENT_TYPES[i % len(EVENT_TYPES)]
    root_span = f"{prefix}:trace_{session_idx}:span_0"
    span_id = f"{prefix}:trace_{session_idx}:span_{within % 10}"
    timestamp = (BASE_TIME + timedelta(seconds=i // 10)).strftime("%Y-%m-%dT%H:%M:%SZ")
    command = "deploy --token SCALE_BENCH_FAKE_SECRET" if i % 1000 == 500 else "npm test -- scale"
    event = {
        "schema_version": "1.0",
        "event_id": f"{prefix}:evt_{i}",
        "project_id": f"scale-project-{session_idx % 10}",
        "session_id": f"{prefix}:session_{session_idx}",
        "trace_id": f"{prefix}:trace_{session_idx}",
        "span_id": span_id,
        "parent_span_id": None if span_id == root_span else root_span,
        "event_type": event_type,
        "timestamp": timestamp,
        "attributes": {
            "source": "scale-benchmark",
            "model": "demo-model",
            "tool_name": "Bash",
            "command": command,
            "file_path": f"src/module_{session_idx % 50}.ts",
            "duration_ms": str(100 + (i % 900)),
            "input_tokens": str(500 + (i % 2000)),
            "output_tokens": str(100 + (i % 500)),
        },
    }
    return json.dumps(event, separators=(",", ":"))


def write_chunks(directory, size, prefix, chunk_size):
    paths = []
    total_bytes = 0
    start = time.perf_counter()
    for chunk_start in range(0, size, chunk_size):
        chunk_end = min(size, chunk_start + chunk_size)
        path = directory / f"{prefix}-{chunk_start}-{chunk_end}.jsonl"
        with path.open("w", encoding="utf-8", newline="\n") as fh:
            for i in range(chunk_start, chunk_end):
                fh.write(event_line(i, prefix))
                fh.write("\n")
        total_bytes += path.stat().st_size
        paths.append(path)
    return paths, time.perf_counter() - start, total_bytes


def import_chunks(binary, chunks, db_path):
    imported = 0
    peak_rss_kb = None
    gnu_time = shutil.which("time") if Path("/usr/bin/time").exists() else None
    start = time.perf_counter()
    for chunk in chunks:
        cmd = [str(binary), "import", str(chunk), "--format", "canonical", "--db", str(db_path)]
        if gnu_time:
            cmd = ["/usr/bin/time", "-v"] + cmd
        proc = run(cmd)
        match = re.search(r"imported=(\d+)", proc.stdout)
        if not match:
            raise RuntimeError(f"could not parse import output: {proc.stdout!r} {proc.stderr!r}")
        imported += int(match.group(1))
        rss_match = re.search(r"Maximum resident set size \(kbytes\):\s*(\d+)", proc.stderr)
        if rss_match:
            rss = int(rss_match.group(1))
            peak_rss_kb = rss if peak_rss_kb is None else max(peak_rss_kb, rss)
    elapsed = time.perf_counter() - start
    return imported, elapsed, peak_rss_kb


def db_size_bytes(db_path):
    total = 0
    for suffix in ("", "-wal", "-shm"):
        path = Path(str(db_path) + suffix)
        if path.exists():
            total += path.stat().st_size
    return total


def overview_cli(binary, db_path):
    proc = run([str(binary), "overview", "--db", str(db_path)])
    return json.loads(proc.stdout.strip().splitlines()[-1])


def http_request(url, data=None, method=None):
    headers = {"Content-Type": "text/plain"} if data is not None else {}
    request = urllib.request.Request(url, data=data, headers=headers, method=method)
    start = time.perf_counter()
    with urllib.request.urlopen(request, timeout=60) as response:
        body = response.read()
        status = response.status
    elapsed_ms = (time.perf_counter() - start) * 1000
    return elapsed_ms, status, body


def start_server(binary, db_path, port, log_path):
    log = log_path.open("wb")
    start = time.perf_counter()
    proc = subprocess.Popen(
        [str(binary), "serve", "--db", str(db_path), "--host", "127.0.0.1", "--port", str(port)],
        stdout=log,
        stderr=subprocess.STDOUT,
    )
    deadline = start + 60
    while time.perf_counter() < deadline:
        if proc.poll() is not None:
            log.close()
            raise RuntimeError(f"server exited early ({proc.returncode}); log: {log_path.read_text(errors='replace')}")
        try:
            _, status, _ = http_request(f"http://127.0.0.1:{port}/v1/health")
            if status == 200:
                return proc, log, (time.perf_counter() - start) * 1000
        except (urllib.error.URLError, ConnectionError, TimeoutError):
            time.sleep(0.02)
    proc.terminate()
    log.close()
    raise RuntimeError(f"server did not become healthy on port {port}")


def stop_server(proc, log):
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait(timeout=10)
    log.close()


def process_peak_rss_kb(pid):
    try:
        for line in Path(f"/proc/{pid}/status").read_text().splitlines():
            if line.startswith("VmHWM:"):
                return int(line.split()[1])
    except (OSError, ValueError, IndexError):
        pass
    return None


def percentile(values, pct):
    ordered = sorted(values)
    index = max(0, min(len(ordered) - 1, math.ceil(pct / 100 * len(ordered)) - 1))
    return ordered[index]


def summarize(samples_ms, response_bytes):
    return {
        "repeats": len(samples_ms),
        "median_ms": round(statistics.median(samples_ms), 3),
        "p95_ms": round(percentile(samples_ms, 95), 3),
        "min_ms": round(min(samples_ms), 3),
        "max_ms": round(max(samples_ms), 3),
        "response_bytes": response_bytes,
    }


def timed_call(callable_, repeats):
    for _ in range(min(2, repeats)):
        callable_()
    samples = []
    response_bytes = 0
    for _ in range(repeats):
        elapsed_ms, size = callable_()
        samples.append(elapsed_ms)
        response_bytes = size
    return summarize(samples, response_bytes)


def timed_get(url, repeats):
    def call():
        elapsed_ms, status, body = http_request(url)
        if status != 200:
            raise RuntimeError(f"GET {url} returned {status}: {body[:500]!r}")
        return elapsed_ms, len(body)
    return timed_call(call, repeats)


def benchmark_size(binary, size, port, repeats, temp_dir):
    prefix = f"scale{size}"
    work = temp_dir / f"size-{size}"
    work.mkdir(parents=True)
    db_path = work / "agenttrace-scale.db"
    chunks, generation_s, input_bytes = write_chunks(work, size, prefix, 100_000)
    imported, import_s, peak_rss_kb = import_chunks(binary, chunks, db_path)
    if imported != size:
        raise RuntimeError(f"expected {size} imported events, got {imported}")
    overview = overview_cli(binary, db_path)
    if overview.get("total_events") != size:
        raise RuntimeError(f"overview total_events mismatch: {overview}")
    result = {
        "events": size,
        "input_bytes": input_bytes,
        "generation_s": round(generation_s, 3),
        "cli_import_s": round(import_s, 3),
        "cli_import_events_per_sec": round(size / import_s) if import_s else None,
        "cli_import_peak_rss_kb": peak_rss_kb,
        "db_bytes_after_import": db_size_bytes(db_path),
        "overview": overview,
    }
    proc, log, cold_start_ms = start_server(binary, db_path, port, work / "server.log")
    try:
        base = f"http://127.0.0.1:{port}"
        trace_id = urllib.parse.quote(f"{prefix}:trace_0", safe="")
        session_id = urllib.parse.quote(f"{prefix}:session_0", safe="")
        queries = {
            "overview": f"{base}/v1/metrics/overview",
            "projects_search": f"{base}/v1/projects?q=scale-project-1&limit=50",
            "sessions_list": f"{base}/v1/sessions?limit=50",
            "sessions_search": f"{base}/v1/sessions?q=session_99&limit=50",
            "traces_list": f"{base}/v1/traces?limit=50",
            "traces_error": f"{base}/v1/traces?status=error&limit=50",
            "traces_search": f"{base}/v1/traces?q=trace_99&limit=50",
            "trace_detail": f"{base}/v1/traces/{trace_id}",
            "session_intelligence": f"{base}/v1/sessions/{session_id}/intelligence",
        }
        result["cold_start_ms"] = round(cold_start_ms, 3)
        result["queries"] = {name: timed_get(url, repeats) for name, url in queries.items()}

        def dashboard_api_load():
            total_ms = 0.0
            total_bytes = 0
            for path in (
                "/v1/metrics/overview",
                "/v1/projects?limit=50",
                "/v1/sessions?limit=50",
                "/v1/traces?limit=50",
            ):
                elapsed_ms, status, body = http_request(base + path)
                if status != 200:
                    raise RuntimeError(f"dashboard API load {path} returned {status}")
                total_ms += elapsed_ms
                total_bytes += len(body)
            return total_ms, total_bytes

        result["dashboard_api_load"] = timed_call(dashboard_api_load, repeats)
        result["server_peak_rss_kb"] = process_peak_rss_kb(proc.pid)
    finally:
        stop_server(proc, log)
    result["db_bytes_after_queries"] = db_size_bytes(db_path)
    return result


def benchmark_http(binary, total_events, port, temp_dir):
    if total_events <= 0:
        return None
    work = temp_dir / "http"
    work.mkdir(parents=True)
    db_path = work / "agenttrace-http.db"
    proc, log, cold_start_ms = start_server(binary, db_path, port, work / "server.log")
    try:
        accepted = 0
        batches = 0
        input_bytes = 0
        start = time.perf_counter()
        for batch_start in range(0, total_events, 1_000):
            batch_end = min(total_events, batch_start + 1_000)
            payload = ("\n".join(event_line(i, "httpbench") for i in range(batch_start, batch_end)) + "\n").encode()
            input_bytes += len(payload)
            _, status, body = http_request(
                f"http://127.0.0.1:{port}/v1/events/jsonl", data=payload, method="POST"
            )
            if status != 200:
                raise RuntimeError(f"HTTP ingestion returned {status}: {body[:500]!r}")
            accepted += int(json.loads(body)["accepted"])
            batches += 1
        elapsed = time.perf_counter() - start
        if accepted != total_events:
            raise RuntimeError(f"expected {total_events} accepted HTTP events, got {accepted}")
        _, _, overview_body = http_request(f"http://127.0.0.1:{port}/v1/metrics/overview")
        return {
            "events": total_events,
            "batch_size": 1_000,
            "batches": batches,
            "input_bytes": input_bytes,
            "elapsed_s": round(elapsed, 3),
            "events_per_sec": round(total_events / elapsed) if elapsed else None,
            "cold_start_ms": round(cold_start_ms, 3),
            "server_peak_rss_kb": process_peak_rss_kb(proc.pid),
            "overview": json.loads(overview_body),
            "db_bytes": db_size_bytes(db_path),
        }
    finally:
        stop_server(proc, log)


def build_binary(binary):
    print("Fetching locked Blood dependencies...", flush=True)
    print(run(["blood", "pkg", "fetch"], cwd=CORE_DIR).stdout.strip())
    print("Building release binary...", flush=True)
    proc = run(["blood", "build", "agenttrace_core.main", "--release", "-o", str(binary)], cwd=CORE_DIR)
    print((proc.stdout + proc.stderr).strip())


def print_summary(results):
    print("\n=== Scale benchmark summary ===")
    print("| Events | CLI import | Throughput | Peak RSS | DB size | Overview median/p95 | Trace detail median/p95 | Dashboard API median/p95 |")
    print("|---:|---:|---:|---:|---:|---:|---:|---:|")
    for item in results["sizes"]:
        rss = item["cli_import_peak_rss_kb"]
        overview = item["queries"]["overview"]
        detail = item["queries"]["trace_detail"]
        dashboard = item["dashboard_api_load"]
        print(
            f"| {item['events']:,} | {item['cli_import_s']:.3f} s | "
            f"{item['cli_import_events_per_sec']:,} events/sec | "
            f"{rss / 1024:.1f} MB | {item['db_bytes_after_import'] / 1_000_000:.1f} MB | "
            f"{overview['median_ms']:.3f}/{overview['p95_ms']:.3f} ms | "
            f"{detail['median_ms']:.3f}/{detail['p95_ms']:.3f} ms | "
            f"{dashboard['median_ms']:.3f}/{dashboard['p95_ms']:.3f} ms |"
        )
    http = results.get("http_ingestion")
    if http:
        print(
            f"HTTP JSONL ingestion: {http['events']:,} events in {http['elapsed_s']:.3f} s "
            f"({http['events_per_sec']:,} events/sec, {http['batches']} batches of up to 1,000)."
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sizes", nargs="+", type=int, default=[100_000, 1_000_000])
    parser.add_argument("--http-events", type=int, default=100_000)
    parser.add_argument("--query-repeats", type=int, default=20)
    parser.add_argument("--port", type=int, default=18081)
    parser.add_argument("--bin", type=Path, default=Path("/tmp/agenttrace-core-scale-bench"))
    parser.add_argument("--skip-build", action="store_true")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--keep-temp", action="store_true")
    args = parser.parse_args()
    if any(size <= 0 for size in args.sizes):
        parser.error("--sizes values must be positive")
    if args.query_repeats <= 0:
        parser.error("--query-repeats must be positive")
    if not args.skip_build:
        build_binary(args.bin)
    if not args.bin.exists():
        parser.error(f"binary not found: {args.bin}")
    temp_dir = Path(tempfile.mkdtemp(prefix="agenttrace-scale-bench."))
    print(f"Benchmark workspace: {temp_dir}", flush=True)
    try:
        results = {
            "environment": environment_metadata(),
            "workload": {
                "events_per_session": EVENTS_PER_SESSION,
                "projects": 10,
                "cli_chunk_size": 100_000,
                "http_batch_size": 1_000,
                "query_repeats": args.query_repeats,
                "synthetic": True,
            },
            "sizes": [],
        }
        for index, size in enumerate(args.sizes):
            print(f"Benchmarking {size:,} events...", flush=True)
            results["sizes"].append(
                benchmark_size(args.bin, size, args.port + index, args.query_repeats, temp_dir)
            )
        if args.http_events > 0:
            print(f"Benchmarking HTTP ingestion ({args.http_events:,} events)...", flush=True)
            results["http_ingestion"] = benchmark_http(
                args.bin, args.http_events, args.port + 100, temp_dir
            )
        print_summary(results)
        if args.output:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
            print(f"Full JSON results: {args.output}")
        return 0
    finally:
        if args.keep_temp:
            print(f"Kept benchmark workspace: {temp_dir}")
        else:
            shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
