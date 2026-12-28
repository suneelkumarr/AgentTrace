import {
  Alert,
  Badge,
  Button,
  Group,
  SegmentedControl,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconSearch } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { fetchTraces } from '../services/api';
import type { TraceSummary } from '../types/trace';

const PAGE_SIZE = 20;

interface TracesPageProps {
  title: string;
  initialTraces: TraceSummary[];
  sessionFilter: string | null;
  forcedStatus?: string;
  onClearSessionFilter: () => void;
  onSelectTrace: (traceId: string) => void;
}

export function TracesPage({
  title,
  initialTraces,
  sessionFilter,
  forcedStatus,
  onClearSessionFilter,
  onSelectTrace,
}: TracesPageProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [statusFilter, setStatusFilter] = useState(forcedStatus ?? 'all');
  const [page, setPage] = useState(0);
  const [traces, setTraces] = useState<TraceSummary[]>(initialTraces);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveStatus = forcedStatus ?? (statusFilter === 'all' ? undefined : statusFilter);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, sessionFilter, effectiveStatus]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTraces({
      session_id: sessionFilter ?? undefined,
      status: effectiveStatus,
      q: debouncedSearch.trim() || undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    })
      .then((rows) => {
        if (!cancelled) setTraces(rows);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load traces');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionFilter, effectiveStatus, debouncedSearch, page]);

  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="wrap">
        <Group gap="xs">
          <Title order={3}>{title}</Title>
          {sessionFilter && (
            <Badge
              variant="light"
              rightSection={
                <Button size="compact-xs" variant="transparent" onClick={onClearSessionFilter}>
                  ×
                </Button>
              }
            >
              session: {sessionFilter}
            </Badge>
          )}
        </Group>

        <Group gap="xs">
          {!forcedStatus && (
            <SegmentedControl
              size="xs"
              value={statusFilter}
              onChange={setStatusFilter}
              data={[
                { label: 'All', value: 'all' },
                { label: 'OK', value: 'ok' },
                { label: 'Error', value: 'error' },
              ]}
            />
          )}
          <TextInput
            placeholder="Search trace or session (server)..."
            leftSection={<IconSearch size={14} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={260}
          />
        </Group>
      </Group>

      {error && (
        <Alert color="red" title="Failed to load traces">
          {error}
        </Alert>
      )}

      {loading ? (
        <Stack gap="xs">
          <Skeleton height={36} />
          <Skeleton height={36} />
          <Skeleton height={36} />
        </Stack>
      ) : traces.length === 0 ? (
        <Text c="dimmed" size="sm">
          No matching traces found.
        </Text>
      ) : (
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Trace ID</Table.Th>
              <Table.Th>Session ID</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Started At (UTC)</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {traces.map((t) => (
              <Table.Tr key={t.id}>
                <Table.Td ff="monospace">{t.id}</Table.Td>
                <Table.Td ff="monospace">{t.session_id}</Table.Td>
                <Table.Td>
                  <Badge color={t.status === 'error' ? 'red' : 'teal'} variant="light">
                    {t.status}
                  </Badge>
                </Table.Td>
                <Table.Td ff="monospace">{t.started_at}</Table.Td>
                <Table.Td>
                  <Button size="xs" variant="light" onClick={() => onSelectTrace(t.id)}>
                    Inspect Trace
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          Page {page + 1} · Showing {traces.length} items
        </Text>
        <Group gap="xs">
          <Button size="xs" variant="default" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button
            size="xs"
            variant="default"
            disabled={traces.length < PAGE_SIZE}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}
