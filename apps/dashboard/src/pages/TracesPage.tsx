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
import { IconSearch } from '@tabler/icons-react';
import { useState } from 'react';
import type { TraceSummary } from '../types/trace';

interface TracesPageProps {
  title: string;
  traces: TraceSummary[];
  loading: boolean;
  error: string | null;
  sessionFilter: string | null;
  onClearSessionFilter: () => void;
  onSelectTrace: (traceId: string) => void;
}

export function TracesPage({
  title,
  traces,
  loading,
  error,
  sessionFilter,
  onClearSessionFilter,
  onSelectTrace,
}: TracesPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = traces.filter((t) => {
    if (sessionFilter && t.session_id !== sessionFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.id.toLowerCase().includes(q) ||
      t.session_id.toLowerCase().includes(q)
    );
  });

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
          <TextInput
            placeholder="Search trace or session ID..."
            leftSection={<IconSearch size={14} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={240}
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
      ) : filtered.length === 0 ? (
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
            {filtered.map((t) => (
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
    </Stack>
  );
}
