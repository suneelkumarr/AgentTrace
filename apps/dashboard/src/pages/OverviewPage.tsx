import { Alert, Badge, Button, Code, Grid, Group, Paper, Progress, RingProgress, SimpleGrid, Skeleton, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import {
  IconActivity, IconAlertTriangle, IconArrowRight, IconBrain, IconDatabase,
  IconFolder, IconHistory, IconLayersIntersect, IconListDetails, IconRefresh,
  IconShieldCheck, IconStack2, IconTerminal2, IconTimeline,
} from '@tabler/icons-react';
import { formatNumber, MetricCard, PageHeader } from '../components/ui';
import type { NavTab } from '../layouts/DashboardLayout';
import type { HealthResponse, OverviewMetrics } from '../types/trace';

interface OverviewPageProps {
  metrics: OverviewMetrics | null;
  loading: boolean;
  refreshing: boolean;
  lastUpdated: Date | null;
  error: string | null;
  health: HealthResponse | null;
  healthError: string | null;
  onNavigate: (tab: NavTab) => void;
  onRefresh: () => Promise<void>;
}

export function OverviewPage({ metrics, loading, refreshing, lastUpdated, error, health, healthError, onNavigate, onRefresh }: OverviewPageProps) {
  const values = {
    projects: metrics?.total_projects ?? 0,
    sessions: metrics?.total_sessions ?? 0,
    traces: metrics?.total_traces ?? 0,
    errors: metrics?.error_traces ?? 0,
    spans: metrics?.total_spans ?? 0,
    events: metrics?.total_events ?? 0,
  };
  const errorRate = values.traces > 0 ? (values.errors / values.traces) * 100 : 0;
  const eventsPerTrace = values.traces > 0 ? values.events / values.traces : 0;
  const spansPerTrace = values.traces > 0 ? values.spans / values.traces : 0;
  const composition = [
    { label: 'Events', value: values.events, icon: <IconActivity size={16} />, color: 'brand' },
    { label: 'Spans', value: values.spans, icon: <IconStack2 size={16} />, color: 'violet' },
    { label: 'Traces', value: values.traces, icon: <IconTimeline size={16} />, color: 'teal' },
    { label: 'Sessions', value: values.sessions, icon: <IconHistory size={16} />, color: 'yellow' },
    { label: 'Projects', value: values.projects, icon: <IconFolder size={16} />, color: 'gray' },
  ];
  const maxComposition = Math.max(...composition.map((item) => item.value), 1);
  const shortcuts: Array<{ tab: NavTab; label: string; description: string; icon: React.ReactNode }> = [
    { tab: 'errors', label: 'Investigate error traces', description: 'Start with failed execution paths', icon: <IconAlertTriangle size={18} /> },
    { tab: 'intelligence', label: 'Analyze a session', description: 'Repeated commands, failures, and latency', icon: <IconBrain size={18} /> },
    { tab: 'sessions', label: 'Browse sessions', description: 'Search local coding-agent activity', icon: <IconListDetails size={18} /> },
    { tab: 'traces', label: 'Inspect traces', description: 'Open span waterfalls and event payloads', icon: <IconTimeline size={18} /> },
  ];

  return (
    <Stack gap='lg'>
      <PageHeader
        eyebrow='Local telemetry'
        title='Overview'
        description='A private, local view of coding-agent execution stored in SQLite. Secrets are redacted before persistence.'
        actions={(<Group gap='sm' align='center' wrap='wrap'>{lastUpdated && <Text size='xs' c='dimmed' aria-live='polite' aria-atomic='true'>Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</Text>}<Button variant='default' leftSection={<IconRefresh size={16} />} loading={loading || refreshing} onClick={() => void onRefresh()}>Refresh</Button></Group>)}
      />

      {error && (
        <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Overview metrics unavailable'>
          <Stack gap='sm'>
            <Text size='sm'>{error}</Text>
            <Group><Button size='xs' color='red' variant='light' loading={refreshing} onClick={() => void onRefresh()}>Retry</Button></Group>
          </Stack>
        </Alert>
      )}

      <Paper withBorder p='lg' className='surface-card status-summary'>
        <SimpleGrid cols={{ base: 1, sm: 2, xl: 4 }} spacing='lg'>
            <Group gap='sm' wrap='nowrap'>
              <ThemeIcon size={40} radius='md' variant='light' color={health ? 'teal' : 'red'}><IconActivity size={20} /></ThemeIcon>
              <Stack gap={1}>
                <Text size='sm' fw={680}>{health ? 'Core connected' : 'Core offline'}</Text>
                <Text size='xs' c='dimmed'>{health ? `${health.service} v${health.version} · ${health.status}` : healthError ?? 'Start agenttrace-core to load telemetry'}</Text>
              </Stack>
            </Group>
            <Group gap='sm' wrap='nowrap'>
              <ThemeIcon size={40} radius='md' variant='light' color='brand'><IconDatabase size={20} /></ThemeIcon>
              <Stack gap={1}>
                <Text size='sm' fw={680}>Local SQLite</Text>
                <Text size='xs' c='dimmed'>No cloud account required</Text>
              </Stack>
            </Group>
            <Group gap='sm' wrap='nowrap'>
              <ThemeIcon size={40} radius='md' variant='light' color='teal'><IconShieldCheck size={20} /></ThemeIcon>
              <Stack gap={1}>
                <Text size='sm' fw={680}>Redaction enabled</Text>
                <Text size='xs' c='dimmed'>Applied before storage</Text>
              </Stack>
            </Group>
          <Group gap='sm' wrap='nowrap' role='img' aria-label={`Error trace rate ${errorRate.toFixed(1)} percent, ${values.errors} of ${values.traces} traces`}>
            <RingProgress
              size={76}
              thickness={7}
              roundCaps
              sections={[{ value: Math.min(errorRate, 100), color: values.errors > 0 ? 'red' : 'teal' }]}
              label={<Text ta='center' size='sm' fw={760}>{errorRate.toFixed(1)}%</Text>}
            />
            <Stack gap={1}>
              <Text size='sm' fw={680}>Error trace rate</Text>
              <Text size='xs' c='dimmed'>{formatNumber(values.errors)} of {formatNumber(values.traces)} traces</Text>
            </Stack>
          </Group>
        </SimpleGrid>
      </Paper>

      <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing='md'>
        <MetricCard label='Projects' value={loading && !metrics ? <Skeleton height={34} width='45%' /> : formatNumber(values.projects)} detail='Local workspaces represented' icon={<IconFolder size={19} />} />
        <MetricCard label='Sessions' value={loading && !metrics ? <Skeleton height={34} width='45%' /> : formatNumber(values.sessions)} detail='Coding-agent sessions captured' icon={<IconHistory size={19} />} tone='amber' />
        <MetricCard label='Traces' value={loading && !metrics ? <Skeleton height={34} width='45%' /> : formatNumber(values.traces)} detail={`${eventsPerTrace.toFixed(1)} events per trace`} icon={<IconTimeline size={19} />} tone='teal' />
        <MetricCard label='Error traces' value={loading && !metrics ? <Skeleton height={34} width='45%' /> : formatNumber(values.errors)} detail={values.errors > 0 ? 'Needs investigation' : 'No failed traces recorded'} icon={<IconAlertTriangle size={19} />} tone={values.errors > 0 ? 'red' : 'teal'} />
        <MetricCard label='Spans' value={loading && !metrics ? <Skeleton height={34} width='45%' /> : formatNumber(values.spans)} detail={`${spansPerTrace.toFixed(1)} spans per trace`} icon={<IconStack2 size={19} />} tone='violet' />
        <MetricCard label='Events' value={loading && !metrics ? <Skeleton height={34} width='45%' /> : formatNumber(values.events)} detail='Validated and redacted records' icon={<IconActivity size={19} />} />
      </SimpleGrid>

      {!loading && values.events === 0 && (
        <Alert color='brand' icon={<IconTerminal2 size={18} />} title='No telemetry yet'>
          <Stack gap='xs'>
            <Text size='sm'>Seed the synthetic demo or import a Claude Code, Codex, or OpenCode session to populate the dashboard.</Text>
            <Code block>bash scripts/seed-demo.sh /tmp/agenttrace-core demo.db</Code>
          </Stack>
        </Alert>
      )}

      <Grid gutter='md'>
        <Grid.Col span={{ base: 12, lg: 7 }}>
          <Paper withBorder p='lg' className='surface-card' h='100%'>
            <Group justify='space-between' mb='md'>
              <Stack gap={2}>
                <Title order={2} style={{ fontSize: 20 }}>Telemetry composition</Title>
                <Text size='xs' c='dimmed'>Relative scale uses a square-root transform so smaller collections remain visible.</Text>
              </Stack>
              <Badge variant='light' color='brand' leftSection={<IconLayersIntersect size={12} />}>SQLite</Badge>
            </Group>
            <Stack gap='md'>
              {composition.map((item) => (
                <Stack key={item.label} gap={6}>
                  <Group justify='space-between'>
                    <Group gap='xs'><ThemeIcon size={26} radius='sm' variant='light' color={item.color}>{item.icon}</ThemeIcon><Text size='sm' fw={600}>{item.label}</Text></Group>
                    <Text size='sm' fw={700} ff='monospace'>{formatNumber(item.value)}</Text>
                  </Group>
                  <Progress value={item.value === 0 ? 0 : Math.max(2, Math.sqrt(item.value / maxComposition) * 100)} color={item.color} size='sm' radius='xl' aria-label={`${item.label}: ${item.value}`} />
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 5 }}>
          <Paper withBorder p='lg' className='surface-card' h='100%'>
            <Title order={2} style={{ fontSize: 20 }}>Investigation shortcuts</Title>
            <Text size='xs' c='dimmed' mt={4} mb='md'>Move from aggregate health to the exact execution path.</Text>
            <Stack gap='xs'>
              {shortcuts.map((item) => (
                <Button
                  key={item.tab}
                  className='shortcut-button'
                  variant='default'
                  leftSection={item.icon}
                  rightSection={<IconArrowRight size={16} />}
                  onClick={() => onNavigate(item.tab)}
                >
                  <span><strong>{item.label}</strong><br /><span style={{ color: 'var(--at-muted)', fontWeight: 400 }}>{item.description}</span></span>
                </Button>
              ))}
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>
    </Stack>
  );
}
