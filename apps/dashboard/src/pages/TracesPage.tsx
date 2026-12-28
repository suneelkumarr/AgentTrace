import { ActionIcon, Alert, Button, Group, Paper, SegmentedControl, Skeleton, Stack, Table, Text, TextInput } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconAlertTriangle, IconArrowRight, IconSearch, IconTimeline, IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState, FilterChip, formatDateTime, IdText, PageHeader, PaginationControls, StatusBadge } from '../components/ui';
import { fetchTraces } from '../services/api';
import type { TraceSummary } from '../types/trace';

const PAGE_SIZE = 20;

interface TracesPageProps {
  title: string;
  sessionFilter: string | null;
  forcedStatus?: string;
  onClearSessionFilter: () => void;
  onSelectTrace: (traceId: string) => void;
  liveVersion?: number;
}

export function TracesPage({ title, sessionFilter, forcedStatus, onClearSessionFilter, onSelectTrace, liveVersion = 0 }: TracesPageProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [statusFilter, setStatusFilter] = useState(forcedStatus ?? 'all');
  const [page, setPage] = useState(0);
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const hasLoadedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const effectiveStatus = forcedStatus ?? (statusFilter === 'all' ? undefined : statusFilter);
  const isErrorView = forcedStatus === 'error';

  useEffect(() => { setPage(0); }, [debouncedSearch, sessionFilter, effectiveStatus]);
  useEffect(() => {
    let cancelled = false;
    setLoading(!hasLoadedRef.current);
    setError(null);
    fetchTraces({ session_id: sessionFilter ?? undefined, status: effectiveStatus, q: debouncedSearch.trim() || undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE })
      .then((rows) => { if (!cancelled) { setTraces(rows); hasLoadedRef.current = true; } })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load traces'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [sessionFilter, effectiveStatus, debouncedSearch, page, liveVersion]);

  return (
    <Stack gap='lg'>
      <PageHeader
        eyebrow='Investigate'
        title={title}
        description={isErrorView ? 'Traces containing failed tools, failed spans, or exceptions. Open one to inspect the exact execution path.' : 'Execution traces captured from local coding-agent sessions. Open one to inspect its span waterfall and events.'}
      />
      <Paper withBorder p='sm' className='toolbar-card'>
        <Group justify='space-between' wrap='wrap'>
          <Group gap='xs' wrap='wrap' flex={1}>
            {!forcedStatus && (
              <SegmentedControl
                aria-label='Filter traces by status'
                size='sm'
                value={statusFilter}
                onChange={setStatusFilter}
                data={[{ label: 'All', value: 'all' }, { label: 'OK', value: 'ok' }, { label: 'Error', value: 'error' }]}
              />
            )}
            <TextInput
              aria-label='Search traces'
              placeholder='Search trace or session…'
              leftSection={<IconSearch size={15} />}
              rightSection={search ? <ActionIcon variant='subtle' color='gray' aria-label='Clear search' onClick={() => setSearch('')}><IconX size={14} /></ActionIcon> : undefined}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              flex={1}
              maw={440}
              miw={240}
            />
            {sessionFilter && <FilterChip label='Session' value={sessionFilter} onClear={onClearSessionFilter} />}
          </Group>
          <Text size='xs' c='dimmed' aria-live='polite' aria-atomic='true'>{traces.length} shown · server-side search</Text>
        </Group>
      </Paper>
      {error && <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Failed to load traces'>{error}</Alert>}
      {loading ? (
        <Paper withBorder p='lg' className='surface-card' role='status' aria-label='Loading traces' aria-busy='true'><Stack gap='sm'><Skeleton height={42} /><Skeleton height={42} /><Skeleton height={42} /></Stack></Paper>
      ) : traces.length === 0 ? (
        <EmptyState icon={isErrorView ? <IconAlertTriangle size={22} /> : <IconTimeline size={22} />} title={isErrorView ? 'No error traces found' : 'No traces found'} description='Adjust the search or status filter, or import additional local session telemetry.' />
      ) : (
        <Paper withBorder p={0} className='surface-card' style={{ overflow: 'hidden' }}>
          <Table.ScrollContainer minWidth={980}>
            <Table className='data-table' highlightOnHover verticalSpacing='sm' horizontalSpacing='lg'>
              <Table.Caption className='sr-only'>{title}</Table.Caption>
              <Table.Thead><Table.Tr><Table.Th>Trace ID</Table.Th><Table.Th>Session ID</Table.Th><Table.Th>Status</Table.Th><Table.Th>Started</Table.Th><Table.Th ta='right'>Action</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {traces.map((trace) => (
                  <Table.Tr key={trace.id}>
                    <Table.Td><IdText value={trace.id} maxWidth={360} /></Table.Td>
                    <Table.Td><IdText value={trace.session_id} maxWidth={320} /></Table.Td>
                    <Table.Td><StatusBadge status={trace.status} /></Table.Td>
                    <Table.Td><Text size='sm' title={trace.started_at}>{formatDateTime(trace.started_at)}</Text></Table.Td>
                    <Table.Td ta='right'><Button size='xs' variant='light' rightSection={<IconArrowRight size={14} />} onClick={() => onSelectTrace(trace.id)}>Inspect</Button></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}
      <PaginationControls page={page} count={traces.length} pageSize={PAGE_SIZE} label='traces' onPageChange={setPage} />
    </Stack>
  );
}
