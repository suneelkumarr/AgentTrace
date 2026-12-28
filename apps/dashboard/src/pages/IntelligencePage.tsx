import { Alert, Badge, Group, Paper, Progress, SimpleGrid, Skeleton, Stack, Table, Text, Title } from '@mantine/core';
import { IconActivity, IconAlertTriangle, IconBrain, IconClock, IconGauge, IconTerminal2 } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { SessionPicker } from '../components/SessionPicker';
import { EmptyState, formatDurationMs, formatNumber, MetricCard, PageHeader } from '../components/ui';
import { fetchSessionIntelligence } from '../services/api';
import type { SessionIntelligence } from '../types/trace';

export function IntelligencePage() {
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [intel, setIntel] = useState<SessionIntelligence | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedSession) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSessionIntelligence(selectedSession)
      .then((data) => { if (!cancelled) setIntel(data); })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load session intelligence'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [selectedSession]);

  const maxRepeated = Math.max(...(intel?.anomalies.repeated_commands.map((item) => item.count) ?? [1]), 1);
  const maxFailure = Math.max(...(intel?.anomalies.failure_categories.map((item) => item.count) ?? [1]), 1);

  return (
    <Stack gap='lg'>
      <PageHeader eyebrow='Investigate' title='Session intelligence' description='Detect repeated commands, categorize failures, and review observed latency for one local session.' />
      <Paper withBorder p='md' className='toolbar-card'>
        <Group justify='space-between' align='flex-end' wrap='wrap'>
          <SessionPicker value={selectedSession} onChange={setSelectedSession} label='Session to analyze' placeholder='Search and select session' autoSelectFirst width={460} />
          <Text size='xs' c='dimmed' maw={360}>Analysis runs against redacted events already stored in local SQLite.</Text>
        </Group>
      </Paper>
      {error && <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Intelligence query failed'>{error}</Alert>}
      {!selectedSession ? (
        <EmptyState icon={<IconBrain size={22} />} title='No session available' description='Import a coding-agent session to inspect repeated commands, failure categories, and latency.' />
      ) : loading ? (
        <Stack gap='md' role='status' aria-label='Loading session intelligence' aria-busy='true'><SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'><Skeleton height={118} /><Skeleton height={118} /><Skeleton height={118} /><Skeleton height={118} /></SimpleGrid><Skeleton height={260} /></Stack>
      ) : intel ? (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'>
            <MetricCard label='Total events' value={formatNumber(intel.anomalies.total_events)} detail='Events in selected session' icon={<IconActivity size={19} />} />
            <MetricCard label='Errors' value={formatNumber(intel.anomalies.error_count)} detail={intel.anomalies.error_count > 0 ? 'Failure signals detected' : 'No failure signals detected'} icon={<IconAlertTriangle size={19} />} tone={intel.anomalies.error_count > 0 ? 'red' : 'teal'} />
            <MetricCard label='Average duration' value={intel.latency.timed_events > 0 ? formatDurationMs(intel.latency.avg_duration_ms) : 'Unavailable'} detail={`${formatNumber(intel.latency.timed_events)} timed events observed`} icon={<IconGauge size={19} />} tone='amber' />
            <MetricCard label='Maximum duration' value={intel.latency.timed_events > 0 ? formatDurationMs(intel.latency.max_duration_ms) : 'Unavailable'} detail={`Total observed ${formatDurationMs(intel.latency.total_duration_ms)}`} icon={<IconClock size={19} />} tone='violet' />
          </SimpleGrid>
          <Paper withBorder p='lg' className='surface-card'>
            <Group justify='space-between' mb='md'>
              <Stack gap={2}><Title order={2} style={{ fontSize: 20 }}>Repeated commands</Title><Text size='xs' c='dimmed'>Possible retry loops or repeated verification steps.</Text></Stack>
              <Badge variant='light' color='yellow' leftSection={<IconTerminal2 size={12} />}>{intel.anomalies.repeated_commands.length} patterns</Badge>
            </Group>
            {intel.anomalies.repeated_commands.length === 0 ? (
              <Text size='sm' c='dimmed'>No repeated commands detected in this session.</Text>
            ) : (
              <Table.ScrollContainer minWidth={680}>
                <Table className='data-table' verticalSpacing='sm' horizontalSpacing='md'>
                  <Table.Caption className='sr-only'>Repeated commands in the selected session</Table.Caption>
                  <Table.Thead><Table.Tr><Table.Th>Command</Table.Th><Table.Th w={220}>Relative frequency</Table.Th><Table.Th ta='right'>Count</Table.Th></Table.Tr></Table.Thead>
                  <Table.Tbody>
                    {intel.anomalies.repeated_commands.map((item) => (
                      <Table.Tr key={item.command}>
                        <Table.Td><Text ff='monospace' size='sm' truncate title={item.command}>{item.command}</Text></Table.Td>
                        <Table.Td><Progress value={(item.count / maxRepeated) * 100} color='yellow' size='sm' radius='xl' aria-label={`${item.command}: ${item.count} occurrences`} /></Table.Td>
                        <Table.Td ta='right'><Badge color='yellow' variant='light'>{item.count}×</Badge></Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Paper>
          <Paper withBorder p='lg' className='surface-card'>
            <Group justify='space-between' mb='md'>
              <Stack gap={2}><Title order={2} style={{ fontSize: 20 }}>Failure categories</Title><Text size='xs' c='dimmed'>Grouped failure signals recorded during the session.</Text></Stack>
              <Badge variant='light' color={intel.anomalies.failure_categories.length > 0 ? 'red' : 'teal'}>{intel.anomalies.failure_categories.length} categories</Badge>
            </Group>
            {intel.anomalies.failure_categories.length === 0 ? (
              <Text size='sm' c='dimmed'>No failures recorded in this session.</Text>
            ) : (
              <Stack gap='md'>
                {intel.anomalies.failure_categories.map((item) => (
                  <Stack key={item.category} gap={6}>
                    <Group justify='space-between'><Text size='sm' fw={650}>{item.category}</Text><Badge color='red' variant='light'>{item.count}</Badge></Group>
                    <Progress value={(item.count / maxFailure) * 100} color='red' size='sm' radius='xl' aria-label={`${item.category}: ${item.count} failures`} />
                  </Stack>
                ))}
              </Stack>
            )}
          </Paper>
        </>
      ) : null}
    </Stack>
  );
}
