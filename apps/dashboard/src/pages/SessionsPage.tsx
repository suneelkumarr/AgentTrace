import { Alert, Badge, Button, Group, Skeleton, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconSearch } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { fetchSessions } from '../services/api';
import type { SessionSummary } from '../types/trace';

const PAGE_SIZE = 20;

interface SessionsPageProps {
  initialSessions: SessionSummary[];
  projectFilter: string | null;
  onClearProjectFilter: () => void;
  onSelectSession: (sessionId: string) => void;
}

export function SessionsPage({
  initialSessions,
  projectFilter,
  onClearProjectFilter,
  onSelectSession,
}: SessionsPageProps) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [page, setPage] = useState(0);
  const [sessions, setSessions] = useState<SessionSummary[]>(initialSessions);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, projectFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSessions({
      project_id: projectFilter ?? undefined,
      q: debouncedSearch.trim() || undefined,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    })
      .then((rows) => {
        if (!cancelled) setSessions(rows);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load sessions');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectFilter, debouncedSearch, page]);

  return (
    <Stack gap="md">
      <Group justify="space-between" wrap="wrap">
        <Group gap="xs">
          <Title order={3}>Sessions Explorer</Title>
          {projectFilter && (
            <Badge
              variant="light"
              rightSection={
                <Button size="compact-xs" variant="transparent" onClick={onClearProjectFilter}>
                  ×
                </Button>
              }
            >
              project: {projectFilter}
            </Badge>
          )}
        </Group>
        <TextInput
          placeholder="Search session or project (server)..."
          leftSection={<IconSearch size={14} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          w={280}
        />
      </Group>

      {error && (
        <Alert color="red" title="Failed to load sessions">
          {error}
        </Alert>
      )}

      {loading ? (
        <Stack gap="xs">
          <Skeleton height={36} />
          <Skeleton height={36} />
          <Skeleton height={36} />
        </Stack>
      ) : sessions.length === 0 ? (
        <Text c="dimmed" size="sm">
          No sessions found. Import a JSONL session via CLI or POST /v1/events/jsonl.
        </Text>
      ) : (
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Session ID</Table.Th>
              <Table.Th>Project</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Started At (UTC)</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {sessions.map((s) => (
              <Table.Tr key={s.id}>
                <Table.Td ff="monospace">{s.id}</Table.Td>
                <Table.Td>{s.project_id}</Table.Td>
                <Table.Td>
                  <Badge color={s.status === 'completed' ? 'teal' : 'blue'} variant="light">
                    {s.status}
                  </Badge>
                </Table.Td>
                <Table.Td ff="monospace">{s.started_at}</Table.Td>
                <Table.Td>
                  <Button size="xs" variant="subtle" onClick={() => onSelectSession(s.id)}>
                    View Traces
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Group justify="space-between">
        <Text size="xs" c="dimmed">
          Page {page + 1} · Showing {sessions.length} items
        </Text>
        <Group gap="xs">
          <Button size="xs" variant="default" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <Button
            size="xs"
            variant="default"
            disabled={sessions.length < PAGE_SIZE}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </Group>
      </Group>
    </Stack>
  );
}
