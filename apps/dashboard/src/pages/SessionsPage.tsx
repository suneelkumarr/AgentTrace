import { Alert, Badge, Button, Group, Skeleton, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useState } from 'react';
import type { SessionSummary } from '../types/trace';

interface SessionsPageProps {
  sessions: SessionSummary[];
  loading: boolean;
  error: string | null;
  onSelectSession: (sessionId: string) => void;
}

export function SessionsPage({
  sessions,
  loading,
  error,
  onSelectSession,
}: SessionsPageProps) {
  const [search, setSearch] = useState('');

  const filtered = sessions.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.id.toLowerCase().includes(q) ||
      s.project_id.toLowerCase().includes(q) ||
      s.status.toLowerCase().includes(q)
    );
  });

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Title order={3}>Sessions Explorer</Title>
        <TextInput
          placeholder="Filter by session, project, or status..."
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
      ) : filtered.length === 0 ? (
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
            {filtered.map((s) => (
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
    </Stack>
  );
}
