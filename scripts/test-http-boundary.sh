#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CORE_DIR="$ROOT_DIR/crates/agenttrace-core"
TMP_DIR="$(mktemp -d)"
DB="$TMP_DIR/agenttrace_http_boundary.db"
PORT="${AGENTTRACE_HTTP_TEST_PORT:-18092}"
BASE="http://127.0.0.1:$PORT"
AUTH_PORT="${AGENTTRACE_HTTP_AUTH_TEST_PORT:-$((PORT + 1))}"
AUTH_BASE="http://127.0.0.1:$AUTH_PORT"
API_TOKEN='0123456789abcdef0123456789abcdef'

cleanup() {
  if [ -n "${AUTH_PID:-}" ]; then
    kill "$AUTH_PID" 2>/dev/null || true
    wait "$AUTH_PID" 2>/dev/null || true
  fi
  if [ -n "${SRV_PID:-}" ]; then
    kill "$SRV_PID" 2>/dev/null || true
    wait "$SRV_PID" 2>/dev/null || true
  fi
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

if [ -n "${AGENTTRACE_CORE_BIN:-}" ]; then
  BIN="$AGENTTRACE_CORE_BIN"
else
  BIN="$TMP_DIR/agenttrace-core"
  cd "$CORE_DIR"
  blood build agenttrace_core.main --release -o "$BIN"
fi

env -u AGENTTRACE_API_TOKEN -u AGENTTRACE_ALLOWED_HOSTS "$BIN" serve --db "$DB" --port "$PORT" &
SRV_PID=$!

python3 - "$BASE" <<'PY'
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

base = sys.argv[1]


def request(method, path, body=None, headers=None):
    data = body.encode('utf-8') if isinstance(body, str) else body
    req = urllib.request.Request(base + path, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, resp.read().decode('utf-8', errors='replace')
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode('utf-8', errors='replace')


def check_status(label, actual, expected, body=''):
    if actual != expected:
        raise AssertionError(f'{label}: expected HTTP {expected}, got {actual}: {body[:500]}')


def check_contains(label, body, needle):
    if needle not in body:
        raise AssertionError(f'{label}: expected body to contain {needle!r}: {body[:500]}')


def check_not_contains(label, body, needle):
    if needle in body:
        raise AssertionError(f'{label}: body unexpectedly contains {needle!r}')


def check_accepted(label, body, expected):
    payload = json.loads(body)
    if payload.get('accepted') != expected:
        raise AssertionError(f'{label}: expected accepted={expected}, got {payload!r}')


def canonical_event(event_id, session_id, trace_id, span_id='sp1', event_type='tool.completed', attributes=None):
    event = {
        'event_id': event_id,
        'project_id': 'http-proj',
        'session_id': session_id,
        'trace_id': trace_id,
        'span_id': span_id,
        'parent_span_id': None,
        'event_type': event_type,
        'timestamp': '2026-12-28T10:00:00Z',
    }
    if attributes is not None:
        event['attributes'] = attributes
    return event


def check_trace_redacted(trace_id, secrets, safe_values):
    status, body = request('GET', '/v1/traces/' + urllib.parse.quote(trace_id, safe=''))
    check_status(f'GET trace {trace_id}', status, 200, body)
    check_contains(f'GET trace {trace_id}', body, '[REDACTED]')
    for secret in secrets:
        check_not_contains(f'GET trace {trace_id}', body, secret)
    for safe in safe_values:
        check_contains(f'GET trace {trace_id}', body, safe)


deadline = time.time() + 10
while True:
    try:
        status, body = request('GET', '/v1/health')
        if status == 200:
            break
    except Exception:
        pass
    if time.time() >= deadline:
        raise AssertionError('server did not become healthy within 10 seconds')
    time.sleep(0.1)

# Browser / DNS-rebinding boundary in loopback mode (no token configured).
status, body = request('GET', '/v1/health', headers={'Host': 'evil.example'})
check_status('GET /v1/health evil Host', status, 421, body)
check_contains('GET /v1/health evil Host reason', body, 'host_not_allowed')

status, body = request('GET', '/v1/health', headers={'Origin': 'http://127.0.0.1:5173'})
check_status('GET /v1/health loopback Origin', status, 200, body)

status, body = request(
    'POST',
    '/v1/events',
    '{}',
    {'Content-Type': 'application/json', 'Origin': 'https://evil.example', 'Sec-Fetch-Site': 'cross-site'},
)
check_status('POST /v1/events evil Origin', status, 403, body)
check_contains('POST /v1/events evil Origin reason', body, 'origin_not_allowed')

status, body = request(
    'POST',
    '/v1/events',
    '{}',
    {'Content-Type': 'application/json', 'Origin': 'null', 'Sec-Fetch-Site': 'cross-site'},
)
check_status('POST /v1/events null Origin', status, 403, body)

status, body = request('GET', '/v1/projects', headers={'Sec-Fetch-Site': 'cross-site'})
check_status('GET /v1/projects cross-site fetch metadata', status, 403, body)

oversized = b'A' * 2000000
invalid_utf8 = b'\xff\xfe'
json_headers = {'Content-Type': 'application/json'}

# POST /v1/events

event = canonical_event(
    'http_event_1',
    'http_event_session',
    'http_event_trace',
    attributes={'command': 'deploy --token http_event_secret', 'safe_cmd': 'blood test'},
)
status, body = request('POST', '/v1/events', json.dumps(event), json_headers)
check_status('POST /v1/events valid', status, 200, body)
check_accepted('POST /v1/events valid', body, 1)
status, body = request('POST', '/v1/events', json.dumps(event), json_headers)
check_status('POST /v1/events duplicate', status, 200, body)
check_accepted('POST /v1/events duplicate', body, 0)
status, body = request('POST', '/v1/events', '{bad', json_headers)
check_status('POST /v1/events malformed', status, 400, body)
status, body = request('POST', '/v1/events', '{"a":' * 200 + '1' + '}' * 200, json_headers)
check_status('POST /v1/events deep nested', status, 400, body)
invalid_event = canonical_event('http_event_invalid', 'http_event_session', 'http_event_trace', event_type='unknown.event')
status, body = request('POST', '/v1/events', json.dumps(invalid_event), json_headers)
check_status('POST /v1/events validation', status, 422, body)
status, body = request('POST', '/v1/events', invalid_utf8, json_headers)
check_status('POST /v1/events invalid UTF-8', status, 400, body)
status, body = request('POST', '/v1/events', oversized, json_headers)
check_status('POST /v1/events oversized', status, 413, body)
check_trace_redacted('http_event_trace', ['http_event_secret'], ['blood test'])
status, body = request('GET', '/v1/events?project_id=http-proj&q=http_event_1&limit=10')
check_status('GET /v1/events merged stream', status, 200, body)
check_contains('GET /v1/events merged stream', body, 'http_event_1')
check_contains('GET /v1/events merged stream', body, '[REDACTED]')
check_not_contains('GET /v1/events merged stream', body, 'http_event_secret')

# Out-of-order session start is derived from event time, not insertion order.
late = canonical_event('http_ooo_late', 'http_ooo_session', 'http_ooo_trace', event_type='tool.completed')
late['timestamp'] = '2026-12-28T10:05:00Z'
early = canonical_event('http_ooo_early', 'http_ooo_session', 'http_ooo_trace', span_id='sp2', event_type='session.started')
early['timestamp'] = '2026-12-28T10:00:00Z'
for item in (late, early):
    status, body = request('POST', '/v1/events', json.dumps(item), json_headers)
    check_status('POST /v1/events out-of-order', status, 200, body)
status, body = request('GET', '/v1/sessions?q=http_ooo_session')
check_status('GET /v1/sessions out-of-order', status, 200, body)
check_contains('GET /v1/sessions out-of-order', body, '"started_at":"2026-12-28T10:00:00Z"')

# POST /v1/traces

batch_events = [
    canonical_event(
        'http_batch_1',
        'http_batch_session',
        'http_batch_trace',
        attributes={'tool_payload': '{"client_secret":"http_batch_secret"}', 'safe_cmd': 'blood test'},
    ),
    canonical_event('http_batch_2', 'http_batch_session', 'http_batch_trace', span_id='sp2'),
]
batch_payload = json.dumps({'lines': [json.dumps(item) for item in batch_events]})
status, body = request('POST', '/v1/traces', batch_payload, json_headers)
check_status('POST /v1/traces valid', status, 200, body)
check_accepted('POST /v1/traces valid', body, 2)
if json.loads(body).get('trace_count') != 1:
    raise AssertionError(f'POST /v1/traces valid: expected trace_count=1, got {body!r}')
status, body = request('POST', '/v1/traces', batch_payload, json_headers)
check_status('POST /v1/traces duplicate', status, 200, body)
check_accepted('POST /v1/traces duplicate', body, 0)
status, body = request('POST', '/v1/traces', '{bad', json_headers)
check_status('POST /v1/traces malformed outer JSON', status, 400, body)
status, body = request('POST', '/v1/traces', json.dumps({'lines': ['{bad']}), json_headers)
check_status('POST /v1/traces malformed line', status, 400, body)
invalid_batch = canonical_event('http_batch_invalid', 'http_batch_session', 'http_batch_trace', event_type='unknown.event')
status, body = request('POST', '/v1/traces', json.dumps({'lines': [json.dumps(invalid_batch)]}), json_headers)
check_status('POST /v1/traces validation', status, 422, body)
status, body = request('POST', '/v1/traces', invalid_utf8, json_headers)
check_status('POST /v1/traces invalid UTF-8', status, 400, body)
status, body = request('POST', '/v1/traces', oversized, json_headers)
check_status('POST /v1/traces oversized', status, 413, body)
check_trace_redacted('http_batch_trace', ['http_batch_secret'], ['blood test'])

# POST /v1/events/jsonl and POST /v1/import/canonical

def check_canonical_jsonl_route(path, prefix):
    events = [
        canonical_event(
            f'{prefix}_1',
            f'{prefix}_session',
            f'{prefix}_trace',
            attributes={'headers': 'Cookie: session=' + prefix + '_secret', 'safe_cmd': 'blood test'},
        ),
        canonical_event(f'{prefix}_2', f'{prefix}_session', f'{prefix}_trace', span_id='sp2'),
    ]
    payload = '\n'.join(json.dumps(item) for item in events)
    status, body = request('POST', path, payload, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} valid', status, 200, body)
    check_accepted(f'POST {path} valid', body, 2)
    status, body = request('POST', path, payload, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} duplicate', status, 200, body)
    check_accepted(f'POST {path} duplicate', body, 0)
    malformed = json.dumps(events[0]) + '\n{bad'
    status, body = request('POST', path, malformed, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} malformed line', status, 422, body)
    check_contains(f'POST {path} malformed line', body, 'Line 2')
    invalid = canonical_event(f'{prefix}_invalid', f'{prefix}_session', f'{prefix}_trace', event_type='unknown.event')
    status, body = request('POST', path, json.dumps(invalid), {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} validation', status, 422, body)
    status, body = request('POST', path, invalid_utf8, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} invalid UTF-8', status, 400, body)
    status, body = request('POST', path, oversized, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} oversized', status, 413, body)
    check_trace_redacted(f'{prefix}_trace', [prefix + '_secret'], ['blood test'])


check_canonical_jsonl_route('/v1/events/jsonl', 'http_jsonl')
check_canonical_jsonl_route('/v1/import/canonical', 'http_import_canonical')

# POST /v1/import/{provider}

def check_provider_route(provider, records, invalid_record, trace_id, secrets, safe_values):
    path = f'/v1/import/{provider}'
    payload = '\n'.join(json.dumps(record) for record in records)
    status, body = request('POST', path, payload, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} valid', status, 200, body)
    check_accepted(f'POST {path} valid', body, len(records))
    status, body = request('POST', path, payload, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} duplicate', status, 200, body)
    check_accepted(f'POST {path} duplicate', body, 0)
    status, body = request('POST', path, '{bad', {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} malformed', status, 422, body)
    status, body = request('POST', path, json.dumps(invalid_record), {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} validation', status, 422, body)
    status, body = request('POST', path, invalid_utf8, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} invalid UTF-8', status, 400, body)
    status, body = request('POST', path, oversized, {'Content-Type': 'application/x-ndjson'})
    check_status(f'POST {path} oversized', status, 413, body)
    check_trace_redacted(trace_id, secrets, safe_values)


check_provider_route(
    'claude-code',
    [
        {
            'sessionId': 'http_cc',
            'uuid': 'm1',
            'parentUuid': None,
            'type': 'system',
            'timestamp': '2026-12-28T11:00:00Z',
            'projectId': 'http-proj',
            'apiKey': 'sk-http-cc-secret',
        },
        {
            'sessionId': 'http_cc',
            'uuid': 'm2',
            'parentUuid': 'm1',
            'type': 'tool_use',
            'timestamp': '2026-12-28T11:00:01Z',
            'projectId': 'http-proj',
            'toolName': 'Bash',
            'command': 'deploy --token http_cc_secret',
        },
    ],
    {
        'sessionId': 'http_cc_invalid',
        'uuid': 'm1',
        'parentUuid': None,
        'type': 'system',
        'timestamp': 'not-a-timestamp',
        'projectId': 'http-proj',
    },
    'claude-code:http-proj:http_cc',
    ['sk-http-cc-secret', 'http_cc_secret'],
    ['claude-code'],
)

check_provider_route(
    'codex',
    [
        {
            'id': 'm1',
            'session_id': 'http_cx',
            'parent_id': None,
            'type': 'session.start',
            'timestamp': '2026-12-28T11:10:00Z',
            'project_id': 'http-proj',
        },
        {
            'id': 'm2',
            'session_id': 'http_cx',
            'parent_id': 'm1',
            'type': 'exec_command',
            'timestamp': '2026-12-28T11:10:01Z',
            'project_id': 'http-proj',
            'command': 'deploy --password http_cx_password',
            'exit_code': 1,
            'token': 'ghp_http_cx_secret',
        },
    ],
    {
        'id': 'm1',
        'session_id': 'http_cx_invalid',
        'parent_id': None,
        'type': 'session.start',
        'timestamp': 'not-a-timestamp',
        'project_id': 'http-proj',
    },
    'codex:http-proj:http_cx',
    ['http_cx_password', 'ghp_http_cx_secret'],
    ['codex'],
)

check_provider_route(
    'opencode',
    [
        {
            'part_id': 'm1',
            'session_id': 'http_oc',
            'parent_id': None,
            'kind': 'session_start',
            'created_at': '2026-12-28T11:20:00Z',
            'project_id': 'http-proj',
        },
        {
            'part_id': 'm2',
            'session_id': 'http_oc',
            'parent_id': 'm1',
            'kind': 'tool',
            'created_at': '2026-12-28T11:20:01Z',
            'project_id': 'http-proj',
            'tool': 'bash',
            'status': 'error',
            'command': 'curl -H Cookie:session=http_oc_cookie http://localhost',
            'secret': 'http_oc_secret',
        },
    ],
    {
        'part_id': 'm1',
        'session_id': 'http_oc_invalid',
        'parent_id': None,
        'kind': 'session_start',
        'created_at': 'not-a-timestamp',
        'project_id': 'http-proj',
    },
    'opencode:http-proj:http_oc',
    ['http_oc_cookie', 'http_oc_secret'],
    ['opencode'],
)

status, body = request('POST', '/v1/import/unknown-provider', '{}', {'Content-Type': 'application/x-ndjson'})
check_status('POST /v1/import/unknown-provider', status, 400, body)

status, body = request('GET', '/v1/export/http_event_trace/report')
check_status('GET /v1/export/http_event_trace/report', status, 200, body)
check_contains('GET report markdown header', body, '# AgentTrace debugging report')
check_contains('GET report trace ID', body, '| Trace ID | http_event_trace |')
check_contains('GET report redaction', body, '[REDACTED]')
check_not_contains('GET report leaks secret', body, 'http_event_secret')
check_contains('GET report evidence boundary', body, 'Excluded: prompts, reasoning')

status, body = request('GET', '/v1/export/http_event_trace/report?format=html')
check_status('GET /v1/export/http_event_trace/report?format=html', status, 200, body)
check_contains('GET HTML report doctype', body, '<!doctype html>')
check_contains('GET HTML report trace ID', body, 'http_event_trace')
check_contains('GET HTML report redaction', body, '[REDACTED]')
check_contains('GET HTML report CSP', body, 'Content-Security-Policy')
check_not_contains('GET HTML report leaks secret', body, 'http_event_secret')
check_not_contains('GET HTML report contains script', body, '<script')
check_contains('GET HTML report evidence boundary', body, 'Excluded: prompts, reasoning')

status, body = request('GET', '/v1/export/http_event_trace/report?format=pdf')
check_status('GET /v1/export/http_event_trace/report?format=pdf', status, 400, body)
check_contains('GET report invalid format reason', body, 'invalid_format')

status, body = request('GET', '/v1/export/does-not-exist/report')
check_status('GET /v1/export/does-not-exist/report', status, 404, body)
check_contains('GET report 404 reason', body, 'trace_not_found')

print('HTTP boundary suite passed for /v1/events, /v1/traces, /v1/events/jsonl, /v1/import/{canonical,claude-code,codex,opencode}, and /v1/export/{id}/report markdown/HTML formats: valid, duplicate, malformed, validation, invalid UTF-8, oversized, redaction, Host, Origin, and fetch-metadata checks.')
PY

echo 'Checking that --host 0.0.0.0 refuses to start without AGENTTRACE_API_TOKEN...'
set +e
timeout 5 env -u AGENTTRACE_API_TOKEN "$BIN" serve --db "$TMP_DIR/no-token.db" --host 0.0.0.0 --port "$AUTH_PORT" >"$TMP_DIR/no-token.log" 2>&1
NO_TOKEN_STATUS=$?
set -e
if [ "$NO_TOKEN_STATUS" -ne 2 ]; then
  echo "expected exit 2 without AGENTTRACE_API_TOKEN, got $NO_TOKEN_STATUS" >&2
  cat "$TMP_DIR/no-token.log" >&2
  exit 1
fi
grep -q 'requires AGENTTRACE_API_TOKEN' "$TMP_DIR/no-token.log"

echo 'Checking bearer-token mode on --host 0.0.0.0...'
AGENTTRACE_API_TOKEN="$API_TOKEN" AGENTTRACE_ALLOWED_HOSTS='agenttrace.local' "$BIN" serve --db "$TMP_DIR/auth.db" --host 0.0.0.0 --port "$AUTH_PORT" &
AUTH_PID=$!

python3 - "$AUTH_BASE" "$API_TOKEN" <<'PYAUTH'
import json
import sys
import time
import urllib.error
import urllib.request

base = sys.argv[1]
token = sys.argv[2]
auth = {'Authorization': f'Bearer {token}'}


def request(method, path, body=None, headers=None):
    data = body.encode('utf-8') if isinstance(body, str) else body
    req = urllib.request.Request(base + path, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return resp.status, resp.read().decode('utf-8', errors='replace')
    except urllib.error.HTTPError as err:
        return err.code, err.read().decode('utf-8', errors='replace')


def check_status(label, actual, expected, body=''):
    if actual != expected:
        raise AssertionError(f'{label}: expected HTTP {expected}, got {actual}: {body[:500]}')


def check_contains(label, body, needle):
    if needle not in body:
        raise AssertionError(f'{label}: expected body to contain {needle!r}: {body[:500]}')


deadline = time.time() + 10
while True:
    try:
        status, body = request('GET', '/v1/health', headers=auth)
        if status == 200:
            break
    except Exception:
        pass
    if time.time() >= deadline:
        raise AssertionError('authenticated server did not become healthy within 10 seconds')
    time.sleep(0.1)

status, body = request('GET', '/v1/health')
check_status('GET /v1/health missing token', status, 401, body)
check_contains('GET /v1/health missing token reason', body, 'unauthorized')

status, body = request('GET', '/v1/health', headers={'Authorization': 'Bearer 0123456789abcdef0123456789abcde0'})
check_status('GET /v1/health wrong token', status, 401, body)

status, body = request('GET', '/v1/projects', headers=auth)
check_status('GET /v1/projects correct token', status, 200, body)

status, body = request('GET', '/v1/health', headers={**auth, 'Host': 'evil.example'})
check_status('GET /v1/health correct token evil Host', status, 421, body)

status, body = request('GET', '/v1/health', headers={**auth, 'Host': 'agenttrace.local'})
check_status('GET /v1/health configured allowed Host', status, 200, body)

status, body = request(
    'GET',
    '/v1/projects',
    headers={**auth, 'Host': 'agenttrace.local', 'Origin': 'https://evil.example', 'Sec-Fetch-Site': 'cross-site'},
)
check_status('GET /v1/projects correct token evil Origin', status, 403, body)

event = {
    'event_id': 'http_auth_event_1',
    'project_id': 'http-auth-proj',
    'session_id': 'http_auth_session',
    'trace_id': 'http_auth_trace',
    'span_id': 'sp1',
    'parent_span_id': None,
    'event_type': 'tool.completed',
    'timestamp': '2026-12-28T10:00:00Z',
}
status, body = request('POST', '/v1/events', json.dumps(event), {**auth, 'Content-Type': 'application/json'})
check_status('POST /v1/events correct token', status, 200, body)
if json.loads(body).get('accepted') != 1:
    raise AssertionError(f'POST /v1/events correct token: expected accepted=1, got {body!r}')

print('HTTP authentication boundary checks passed: network bind requires a token; missing/wrong tokens get 401; correct token works; Host/Origin checks still apply.')
PYAUTH

kill "$AUTH_PID" 2>/dev/null || true
wait "$AUTH_PID" 2>/dev/null || true
AUTH_PID=""
