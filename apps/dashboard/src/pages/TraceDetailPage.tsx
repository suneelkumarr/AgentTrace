import { Alert, Button, Grid, Group, Paper, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import { IconActivity, IconAlertTriangle, IconArrowLeft, IconClock, IconDownload, IconRefresh, IconStack2 } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { ExecutionReplay } from '../components/ExecutionReplay';
import { SpanInspector } from '../components/SpanInspector';
import { SpanWaterfall } from '../components/SpanWaterfall';
import { formatDateTime, formatNumber, IdText, MetricCard, PageHeader, StatusBadge } from '../components/ui';
import { fetchTraceDetail, getExportTraceUrl } from '../services/api';
import { buildReplaySteps, type ReplayStep } from '../services/replay';
import { buildSpanTreeRows } from '../services/spanTree';
import type { TraceDetail } from '../types/trace';

interface TraceDetailPageProps { traceId: string; onBack: () => void; liveVersion?: number; }

export function TraceDetailPage({ traceId, onBack, liveVersion = 0 }: TraceDetailPageProps) {
  const [detail, setDetail] = useState<TraceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);
  const [replayStep, setReplayStep] = useState<ReplayStep | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTraceDetail(traceId)
      .then((data) => {
        if (cancelled) return;
        setDetail(data);
        setSelectedSpanId((current) => current && data.spans.some((span) => span.id === current) ? current : data.spans[0]?.id ?? null);
      })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load trace details'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [traceId, refreshKey, liveVersion]);

  const rows = useMemo(() => detail ? buildSpanTreeRows(detail.spans, detail.events) : [], [detail]);
  const replaySteps = useMemo(() => detail ? buildReplaySteps(detail.events) : [], [detail]);
  const spanIds = useMemo(() => new Set(detail?.spans.map((span) => span.id) ?? []), [detail]);
  const replaySpanIds = useMemo(
    () => replayStep ? new Set(replaySteps.slice(0, replayStep.index + 1).map((step) => step.spanId)) : null,
    [replayStep, replaySteps],
  );
  const selectedRow = useMemo(() => rows.find((row) => row.span.id === selectedSpanId) ?? null, [rows, selectedSpanId]);
  const errorSignals = detail ? detail.spans.filter((span) => span.status === 'error').length + detail.events.filter((event) => event.event_type.includes('failed') || event.event_type === 'exception.raised').length : 0;

  return (
    <Stack gap='lg'>
      <Stack gap='sm'>
        <Group><Button variant='subtle' size='xs' leftSection={<IconArrowLeft size={14} />} onClick={onBack}>Back to traces</Button></Group>
        <PageHeader
          eyebrow='Trace detail'
          title='Execution waterfall'
          description='Replay execution chronologically, inspect parent-child spans and attached events, and review the redacted attributes stored locally.'
          actions={(
            <>
              <Button variant='default' leftSection={<IconRefresh size={15} />} loading={loading} onClick={() => setRefreshKey((key) => key + 1)}>Refresh</Button>
              <Button component='a' href={getExportTraceUrl(traceId)} download={`trace-${traceId}.json`} variant='light' leftSection={<IconDownload size={15} />}>Export JSON</Button>
            </>
          )}
        />
        <Paper withBorder p='md' className='surface-card'>
          <Group justify='space-between' wrap='wrap' gap='md'>
            <Stack gap={3} miw={0}>
              <Text size='xs' c='dimmed' tt='uppercase' fw={700}>Trace ID</Text>
              <IdText value={traceId} maxWidth={620} />
            </Stack>
            {detail && (
              <Group gap='lg' wrap='wrap'>
                <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Status</Text><StatusBadge status={detail.trace.status} /></Stack>
                <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Session</Text><IdText value={detail.trace.session_id} maxWidth={340} /></Stack>
                <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Started</Text><Text size='sm' title={detail.trace.started_at}>{formatDateTime(detail.trace.started_at)}</Text></Stack>
              </Group>
            )}
          </Group>
        </Paper>
      </Stack>

      {error && (
        <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Failed to load trace'>
          <Stack gap='sm'><Text size='sm'>{error}</Text><Group><Button size='xs' color='red' variant='light' onClick={() => setRefreshKey((key) => key + 1)}>Retry</Button></Group></Stack>
        </Alert>
      )}

      {loading && !detail ? (
        <Stack gap='md' role='status' aria-label='Loading trace detail' aria-busy='true'><SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'><Skeleton height={118} /><Skeleton height={118} /><Skeleton height={118} /><Skeleton height={118} /></SimpleGrid><Skeleton height={360} /></Stack>
      ) : detail ? (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'>
            <MetricCard label='Spans' value={formatNumber(detail.spans.length)} detail='Parent-child execution nodes' icon={<IconStack2 size={19} />} tone='violet' />
            <MetricCard label='Events' value={formatNumber(detail.events.length)} detail='Validated records in this trace' icon={<IconActivity size={19} />} />
            <MetricCard label='Error signals' value={formatNumber(errorSignals)} detail={errorSignals > 0 ? 'Failed spans or exception events' : 'No failure signals detected'} icon={<IconAlertTriangle size={19} />} tone={errorSignals > 0 ? 'red' : 'teal'} />
            <MetricCard label='Started' value={<Text size='lg' fw={760}>{formatDateTime(detail.trace.started_at)}</Text>} detail='Stored timestamp in UTC' icon={<IconClock size={19} />} tone='amber' />
          </SimpleGrid>
          <ExecutionReplay
            key={traceId}
            steps={replaySteps}
            spanIds={spanIds}
            onStepChange={setReplayStep}
            onSelectSpan={setSelectedSpanId}
          />
          <Grid gutter='md' align='flex-start'>
            <Grid.Col span={{ base: 12, lg: 7 }}>
              <Stack gap='sm'>
                <Group justify='space-between'><Title order={2} style={{ fontSize: 20 }}>Span waterfall</Title><Text size='xs' c='dimmed'>{rows.length} spans · select one to inspect · use ↑ ↓ keys</Text></Group>
                <SpanWaterfall
                  rows={rows}
                  selectedSpanId={selectedSpanId}
                  onSelectSpan={setSelectedSpanId}
                  replaySpanIds={replaySpanIds}
                  currentReplaySpanId={replayStep?.spanId ?? null}
                />
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, lg: 5 }}><SpanInspector row={selectedRow} /></Grid.Col>
          </Grid>
        </>
      ) : null}
    </Stack>
  );
}
