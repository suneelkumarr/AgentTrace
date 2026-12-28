import { Alert, Badge, Button, Grid, Group, Skeleton, Stack, Text, Title } from '@mantine/core';
import { IconArrowLeft, IconDownload } from '@tabler/icons-react';
import { useEffect, useMemo, useState } from 'react';
import { SpanInspector } from '../components/SpanInspector';
import { SpanWaterfall } from '../components/SpanWaterfall';
import { fetchTraceDetail, getExportTraceUrl } from '../services/api';
import { buildSpanTreeRows } from '../services/spanTree';
import type { TraceDetail } from '../types/trace';

interface TraceDetailPageProps {
  traceId: string;
  onBack: () => void;
}

export function TraceDetailPage({ traceId, onBack }: TraceDetailPageProps) {
  const [detail, setDetail] = useState<TraceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSpanId, setSelectedSpanId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTraceDetail(traceId)
      .then((data) => {
        if (cancelled) return;
        setDetail(data);
        setSelectedSpanId(data.spans[0]?.id ?? null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load trace details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [traceId]);

  const rows = useMemo(() => {
    if (!detail) return [];
    return buildSpanTreeRows(detail.spans, detail.events);
  }, [detail]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.span.id === selectedSpanId) ?? null,
    [rows, selectedSpanId],
  );

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Group gap="xs">
          <Button
            variant="subtle"
            size="xs"
            leftSection={<IconArrowLeft size={14} />}
            onClick={onBack}
          >
            Back
          </Button>
          <Title order={3} ff="monospace">
            {traceId}
          </Title>
          {detail && (
            <Badge color={detail.trace.status === 'error' ? 'red' : 'teal'}>
              {detail.trace.status}
            </Badge>
          )}
        </Group>
        <Group gap="xs">
          {detail && (
            <Text size="xs" c="dimmed" ff="monospace">
              Session: {detail.trace.session_id} · Started: {detail.trace.started_at}
            </Text>
          )}
          <Button
            component="a"
            href={getExportTraceUrl(traceId)}
            download={`trace-${traceId}.json`}
            size="xs"
            variant="light"
            leftSection={<IconDownload size={14} />}
          >
            Export JSON
          </Button>
        </Group>
      </Group>

      {error && (
        <Alert color="red" title="Failed to load trace">
          {error}
        </Alert>
      )}

      {loading ? (
        <Stack gap="xs">
          <Skeleton height={48} />
          <Skeleton height={48} />
        </Stack>
      ) : (
        <Grid gutter="md">
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Stack gap="xs">
              <Title order={5}>Span Waterfall ({rows.length})</Title>
              <SpanWaterfall
                rows={rows}
                selectedSpanId={selectedSpanId}
                onSelectSpan={setSelectedSpanId}
              />
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 5 }}>
            <SpanInspector row={selectedRow} />
          </Grid.Col>
        </Grid>
      )}
    </Stack>
  );
}
