import { ActionIcon, Alert, Badge, Button, Group, Paper, Skeleton, Stack, Table, Text, TextInput } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconAlertTriangle, IconArrowRight, IconHistory, IconSearch, IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState, FilterChip, formatDateTime, IdText, PageHeader, PaginationControls, StatusBadge } from '../components/ui';
import { fetchSessions } from '../services/api';
import type { SessionSummary } from '../types/trace';

const PAGE_SIZE = 20;

interface SessionsPageProps {
  projectFilter: string | null;
  onClearProjectFilter: () => void;
  onSelectSession: (sessionId: string) => void;
  liveVersion?: number;
}

export function SessionsPage({ projectFilter, onClearProjectFilter, onSelectSession, liveVersion = 0 }: SessionsPageProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [page, setPage] = useState(0);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const hasLoadedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setPage(0); }, [debouncedSearch, projectFilter]);
  useEffect(() => {
    let cancelled = false;
    setLoading(!hasLoadedRef.current);
    setError(null);
    fetchSessions({ project_id: projectFilter ?? undefined, q: debouncedSearch.trim() || undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE })
      .then((rows) => { if (!cancelled) { setSessions(rows); hasLoadedRef.current = true; } })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load sessions'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [projectFilter, debouncedSearch, page, liveVersion]);

  return (
    <Stack gap='lg'>
      <PageHeader eyebrow='Observe' title='Sessions' description='Coding-agent sessions captured locally, newest first. Open a session to inspect its traces.' />
      <Paper withBorder p='sm' className='toolbar-card'>
        <Group justify='space-between' wrap='wrap'>
          <Group gap='xs' wrap='wrap' flex={1}>
            <TextInput
              aria-label='Search sessions'
              placeholder='Search session or project…'
              leftSection={<IconSearch size={15} />}
              rightSection={search ? <ActionIcon variant='subtle' color='gray' aria-label='Clear search' onClick={() => setSearch('')}><IconX size={14} /></ActionIcon> : undefined}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              flex={1}
              maw={460}
              miw={240}
            />
            {projectFilter && <FilterChip label='Project' value={projectFilter} onClear={onClearProjectFilter} />}
          </Group>
          <Text size='xs' c='dimmed' aria-live='polite' aria-atomic='true'>{sessions.length} shown · server-side search</Text>
        </Group>
      </Paper>
      {error && <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Failed to load sessions'>{error}</Alert>}
      {loading ? (
        <Paper withBorder p='lg' className='surface-card' role='status' aria-label='Loading sessions' aria-busy='true'><Stack gap='sm'><Skeleton height={42} /><Skeleton height={42} /><Skeleton height={42} /></Stack></Paper>
      ) : sessions.length === 0 ? (
        <EmptyState icon={<IconHistory size={22} />} title='No sessions found' description='Import a JSONL session through the CLI or POST /v1/events/jsonl, or adjust the current search and filters.' />
      ) : (
        <Paper withBorder p={0} className='surface-card' style={{ overflow: 'hidden' }}>
          <Table.ScrollContainer minWidth={900}>
            <Table className='data-table' highlightOnHover verticalSpacing='sm' horizontalSpacing='lg'>
              <Table.Caption className='sr-only'>Coding-agent sessions</Table.Caption>
              <Table.Thead><Table.Tr><Table.Th>Session ID</Table.Th><Table.Th>Project</Table.Th><Table.Th>Status</Table.Th><Table.Th>Started</Table.Th><Table.Th ta='right'>Action</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {sessions.map((session) => (
                  <Table.Tr key={session.id}>
                    <Table.Td><IdText value={session.id} maxWidth={390} /></Table.Td>
                    <Table.Td><Badge variant='light' color='gray'>{session.project_id}</Badge></Table.Td>
                    <Table.Td><StatusBadge status={session.status} /></Table.Td>
                    <Table.Td><Text size='sm' title={session.started_at}>{formatDateTime(session.started_at)}</Text></Table.Td>
                    <Table.Td ta='right'><Button size='xs' variant='light' rightSection={<IconArrowRight size={14} />} onClick={() => onSelectSession(session.id)}>View traces</Button></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}
      <PaginationControls page={page} count={sessions.length} pageSize={PAGE_SIZE} label='sessions' onPageChange={setPage} />
    </Stack>
  );
}
