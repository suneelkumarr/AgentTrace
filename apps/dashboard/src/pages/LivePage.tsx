import { ActionIcon, Alert, Badge, Button, Group, Paper, SegmentedControl, Select, SimpleGrid, Skeleton, Stack, Text, TextInput, ThemeIcon, Title } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconActivity, IconAlertTriangle, IconArrowRight, IconBrain, IconCheck, IconDatabase,
  IconFolder, IconHistory, IconRefresh, IconSearch, IconTerminal2, IconX,
} from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState, formatDateTime, formatDurationMs, MetricCard, PageHeader } from '../components/ui';
import { ApiClientError, fetchEvents, fetchProjects } from '../services/api';
import type { EventRecord, ProjectSummary } from '../types/trace';

type Category = 'all' | 'errors' | 'llm' | 'tools' | 'files' | 'commands' | 'lifecycle';
type Severity = 'error' | 'warning' | 'success' | 'info';

const LIVE_POLL_MS = 2000;
const STREAM_LIMIT = 100;

function parseAttributes(event: EventRecord): Record<string, string> {
  try {
    const parsed = JSON.parse(event.attributes_json) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value)]));
  } catch {
    return {};
  }
}

function eventCategory(event: EventRecord): Exclude<Category, 'all'> {
  if (event.event_type.includes('failed') || event.event_type === 'exception.raised') return 'errors';
  if (event.event_type.startsWith('llm.')) return 'llm';
  if (event.event_type.startsWith('tool.')) return 'tools';
  if (event.event_type.startsWith('file.')) return 'files';
  if (event.event_type === 'command.executed') return 'commands';
  return 'lifecycle';
}

function eventSeverity(event: EventRecord, attrs: Record<string, string>): Severity {
  const level = (attrs.level ?? attrs.severity ?? '').toLowerCase();
  if (level === 'error' || level === 'fatal' || eventCategory(event) === 'errors' || (attrs.exit_code && attrs.exit_code !== '0')) return 'error';
  if (level === 'warn' || level === 'warning' || event.event_type === 'session.interrupted') return 'warning';
  if (event.event_type.endsWith('.completed') || event.event_type === 'command.executed') return 'success';
  return 'info';
}

function severityColor(severity: Severity): 'red' | 'yellow' | 'teal' | 'brand' {
  if (severity === 'error') return 'red';
  if (severity === 'warning') return 'yellow';
  if (severity === 'success') return 'teal';
  return 'brand';
}

function categoryIcon(category: Exclude<Category, 'all'>) {
  if (category === 'errors') return <IconAlertTriangle size={18} />;
  if (category === 'llm') return <IconBrain size={18} />;
  if (category === 'files') return <IconFolder size={18} />;
  if (category === 'commands' || category === 'tools') return <IconTerminal2 size={18} />;
  if (category === 'lifecycle') return <IconHistory size={18} />;
  return <IconActivity size={18} />;
}

function eventMessage(event: EventRecord, attrs: Record<string, string>): string {
  return attrs.message ?? attrs.error_message ?? attrs.command ?? attrs.file_path ?? attrs.task ?? attrs.tool_name ?? attrs.model ?? event.event_type;
}

export function LivePage({ onSelectTrace }: { onSelectTrace: (traceId: string) => void }) {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [category, setCategory] = useState<Category>('all');
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(() => new Set());
  const knownIdsRef = useRef<Set<string>>(new Set());
  const firstLoadRef = useRef(true);
  const inFlightRef = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (!silent) setRefreshing(true);
    try {
      const rows = await fetchEvents({
        project_id: projectId ?? undefined,
        q: debouncedSearch.trim() || undefined,
        limit: STREAM_LIMIT,
      });
      const fresh = firstLoadRef.current ? [] : rows.filter((event) => !knownIdsRef.current.has(event.id)).map((event) => event.id);
      knownIdsRef.current = new Set(rows.map((event) => event.id));
      firstLoadRef.current = false;
      setEvents(rows);
      setLastUpdated(new Date());
      setError(null);
      if (fresh.length > 0) {
        setNewIds(new Set(fresh));
        window.setTimeout(() => setNewIds(new Set()), 4000);
      }
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError && err.status === 404
          ? 'The running AgentTrace core does not expose GET /v1/events yet. Rebuild and restart agenttrace-core, then retry.'
          : err instanceof Error ? err.message : 'Failed to load live events',
      );
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedSearch, projectId]);

  useEffect(() => {
    firstLoadRef.current = true;
    knownIdsRef.current.clear();
    setNewIds(new Set());
  }, [debouncedSearch, projectId]);

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    if (!paused) void load(true);
  }, [load, paused]);

  useEffect(() => {
    if (paused) return undefined;
    const interval = window.setInterval(() => {
      if (!document.hidden) void load(true);
    }, LIVE_POLL_MS);
    return () => window.clearInterval(interval);
  }, [load, paused]);

  useEffect(() => {
    fetchProjects({ limit: 100 }).then(setProjects).catch(() => setProjects([]));
  }, []);

  const visible = useMemo(
    () => events.filter((event) => category === 'all' || eventCategory(event) === category),
    [category, events],
  );
  const projectCount = useMemo(() => new Set(visible.map((event) => event.project_id)).size, [visible]);
  const sessionCount = useMemo(() => new Set(visible.map((event) => event.session_id)).size, [visible]);
  const errorCount = useMemo(
    () => visible.filter((event) => eventSeverity(event, parseAttributes(event)) === 'error').length,
    [visible],
  );

  return (
    <Stack gap='lg'>
      <PageHeader
        eyebrow='Observe'
        title='Live stream'
        description='Every project, session, and trace merged into one local stream. New logs and traces appear automatically, with secrets already redacted before storage.'
        actions={(
          <>
            <Badge color={paused ? 'yellow' : 'teal'} variant='light' leftSection={<span className={paused ? 'status-dot' : 'live-dot'} aria-hidden='true' />}>
              {paused ? 'Paused' : 'Live'}
            </Badge>
            <Button variant='default' onClick={() => setPaused((value) => !value)}>{paused ? 'Resume stream' : 'Pause stream'}</Button>
            <Button variant='light' leftSection={<IconRefresh size={15} />} loading={refreshing} onClick={() => void load(false)}>Refresh now</Button>
          </>
        )}
      />

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'>
        <MetricCard label='Events in stream' value={visible.length} detail={`Latest ${STREAM_LIMIT} merged events`} icon={<IconActivity size={19} />} />
        <MetricCard label='Projects represented' value={projectCount} detail='Across the visible stream' icon={<IconDatabase size={19} />} tone='teal' />
        <MetricCard label='Sessions represented' value={sessionCount} detail='Coding-agent and service sessions' icon={<IconHistory size={19} />} tone='amber' />
        <MetricCard label='Errors in stream' value={errorCount} detail={errorCount > 0 ? 'Failed tools, commands, or exceptions' : 'No visible failures'} icon={<IconAlertTriangle size={19} />} tone={errorCount > 0 ? 'red' : 'teal'} />
      </SimpleGrid>

      <Paper withBorder p='sm' className='toolbar-card'>
        <Stack gap='sm'>
          <Group justify='space-between' wrap='wrap'>
            <Group gap='xs' wrap='wrap' flex={1}>
              <TextInput
                aria-label='Search live events'
                placeholder='Search message, command, file, project, trace…'
                leftSection={<IconSearch size={15} />}
                rightSection={search ? <ActionIcon variant='subtle' color='gray' aria-label='Clear search' onClick={() => setSearch('')}><IconX size={14} /></ActionIcon> : undefined}
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                flex={1}
                maw={480}
                miw={240}
              />
              <Select
                aria-label='Filter live stream by project'
                placeholder='All projects'
                data={projects.map((project) => ({ value: project.id, label: project.name }))}
                value={projectId}
                onChange={setProjectId}
                clearable
                searchable
                w={220}
              />
            </Group>
            <Text size='xs' c='dimmed' aria-live='polite' aria-atomic='true'>
              {paused ? 'Stream paused' : `Polling every ${LIVE_POLL_MS / 1000}s`}
              {lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString()}` : ''}
              {newIds.size > 0 ? ` · ${newIds.size} new` : ''}
            </Text>
          </Group>
          <div className='live-filter-scroll'>
            <SegmentedControl
              aria-label='Filter live stream by category'
              size='sm'
              value={category}
              onChange={(value) => setCategory(value as Category)}
              data={[
                { label: 'All', value: 'all' },
                { label: 'Errors', value: 'errors' },
                { label: 'LLM', value: 'llm' },
                { label: 'Tools', value: 'tools' },
                { label: 'Files', value: 'files' },
                { label: 'Commands', value: 'commands' },
                { label: 'Lifecycle', value: 'lifecycle' },
              ]}
            />
          </div>
        </Stack>
      </Paper>

      {error && (
        <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Live stream interrupted'>
          <Stack gap='sm'>
            <Text size='sm'>{error}</Text>
            <Group><Button size='xs' color='red' variant='light' onClick={() => void load(false)}>Retry</Button></Group>
          </Stack>
        </Alert>
      )}

      <Group justify='space-between' wrap='wrap'>
        <Title order={2} style={{ fontSize: 20 }}>Merged logs & traces</Title>
        <Text size='xs' c='dimmed'>{visible.length} shown · newest ingested first</Text>
      </Group>

      {loading && events.length === 0 ? (
        <Paper withBorder p='lg' className='surface-card' role='status' aria-label='Loading live stream' aria-busy='true'>
          <Stack gap='sm'><Skeleton height={76} /><Skeleton height={76} /><Skeleton height={76} /></Stack>
        </Paper>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconActivity size={22} />}
          title='No live events yet'
          description='Start the live demo or send an event to POST /v1/events. This page polls the local core every two seconds and merges every project into one stream.'
        />
      ) : (
        <Stack gap='xs' role='log' aria-label='Merged live event stream'>
          {visible.map((event) => {
            const attrs = parseAttributes(event);
            const categoryName = eventCategory(event);
            const severity = eventSeverity(event, attrs);
            const color = severityColor(severity);
            const meta = [attrs.service, attrs.source, attrs.agent_name, attrs.tool_name, attrs.model, attrs.logger, attrs.level]
              .filter((value, index, values) => Boolean(value) && values.indexOf(value) === index)
              .join(' · ');
            const chips = Object.entries(attrs)
              .filter(([key]) => !['message', 'error_message', 'command', 'file_path', 'task', 'service', 'source', 'agent_name', 'tool_name', 'model', 'logger', 'level', 'duration_ms', 'exit_code'].includes(key))
              .slice(0, 6);
            const duration = attrs.duration_ms ? Number(attrs.duration_ms) : Number.NaN;
            return (
              <Paper
                key={event.id}
                component='article'
                withBorder
                p='md'
                className={`surface-card live-event${newIds.has(event.id) ? ' live-event-new' : ''}`}
                data-severity={severity}
              >
                <Group align='flex-start' wrap='wrap' gap='md'>
                  <ThemeIcon size={38} radius='md' variant='light' color={color} aria-hidden='true'>
                    {severity === 'success' ? <IconCheck size={18} /> : categoryIcon(categoryName)}
                  </ThemeIcon>
                  <Stack gap={6} flex={1} miw={240}>
                    <Group gap='xs' wrap='wrap'>
                      <Badge color={color} variant='light'>{event.event_type}</Badge>
                      <Badge color='gray' variant='light'>{event.project_id}</Badge>
                      {newIds.has(event.id) && <Badge color='teal' variant='filled'>New</Badge>}
                      {attrs.exit_code && <Badge color={attrs.exit_code === '0' ? 'teal' : 'red'} variant='light'>exit {attrs.exit_code}</Badge>}
                      {Number.isFinite(duration) && <Badge color='gray' variant='outline'>{formatDurationMs(duration)}</Badge>}
                    </Group>
                    <Text fw={650} lh={1.45}>{eventMessage(event, attrs)}</Text>
                    {meta && <Text size='xs' c='dimmed'>{meta}</Text>}
                    <Text size='xs' c='dimmed' ff='monospace' truncate title={`${event.session_id} · ${event.trace_id} · ${event.span_id}`}>
                      {event.session_id} · {event.trace_id} · {event.span_id}
                    </Text>
                    {chips.length > 0 && (
                      <Group gap={6} wrap='wrap'>
                        {chips.map(([key, value]) => (
                          <Badge key={key} className='attribute-chip' variant='outline' color={value === '[REDACTED]' ? 'red' : 'gray'} title={`${key}=${value}`}>
                            {key}={value}
                          </Badge>
                        ))}
                      </Group>
                    )}
                  </Stack>
                  <Stack gap={6} align='flex-end' miw={150}>
                    <Text size='xs' c='dimmed' title={`Event ${event.timestamp} · Ingested ${event.ingested_at}`}>
                      {formatDateTime(event.timestamp)}
                    </Text>
                    <Button size='xs' variant='light' rightSection={<IconArrowRight size={14} />} onClick={() => onSelectTrace(event.trace_id)}>
                      Inspect trace
                    </Button>
                  </Stack>
                </Group>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Stack>
  );
}
