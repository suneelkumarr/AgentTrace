import type { EventRecord } from '../types/trace';

export type ReplayCategory =
  | 'agent'
  | 'llm'
  | 'command'
  | 'file'
  | 'tool'
  | 'error'
  | 'session'
  | 'span'
  | 'event';

export interface ReplayStep {
  index: number;
  event: EventRecord;
  spanId: string;
  timestampMs: number | null;
  offsetMs: number | null;
  category: ReplayCategory;
  label: string;
  detail: string | null;
  status: string;
  isError: boolean;
  durationMs: number | null;
  inputTokens: number;
  outputTokens: number;
}

export interface ReplaySummary {
  steps: number;
  errors: number;
  commands: number;
  fileChanges: number;
  inputTokens: number;
  outputTokens: number;
  totalDurationMs: number;
  timedSteps: number;
}

type AttributeMap = Record<string, string>;

function parseAttributes(raw: string): AttributeMap {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: AttributeMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        out[key] = String(value);
      }
    }
    return out;
  } catch {
    return {};
  }
}

function firstAttribute(attrs: AttributeMap, keys: string[]): string | null {
  for (const key of keys) {
    const value = attrs[key]?.trim();
    if (value) return value;
  }
  return null;
}

function parseNonNegativeNumber(value: string | null): number | null {
  if (value === null) return null;
  const parsed = Number(value.replace(/,/g, ''));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseTimestamp(value: string): number | null {
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function humanizeEventType(eventType: string): string {
  const words = eventType.replace(/[._-]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Event';
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function truncate(value: string, maxLength = 96): string {
  return value.length <= maxLength ? value : `${value.slice(0, maxLength - 1)}…`;
}

function categorize(eventType: string, toolName: string | null): ReplayCategory {
  const type = eventType.toLowerCase();
  const tool = (toolName ?? '').toLowerCase();
  if (type.includes('exception') || type === 'error') return 'error';
  if (type.startsWith('file.') || type.includes('patch')) return 'file';
  if (type.startsWith('command.') || ['bash', 'shell', 'shell_command', 'exec', 'exec_command'].includes(tool)) return 'command';
  if (type.startsWith('llm.') || type.startsWith('gen_ai.')) return 'llm';
  if (type.startsWith('agent.')) return 'agent';
  if (type.startsWith('session.')) return 'session';
  if (type.startsWith('tool.')) return 'tool';
  if (type.startsWith('span.')) return 'span';
  return 'event';
}

function normalizeStatus(eventType: string, attrs: AttributeMap): string {
  const explicit = firstAttribute(attrs, ['operation_status', 'status', 'tool.status', 'llm.status']);
  if (explicit) return explicit.toLowerCase();
  const type = eventType.toLowerCase();
  if (type.includes('failed') || type.includes('exception')) return 'error';
  if (type.includes('started')) return 'running';
  if (type.includes('completed') || type.includes('executed') || type.includes('modified') || type.includes('created')) return 'success';
  return 'unknown';
}

/**
 * Builds deterministic chronological replay steps from stored trace events.
 * Only operational metadata already persisted after redaction is surfaced;
 * prompt, reasoning, message, and tool-output attributes are never used.
 */
export function buildReplaySteps(events: EventRecord[]): ReplayStep[] {
  const sorted = [...events].sort((left, right) => {
    const leftTime = parseTimestamp(left.timestamp) ?? Number.POSITIVE_INFINITY;
    const rightTime = parseTimestamp(right.timestamp) ?? Number.POSITIVE_INFINITY;
    if (leftTime !== rightTime) return leftTime - rightTime;
    const leftIngested = parseTimestamp(left.ingested_at) ?? Number.POSITIVE_INFINITY;
    const rightIngested = parseTimestamp(right.ingested_at) ?? Number.POSITIVE_INFINITY;
    if (leftIngested !== rightIngested) return leftIngested - rightIngested;
    return left.id.localeCompare(right.id);
  });
  const firstTimestamp = sorted.map((event) => parseTimestamp(event.timestamp)).find((value) => value !== null) ?? null;

  return sorted.map((event, index) => {
    const attrs = parseAttributes(event.attributes_json);
    const toolName = firstAttribute(attrs, ['tool_name', 'tool.name', 'tool']);
    const command = firstAttribute(attrs, ['command', 'tool.command']);
    const filePath = firstAttribute(attrs, ['file_path', 'path', 'tool.file_path']);
    const model = firstAttribute(attrs, ['model', 'llm.model', 'gen_ai.request.model', 'gen_ai.response.model']);
    const provider = firstAttribute(attrs, ['provider', 'llm.provider', 'gen_ai.system']);
    const category = categorize(event.event_type, toolName);
    const status = normalizeStatus(event.event_type, attrs);
    const timestampMs = parseTimestamp(event.timestamp);

    let label = humanizeEventType(event.event_type);
    if (category === 'command' && command) label = truncate(command);
    else if (category === 'file' && filePath) label = truncate(filePath);
    else if (category === 'llm' && model) label = `LLM · ${model}`;
    else if (category === 'tool' && toolName) label = toolName;

    const detailCandidates =
      category === 'command'
        ? [filePath, model, toolName]
        : category === 'file'
          ? [command, toolName, model]
          : category === 'llm'
            ? [provider, toolName, filePath]
            : [command, filePath, model, toolName];
    const detail = detailCandidates.find((value) => value && value !== label) ?? null;

    return {
      index,
      event,
      spanId: event.span_id,
      timestampMs,
      offsetMs: timestampMs !== null && firstTimestamp !== null ? Math.max(0, timestampMs - firstTimestamp) : null,
      category,
      label,
      detail: detail ? truncate(detail, 160) : null,
      status,
      isError: status === 'error' || status === 'failed' || event.event_type.toLowerCase().includes('failed') || event.event_type.toLowerCase().includes('exception'),
      durationMs: parseNonNegativeNumber(firstAttribute(attrs, ['duration_ms', 'operation.duration_ms', 'tool.duration_ms'])),
      inputTokens: parseNonNegativeNumber(firstAttribute(attrs, ['input_tokens', 'llm.input_tokens', 'gen_ai.usage.input_tokens'])) ?? 0,
      outputTokens: parseNonNegativeNumber(firstAttribute(attrs, ['output_tokens', 'llm.output_tokens', 'gen_ai.usage.output_tokens'])) ?? 0,
    };
  });
}

export function clampReplayIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(Math.trunc(index), 0), total - 1);
}

export function summarizeReplay(steps: ReplayStep[], throughIndex: number): ReplaySummary {
  const summary: ReplaySummary = {
    steps: 0,
    errors: 0,
    commands: 0,
    fileChanges: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalDurationMs: 0,
    timedSteps: 0,
  };
  if (steps.length === 0) return summary;
  const last = clampReplayIndex(throughIndex, steps.length);
  for (const step of steps.slice(0, last + 1)) {
    summary.steps += 1;
    if (step.isError) summary.errors += 1;
    if (step.category === 'command') summary.commands += 1;
    if (step.category === 'file') summary.fileChanges += 1;
    summary.inputTokens += step.inputTokens;
    summary.outputTokens += step.outputTokens;
    if (step.durationMs !== null) {
      summary.totalDurationMs += step.durationMs;
      summary.timedSteps += 1;
    }
  }
  return summary;
}

export function findNextErrorIndex(steps: ReplayStep[], currentIndex: number): number {
  const next = steps.findIndex((step, index) => index > currentIndex && step.isError);
  if (next >= 0) return next;
  return steps.findIndex((step) => step.isError);
}

export function replayDelayMs(current: ReplayStep, next: ReplayStep, speed: number): number {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  const gap = current.timestampMs !== null && next.timestampMs !== null ? next.timestampMs - current.timestampMs : 900;
  const rawDelay = gap > 0 ? Math.min(gap, 4000) : 900;
  return Math.round(Math.min(2500, Math.max(180, rawDelay / safeSpeed)));
}

export function formatReplayOffset(offsetMs: number | null): string {
  if (offsetMs === null) return 'offset unavailable';
  if (offsetMs < 1000) return `+${Math.round(offsetMs)} ms`;
  if (offsetMs < 60000) return `+${(offsetMs / 1000).toFixed(2)} s`;
  const minutes = Math.floor(offsetMs / 60000);
  const seconds = Math.floor((offsetMs % 60000) / 1000);
  return `+${minutes}m ${String(seconds).padStart(2, '0')}s`;
}
