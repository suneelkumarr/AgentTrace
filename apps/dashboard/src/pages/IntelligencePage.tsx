import { Alert, Badge, Group, Paper, Progress, SimpleGrid, Skeleton, Stack, Table, Text, Title } from '@mantine/core';
import { IconActivity, IconAlertTriangle, IconBrain, IconClock, IconGauge, IconInfoCircle, IconShieldCheck, IconTerminal2 } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { SessionPicker } from '../components/SessionPicker';
import { EmptyState, formatDurationMs, formatNumber, MetricCard, PageHeader } from '../components/ui';
import { fetchSessionIntelligence } from '../services/api';
import type { SessionIntelligence } from '../types/trace';

function formatOptionalDuration(value: number | null): string {
  return value === null ? 'Unavailable' : formatDurationMs(value);
}

function formatPercent(value: number | null): string {
  return value === null ? 'Unavailable' : `${value.toFixed(1)}%`;
}

function confidenceColor(confidence: string): string {
  if (confidence === 'high') return 'teal';
  if (confidence === 'medium') return 'yellow';
  if (confidence === 'low') return 'red';
  return 'gray';
}

function statusColor(status: string): string {
  if (status === 'observed') return 'teal';
  if (status === 'partial') return 'yellow';
  return 'gray';
}

function humanize(value: string): string {
  return value.replaceAll('_', ' ');
}

function provenanceLabel(ids: string[]): string {
  if (ids.length === 0) return 'No source events';
  const shown = ids.slice(0, 3).join(', ');
  return ids.length > 3 ? `${shown} +${ids.length - 3} more` : shown;
}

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
  const needsCaution = intel !== null && (
    intel.anomalies.confidence === 'low'
    || intel.anomalies.confidence === 'unavailable'
    || intel.anomalies.unknown_outcome_operations > 0
    || intel.anomalies.malformed_attribute_events > 0
    || intel.latency.status !== 'observed'
  );

  return (
    <Stack gap='lg'>
      <PageHeader eyebrow='Investigate' title='Session intelligence' description='Detect repeated commands, categorize distinct failed operations, and review observed latency with explicit confidence and provenance.' />
      <Paper withBorder p='md' className='toolbar-card'>
        <Group justify='space-between' align='flex-end' wrap='wrap'>
          <SessionPicker value={selectedSession} onChange={setSelectedSession} label='Session to analyze' placeholder='Search and select session' autoSelectFirst width={460} />
          <Text size='xs' c='dimmed' maw={360}>Analysis runs against redacted events already stored in local SQLite. Unknown outcomes are never counted as success.</Text>
        </Group>
      </Paper>
      {error && <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Intelligence query failed'>{error}</Alert>}
      {!selectedSession ? (
        <EmptyState icon={<IconBrain size={22} />} title='No session available' description='Import a coding-agent session to inspect repeated commands, failure categories, confidence, and latency.' />
      ) : loading ? (
        <Stack gap='md' role='status' aria-label='Loading session intelligence' aria-busy='true'><SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'><Skeleton height={118} /><Skeleton height={118} /><Skeleton height={118} /><Skeleton height={118} /></SimpleGrid><Skeleton height={260} /></Stack>
      ) : intel ? (
        <>
          {needsCaution && (
            <Alert color='yellow' icon={<IconInfoCircle size={18} />} title='Interpret with the reported coverage'>
              Outcome confidence is {intel.anomalies.confidence} ({formatPercent(intel.anomalies.outcome_coverage_percent)} known outcomes). Latency is {intel.latency.status} with {formatPercent(intel.latency.coverage_percent)} duration coverage. Missing, invalid, and malformed values are excluded rather than treated as zero.
            </Alert>
          )}
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing='md'>
            <MetricCard label='Total events' value={formatNumber(intel.anomalies.total_events)} detail={`${formatNumber(intel.anomalies.outcome_operations)} outcome operations`} icon={<IconActivity size={19} />} />
            <MetricCard label='Failed operations' value={formatNumber(intel.anomalies.error_count)} detail={`${formatNumber(intel.anomalies.unknown_outcome_operations)} unknown outcomes · ${formatNumber(intel.anomalies.error_event_ids.length)} source events`} icon={<IconAlertTriangle size={19} />} tone={intel.anomalies.error_count > 0 ? 'red' : 'teal'} />
            <MetricCard label='Outcome confidence' value={humanize(intel.anomalies.confidence)} detail={`${formatPercent(intel.anomalies.outcome_coverage_percent)} known · ${formatNumber(intel.anomalies.malformed_attribute_events)} malformed attribute events`} icon={<IconShieldCheck size={19} />} tone={intel.anomalies.confidence === 'high' ? 'teal' : intel.anomalies.confidence === 'medium' ? 'amber' : 'red'} />
            <MetricCard label='P95 duration' value={formatOptionalDuration(intel.latency.p95_duration_ms)} detail={intel.latency.timed_events > 0 ? `Average ${formatOptionalDuration(intel.latency.avg_duration_ms)} · ${formatNumber(intel.latency.timed_events)}/${formatNumber(intel.latency.eligible_operations)} timed operations` : 'No valid observed durations'} icon={<IconGauge size={19} />} tone='amber' />
          </SimpleGrid>

          <Paper withBorder p='lg' className='surface-card'>
            <Group justify='space-between' mb='md' wrap='wrap'>
              <Stack gap={2}><Title order={2} style={{ fontSize: 20 }}>Latency distribution</Title><Text size='xs' c='dimmed'>One observed duration per distinct operation; duplicate start/failure signals for a span are not double-counted.</Text></Stack>
              <Group gap='xs'><Badge variant='light' color={statusColor(intel.latency.status)}>{intel.latency.status}</Badge><Badge variant='light' color='gray'>{formatPercent(intel.latency.coverage_percent)} coverage</Badge></Group>
            </Group>
            {intel.latency.timed_events === 0 ? (
              <Text size='sm' c='dimmed'>Latency unavailable: {formatNumber(intel.latency.missing_duration_events)} missing and {formatNumber(intel.latency.invalid_duration_events)} invalid duration values across {formatNumber(intel.latency.eligible_operations)} eligible operations.</Text>
            ) : (
              <Stack gap='md'>
                <SimpleGrid cols={{ base: 2, sm: 4, lg: 8 }} spacing='md'>
                  {[
                    ['Min', intel.latency.min_duration_ms],
                    ['P50', intel.latency.p50_duration_ms],
                    ['P90', intel.latency.p90_duration_ms],
                    ['P95', intel.latency.p95_duration_ms],
                    ['P99', intel.latency.p99_duration_ms],
                    ['Max', intel.latency.max_duration_ms],
                    ['Average', intel.latency.avg_duration_ms],
                    ['Total', intel.latency.total_duration_ms],
                  ].map(([label, value]) => (
                    <Stack key={label} gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>{label}</Text><Text fw={700}>{formatOptionalDuration(value as number | null)}</Text></Stack>
                  ))}
                </SimpleGrid>
                <Group gap='xs' wrap='wrap'>
                  <Badge variant='light' color='violet' leftSection={<IconClock size={12} />}>Slowest: {intel.latency.slowest_label ?? 'Unavailable'}</Badge>
                  <Text size='xs' c='dimmed'>Event {intel.latency.slowest_event_id ?? 'unavailable'} · {formatPercent(intel.latency.slowest_share_percent)} of observed duration</Text>
                </Group>
                <Text size='xs' c='dimmed' title={intel.latency.source_event_ids.join(', ')}>Provenance: {provenanceLabel(intel.latency.source_event_ids)} · Missing: {provenanceLabel(intel.latency.missing_event_ids)} · Invalid: {provenanceLabel(intel.latency.invalid_event_ids)}</Text>
              </Stack>
            )}
          </Paper>

          <Paper withBorder p='lg' className='surface-card'>
            <Group justify='space-between' mb='md' wrap='wrap'>
              <Stack gap={2}><Title order={2} style={{ fontSize: 20 }}>Repeated commands</Title><Text size='xs' c='dimmed'>Retry and bottleneck heuristics include outcome mix, duration, and source events.</Text></Stack>
              <Badge variant='light' color='yellow' leftSection={<IconTerminal2 size={12} />}>{intel.anomalies.repeated_commands.length} patterns</Badge>
            </Group>
            {intel.anomalies.repeated_commands.length === 0 ? (
              <Text size='sm' c='dimmed'>No repeated commands detected{intel.anomalies.missing_command_events > 0 ? `; ${formatNumber(intel.anomalies.missing_command_events)} command events had no command value` : ''}.</Text>
            ) : (
              <Table.ScrollContainer minWidth={920}>
                <Table className='data-table' verticalSpacing='sm' horizontalSpacing='md'>
                  <Table.Caption className='sr-only'>Repeated commands in the selected session</Table.Caption>
                  <Table.Thead><Table.Tr><Table.Th>Command</Table.Th><Table.Th>Heuristic</Table.Th><Table.Th>Outcomes</Table.Th><Table.Th>Duration</Table.Th><Table.Th>Source events</Table.Th><Table.Th w={180}>Relative frequency</Table.Th><Table.Th ta='right'>Count</Table.Th></Table.Tr></Table.Thead>
                  <Table.Tbody>
                    {intel.anomalies.repeated_commands.map((item) => (
                      <Table.Tr key={item.command}>
                        <Table.Td><Text ff='monospace' size='sm' truncate title={item.command}>{item.command}</Text><Text size='xs' c='dimmed'>{item.first_seen_at} → {item.last_seen_at}</Text></Table.Td>
                        <Table.Td><Badge variant='light' color={item.heuristic.includes('failure') || item.heuristic.includes('retry_loop') ? 'red' : 'yellow'}>{humanize(item.heuristic)}</Badge></Table.Td>
                        <Table.Td><Text size='sm'>{item.success_count} success · {item.error_count} error · {item.unknown_count} unknown</Text></Table.Td>
                        <Table.Td><Text size='sm'>Total {formatOptionalDuration(item.total_duration_ms)}</Text><Text size='xs' c='dimmed'>Max {formatOptionalDuration(item.max_duration_ms)}</Text></Table.Td>
                        <Table.Td><Text size='xs' ff='monospace' truncate title={item.event_ids.join(', ')}>{provenanceLabel(item.event_ids)}</Text></Table.Td>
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
            <Group justify='space-between' mb='md' wrap='wrap'>
              <Stack gap={2}><Title order={2} style={{ fontSize: 20 }}>Failure categories</Title><Text size='xs' c='dimmed'>Distinct failed operations, grouped without double-counting duplicate signals for the same span.</Text></Stack>
              <Group gap='xs'><Badge variant='light' color={confidenceColor(intel.anomalies.confidence)}>confidence {intel.anomalies.confidence}</Badge><Badge variant='light' color={intel.anomalies.failure_categories.length > 0 ? 'red' : 'teal'}>{intel.anomalies.failure_categories.length} categories</Badge></Group>
            </Group>
            {intel.anomalies.failure_categories.length === 0 ? (
              <Text size='sm' c='dimmed'>No failed operations recorded. {formatNumber(intel.anomalies.unknown_outcome_operations)} operations have unknown outcomes, so this is not proof that every operation succeeded.</Text>
            ) : (
              <Stack gap='md'>
                {intel.anomalies.failure_categories.map((item) => (
                  <Stack key={item.category} gap={6}>
                    <Group justify='space-between'><Text size='sm' fw={650}>{humanize(item.category)}</Text><Badge color='red' variant='light'>{item.count}</Badge></Group>
                    <Progress value={(item.count / maxFailure) * 100} color='red' size='sm' radius='xl' aria-label={`${item.category}: ${item.count} failures`} />
                    <Text size='xs' c='dimmed' ff='monospace' truncate title={item.event_ids.join(', ')}>Source events: {provenanceLabel(item.event_ids)}</Text>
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
