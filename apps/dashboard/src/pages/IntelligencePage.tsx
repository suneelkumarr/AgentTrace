import { Alert, Badge, Card, Group, Select, SimpleGrid, Skeleton, Stack, Table, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import { fetchSessionIntelligence } from '../services/api';
import type { SessionIntelligence, SessionSummary } from '../types/trace';

interface IntelligencePageProps {
  sessions: SessionSummary[];
}

export function IntelligencePage({ sessions }: IntelligencePageProps) {
  const [selectedSession, setSelectedSession] = useState<string | null>(
    sessions[0]?.id ?? null,
  );
  const [intel, setIntel] = useState<SessionIntelligence | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedSession && sessions[0]?.id) {
      setSelectedSession(sessions[0].id);
    }
  }, [sessions, selectedSession]);

  useEffect(() => {
    if (!selectedSession) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSessionIntelligence(selectedSession)
      .then((data) => {
        if (!cancelled) setIntel(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load session intelligence');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSession]);

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Title order={3}>Session Intelligence</Title>
        <Select
          placeholder="Select session"
          data={sessions.map((s) => ({ value: s.id, label: `${s.id} (${s.project_id})` }))}
          value={selectedSession}
          onChange={setSelectedSession}
          w={320}
        />
      </Group>

      {error && (
        <Alert color="red" title="Intelligence query failed">
          {error}
        </Alert>
      )}

      {!selectedSession ? (
        <Text c="dimmed" size="sm">
          Import a session to inspect repeated commands, failure categories, and latency.
        </Text>
      ) : loading ? (
        <Stack gap="xs">
          <Skeleton height={80} />
          <Skeleton height={120} />
        </Stack>
      ) : intel ? (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
            <Card withBorder p="md">
              <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                Total Events
              </Text>
              <Text size="xl" fw={700} mt="xs">
                {intel.anomalies.total_events}
              </Text>
            </Card>
            <Card withBorder p="md">
              <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                Errors
              </Text>
              <Text size="xl" fw={700} mt="xs" c={intel.anomalies.error_count > 0 ? 'red' : undefined}>
                {intel.anomalies.error_count}
              </Text>
            </Card>
            <Card withBorder p="md">
              <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                Avg Duration (Observed)
              </Text>
              <Text size="xl" fw={700} mt="xs">
                {intel.latency.timed_events > 0 ? `${intel.latency.avg_duration_ms} ms` : 'Unavailable'}
              </Text>
            </Card>
            <Card withBorder p="md">
              <Text size="xs" tt="uppercase" fw={700} c="dimmed">
                Max Duration (Observed)
              </Text>
              <Text size="xl" fw={700} mt="xs">
                {intel.latency.timed_events > 0 ? `${intel.latency.max_duration_ms} ms` : 'Unavailable'}
              </Text>
            </Card>
          </SimpleGrid>

          <Card withBorder p="md">
            <Title order={5} mb="xs">
              Repeated Commands (Possible Repetition)
            </Title>
            {intel.anomalies.repeated_commands.length === 0 ? (
              <Text size="sm" c="dimmed">
                No repeated commands detected in this session.
              </Text>
            ) : (
              <Table withTableBorder>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Command</Table.Th>
                    <Table.Th>Count</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {intel.anomalies.repeated_commands.map((rc) => (
                    <Table.Tr key={rc.command}>
                      <Table.Td ff="monospace">{rc.command}</Table.Td>
                      <Table.Td>
                        <Badge color="yellow" variant="light">
                          {rc.count}×
                        </Badge>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Card>

          <Card withBorder p="md">
            <Title order={5} mb="xs">
              Failure Categories
            </Title>
            {intel.anomalies.failure_categories.length === 0 ? (
              <Text size="sm" c="dimmed">
                No failures recorded in this session.
              </Text>
            ) : (
              <Group gap="xs">
                {intel.anomalies.failure_categories.map((fc) => (
                  <Badge key={fc.category} color="red" variant="light">
                    {fc.category}: {fc.count}
                  </Badge>
                ))}
              </Group>
            )}
          </Card>
        </>
      ) : null}
    </Stack>
  );
}
