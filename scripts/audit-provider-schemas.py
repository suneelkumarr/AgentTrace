#!/usr/bin/env python3
'''Aggregate-only provider schema audit for P0 validation.

Reads local Claude Code, Codex, and OpenCode stores and prints counts,
schema key names, and type/tool enums only. It never prints prompts,
commands, file paths, session IDs, model names, outputs, or secrets.
'''
from __future__ import annotations

import json
import os
import re
import sqlite3
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

SAFE_KEY = re.compile(r'[A-Za-z_][A-Za-z0-9_.-]{0,63}\Z')
CLAUDE_REQUIRED = ('sessionId', 'uuid', 'type', 'timestamp')
CODEX_CURRENT_REQUIRED = ('id', 'session_id', 'type', 'timestamp')


def safe_key(key: object) -> bool:
    return isinstance(key, str) and bool(SAFE_KEY.match(key))


def show(label: str, counter: Counter, limit: int = 60) -> None:
    print(label, dict(counter.most_common(limit)))


def show_nested(label: str, grouped: dict, limit: int = 40) -> None:
    print(label, {key: dict(grouped[key].most_common(limit)) for key in sorted(grouped)})


def extended_path(path: Path) -> str:
    text = str(path)
    prefix = chr(92) * 2 + '?' + chr(92)
    if os.name == 'nt' and len(text) >= 240 and not text.startswith(prefix):
        return prefix + text
    return text


def load_jsonl(path: Path, stats: Counter):
    try:
        handle = open(extended_path(path), encoding='utf-8', errors='replace')
    except OSError:
        stats['unreadable_files'] += 1
        return
    with handle:
        for line in handle:
            if not line.strip():
                continue
            stats['lines'] += 1
            try:
                obj = json.loads(line)
            except json.JSONDecodeError:
                stats['malformed_lines'] += 1
                continue
            if not isinstance(obj, dict):
                stats['non_object_lines'] += 1
                continue
            yield obj


def file_size(path: Path, stats: Counter) -> int:
    try:
        return os.stat(extended_path(path)).st_size
    except OSError:
        stats['inaccessible_files'] += 1
        return 0


def audit_claude() -> None:
    root = Path.home() / '.claude' / 'projects'
    files = sorted(root.rglob('*.jsonl')) if root.exists() else []
    stats = Counter(files=len(files))
    top_keys, types, subtypes, message_keys = Counter(), Counter(), Counter(), Counter()
    content_types, tool_names, tool_input_keys = Counter(), Counter(), Counter()
    tool_result_errors, usage_keys, missing, synthetic_fields = Counter(), Counter(), Counter(), Counter()
    type_presence, content_block_keys = defaultdict(Counter), defaultdict(Counter)
    tool_input_keys_by_tool = defaultdict(Counter)
    system_keys, tool_use_result_types, tool_use_result_keys = Counter(), Counter(), Counter()
    stop_reasons, content_kinds, tool_result_content_types = Counter(), Counter(), Counter()
    sessions, models, versions = set(), set(), set()
    min_date = max_date = None
    for path in files:
        stats['bytes'] += file_size(path, stats)
        for obj in load_jsonl(path, stats):
            top_keys.update(k for k in obj if safe_key(k))
            kind = str(obj.get('type'))
            types[kind] += 1
            type_presence[kind]['records'] += 1
            for field in ('sessionId', 'uuid', 'parentUuid', 'timestamp', 'message', 'cwd', 'version'):
                if obj.get(field) is not None:
                    type_presence[kind][field] += 1
            if kind == 'system':
                system_keys.update(k for k in obj if safe_key(k))
            tool_use_result = obj.get('toolUseResult')
            if tool_use_result is not None:
                tool_use_result_types[type(tool_use_result).__name__] += 1
                if isinstance(tool_use_result, dict):
                    tool_use_result_keys.update(k for k in tool_use_result if safe_key(k))
            if obj.get('subtype') is not None:
                subtypes[str(obj.get('subtype'))] += 1
            for field in CLAUDE_REQUIRED:
                if not isinstance(obj.get(field), str) or not obj[field]:
                    missing[field] += 1
            for field in ('toolName', 'command', 'filePath', 'isError', 'durationMs', 'model', 'inputTokens', 'outputTokens', 'exitCode', 'status'):
                if field in obj:
                    synthetic_fields[field] += 1
            if isinstance(obj.get('sessionId'), str):
                sessions.add(obj['sessionId'])
            if isinstance(obj.get('version'), str):
                versions.add(obj['version'])
            ts = obj.get('timestamp')
            if isinstance(ts, str) and len(ts) >= 10:
                day = ts[:10]
                min_date = day if min_date is None or day < min_date else min_date
                max_date = day if max_date is None or day > max_date else max_date
            msg = obj.get('message')
            if not isinstance(msg, dict):
                continue
            stats['message_records'] += 1
            message_keys.update(k for k in msg if safe_key(k))
            if isinstance(msg.get('model'), str):
                models.add(msg['model'])
            if msg.get('stop_reason') is not None:
                stop_reasons[str(msg['stop_reason'])] += 1
            usage = msg.get('usage')
            if isinstance(usage, dict):
                stats['usage_records'] += 1
                usage_keys.update(k for k in usage if safe_key(k))
            content = msg.get('content')
            content_kinds[type(content).__name__] += 1
            if isinstance(content, str):
                stats['string_content_records'] += 1
                continue
            if not isinstance(content, list):
                continue
            for block in content:
                if not isinstance(block, dict):
                    stats['non_object_content_blocks'] += 1
                    continue
                block_type = str(block.get('type'))
                content_types[block_type] += 1
                content_block_keys[block_type].update(k for k in block if safe_key(k))
                if block_type == 'tool_use':
                    tool_name = block.get('name') if isinstance(block.get('name'), str) else '<missing>'
                    if tool_name.startswith('mcp__'):
                        tool_name = 'mcp__<redacted>'
                    tool_names[tool_name] += 1
                    tool_input = block.get('input')
                    if isinstance(tool_input, dict):
                        tool_input_keys.update(k for k in tool_input if safe_key(k))
                        tool_input_keys_by_tool[tool_name].update(k for k in tool_input if safe_key(k))
                elif block_type == 'tool_result':
                    tool_result_errors[str(block.get('is_error'))] += 1
                    result_content = block.get('content')
                    tool_result_content_types[type(result_content).__name__] += 1
                    if isinstance(result_content, list):
                        for item in result_content:
                            if isinstance(item, dict):
                                tool_result_content_types['block:' + str(item.get('type'))] += 1
    print('CLAUDE summary', dict(stats), 'sessions', len(sessions), 'distinct_models', len(models), 'distinct_versions', len(versions), 'date_range', min_date, max_date)
    show('CLAUDE top_keys', top_keys)
    show('CLAUDE types', types)
    show('CLAUDE subtypes', subtypes)
    show('CLAUDE missing_current_required', missing)
    show('CLAUDE synthetic_top_level_fields', synthetic_fields)
    show('CLAUDE message_keys', message_keys)
    show('CLAUDE content_types', content_types)
    show('CLAUDE tool_names', tool_names, 40)
    show('CLAUDE tool_input_keys', tool_input_keys)
    show('CLAUDE tool_result_is_error', tool_result_errors)
    show('CLAUDE usage_keys', usage_keys)
    show_nested('CLAUDE type_presence', type_presence)
    show('CLAUDE system_keys', system_keys)
    show('CLAUDE stop_reasons', stop_reasons)
    show('CLAUDE content_kinds', content_kinds)
    show_nested('CLAUDE content_block_keys', content_block_keys)
    show_nested('CLAUDE tool_input_keys_by_tool', tool_input_keys_by_tool)
    show('CLAUDE tool_use_result_types', tool_use_result_types)
    show('CLAUDE tool_use_result_keys', tool_use_result_keys)
    show('CLAUDE tool_result_content_types', tool_result_content_types)


def audit_codex() -> None:
    root = Path.home() / '.codex' / 'sessions'
    files = sorted(root.rglob('*.jsonl')) if root.exists() else []
    stats = Counter(files=len(files))
    top_keys, types, payload_types, payload_keys = Counter(), Counter(), Counter(), Counter()
    item_types, function_names, info_keys, usage_keys = Counter(), Counter(), Counter(), Counter()
    missing, synthetic_fields, argument_types, output_types = Counter(), Counter(), Counter(), Counter()
    payload_keys_by_type, argument_keys_by_function = defaultdict(Counter), defaultdict(Counter)
    output_patterns, patch_actions = Counter(), Counter()
    sessions, models, versions = set(), set(), set()
    min_date = max_date = None
    for path in files:
        stats['bytes'] += file_size(path, stats)
        for obj in load_jsonl(path, stats):
            top_keys.update(k for k in obj if safe_key(k))
            types[str(obj.get('type'))] += 1
            for field in CODEX_CURRENT_REQUIRED:
                if not isinstance(obj.get(field), str) or not obj[field]:
                    missing[field] += 1
            for field in ('command', 'exit_code', 'file_path', 'action', 'duration_ms', 'model', 'input_tokens', 'output_tokens', 'status'):
                if field in obj:
                    synthetic_fields[field] += 1
            ts = obj.get('timestamp')
            if isinstance(ts, str) and len(ts) >= 10:
                day = ts[:10]
                min_date = day if min_date is None or day < min_date else min_date
                max_date = day if max_date is None or day > max_date else max_date
            payload = obj.get('payload')
            if not isinstance(payload, dict):
                continue
            stats['payload_records'] += 1
            payload_type = str(payload.get('type'))
            payload_types[payload_type] += 1
            payload_keys.update(k for k in payload if safe_key(k))
            payload_keys_by_type[payload_type].update(k for k in payload if safe_key(k))
            if obj.get('type') == 'session_meta' and isinstance(payload.get('id'), str):
                sessions.add(payload['id'])
            if isinstance(payload.get('model'), str):
                models.add(payload['model'])
                stats['model_records'] += 1
            if isinstance(payload.get('cli_version'), str):
                versions.add(payload['cli_version'])
            if payload_type in ('function_call', 'custom_tool_call'):
                function_name = payload.get('name') if isinstance(payload.get('name'), str) else '<missing>'
                function_names[function_name] += 1
                argument_value = payload.get('arguments') if 'arguments' in payload else payload.get('input')
                argument_types[type(argument_value).__name__] += 1
                if isinstance(argument_value, str):
                    try:
                        parsed_arguments = json.loads(argument_value)
                    except json.JSONDecodeError:
                        parsed_arguments = None
                    if isinstance(parsed_arguments, dict):
                        argument_keys_by_function[function_name].update(k for k in parsed_arguments if safe_key(k))
                    for action in re.findall(r'^\*\*\* (Add|Update|Delete) File:', argument_value, flags=re.MULTILINE):
                        patch_actions[action] += 1
            if payload_type in ('function_call_output', 'custom_tool_call_output'):
                output_value = payload.get('output')
                output_types[type(output_value).__name__] += 1
                if isinstance(output_value, str):
                    lowered = output_value[:500].lower()
                    if lowered.startswith('exit code:'):
                        output_patterns['starts_exit_code'] += 1
                    if 'wall time:' in lowered:
                        output_patterns['contains_wall_time'] += 1
                    if lowered.startswith('success'):
                        output_patterns['starts_success'] += 1
                    if 'error' in lowered or 'failed' in lowered:
                        output_patterns['mentions_error_or_failed'] += 1
                    try:
                        parsed_output = json.loads(output_value)
                    except json.JSONDecodeError:
                        parsed_output = None
                    if isinstance(parsed_output, dict):
                        output_patterns['json_object'] += 1
                        output_patterns.update('json_key:' + k for k in parsed_output if safe_key(k))
                if 'exit_code' in payload:
                    stats['output_exit_code_records'] += 1
            item = payload.get('item')
            if isinstance(item, dict):
                item_types[str(item.get('type'))] += 1
            info = payload.get('info')
            if isinstance(info, dict):
                info_keys.update(k for k in info if safe_key(k))
                for usage_name in ('total_token_usage', 'last_token_usage'):
                    usage = info.get(usage_name)
                    if isinstance(usage, dict):
                        usage_keys.update(k for k in usage if safe_key(k))
    print('CODEX summary', dict(stats), 'sessions', len(sessions), 'distinct_models', len(models), 'distinct_versions', len(versions), 'date_range', min_date, max_date)
    show('CODEX top_keys', top_keys)
    show('CODEX types', types)
    show('CODEX payload_types', payload_types)
    show('CODEX payload_keys', payload_keys)
    show('CODEX missing_current_required', missing)
    show('CODEX synthetic_top_level_fields', synthetic_fields)
    show('CODEX function_names', function_names, 40)
    show('CODEX argument_types', argument_types)
    show('CODEX output_types', output_types)
    show('CODEX item_types', item_types)
    show('CODEX info_keys', info_keys)
    show('CODEX usage_keys', usage_keys)
    show_nested('CODEX payload_keys_by_type', payload_keys_by_type)
    show_nested('CODEX argument_keys_by_function', argument_keys_by_function)
    show('CODEX output_patterns', output_patterns)
    show('CODEX patch_actions', patch_actions)


def audit_opencode() -> None:
    root = Path.home() / '.local' / 'share' / 'opencode'
    databases = sorted(root.rglob('*.db')) if root.exists() else []
    print('OPENCODE databases', len(databases))
    for db_path in databases:
        stats = Counter(bytes=file_size(db_path, Counter()))
        try:
            con = sqlite3.connect('file:' + db_path.as_posix() + '?mode=ro', uri=True)
        except sqlite3.Error as exc:
            print('OPENCODE db_error', type(exc).__name__)
            continue
        with con:
            tables = [row[0] for row in con.execute("select name from sqlite_master where type='table' and name not like 'sqlite_%' order by name")]
            print('OPENCODE summary', dict(stats), 'tables', tables)
            for table in ('session', 'message', 'part', 'event', 'project'):
                if table not in tables:
                    continue
                columns = [row[1] for row in con.execute('pragma table_info("' + table + '")')]
                count = con.execute('select count(*) from "' + table + '"').fetchone()[0]
                print('OPENCODE table', table, 'rows', count, 'columns', columns)
            if 'session' in tables:
                agents, models, providers, versions = set(), set(), set(), set()
                model_keys, session_time_range = Counter(), []
                for agent, model, version, created in con.execute('select agent, model, version, time_created from session'):
                    if isinstance(agent, str):
                        agents.add(agent)
                    if isinstance(version, str):
                        versions.add(version)
                    if isinstance(created, (int, float)):
                        session_time_range.append(created)
                    parsed_model = None
                    if isinstance(model, str):
                        try:
                            parsed_model = json.loads(model)
                        except json.JSONDecodeError:
                            models.add(model)
                    if isinstance(parsed_model, dict):
                        model_keys.update(k for k in parsed_model if safe_key(k))
                        for key, target in (('modelID', models), ('id', models), ('providerID', providers), ('provider', providers)):
                            if isinstance(parsed_model.get(key), str):
                                target.add(parsed_model[key])
                dates = []
                for value in (min(session_time_range, default=None), max(session_time_range, default=None)):
                    if value is not None:
                        seconds = value / 1000 if value > 100000000000 else value
                        dates.append(datetime.fromtimestamp(seconds, tz=timezone.utc).date().isoformat())
                print('OPENCODE sessions distinct_agents', len(agents), 'distinct_models', len(models), 'distinct_providers', len(providers), 'distinct_versions', len(versions), 'date_range', dates)
                show('OPENCODE session_model_keys', model_keys)
            for table in ('message', 'part', 'event'):
                if table not in tables:
                    continue
                columns = [row[1] for row in con.execute('pragma table_info("' + table + '")')]
                if 'data' not in columns:
                    continue
                top_keys, kinds, nested_keys = Counter(), Counter(), defaultdict(Counter)
                input_keys_by_tool = defaultdict(Counter)
                malformed = 0
                for (raw,) in con.execute('select data from "' + table + '"'):
                    try:
                        obj = json.loads(raw) if isinstance(raw, str) else None
                    except json.JSONDecodeError:
                        malformed += 1
                        continue
                    if not isinstance(obj, dict):
                        malformed += 1
                        continue
                    top_keys.update(k for k in obj if safe_key(k))
                    for field in ('type', 'role', 'tool', 'status', 'finish', 'mode', 'agent'):
                        if isinstance(obj.get(field), str):
                            kinds[field + ':' + obj[field]] += 1
                    for field in ('time', 'tokens', 'path', 'model', 'error', 'state', 'metadata'):
                        value = obj.get(field)
                        if isinstance(value, dict):
                            nested_keys[field].update(k for k in value if safe_key(k))
                            if field == 'tokens' and isinstance(value.get('cache'), dict):
                                nested_keys['tokens.cache'].update(k for k in value['cache'] if safe_key(k))
                            if field == 'state':
                                if isinstance(value.get('status'), str):
                                    kinds['state.status:' + value['status']] += 1
                                for subfield in ('time', 'metadata', 'input'):
                                    subvalue = value.get(subfield)
                                    if isinstance(subvalue, dict):
                                        nested_keys['state.' + subfield].update(k for k in subvalue if safe_key(k))
                                        if subfield == 'input' and isinstance(obj.get('tool'), str):
                                            input_keys_by_tool[obj['tool']].update(k for k in subvalue if safe_key(k))
                print('OPENCODE', table, 'malformed_data', malformed)
                show('OPENCODE ' + table + '_data_keys', top_keys)
                show('OPENCODE ' + table + '_kinds', kinds)
                show_nested('OPENCODE ' + table + '_nested_keys', nested_keys)
                if input_keys_by_tool:
                    show_nested('OPENCODE part_input_keys_by_tool', input_keys_by_tool)


if __name__ == '__main__':
    audit_claude()
    audit_codex()
    audit_opencode()
