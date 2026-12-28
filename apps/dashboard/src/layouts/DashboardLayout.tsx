import { AppShell, Badge, Box, Burger, Group, NavLink, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconActivity, IconAlertTriangle, IconBrain, IconDatabase, IconFolder,
  IconLayoutDashboard, IconListDetails, IconLock, IconServer, IconSettings,
  IconShieldCheck, IconTimeline,
} from '@tabler/icons-react';
import type { ComponentType, ReactNode } from 'react';
import type { HealthResponse, OverviewMetrics } from '../types/trace';

export type NavTab = 'overview' | 'live' | 'projects' | 'sessions' | 'traces' | 'errors' | 'intelligence' | 'settings';

interface DashboardLayoutProps {
  activeTab: NavTab;
  selectedTraceId?: string | null;
  metrics?: OverviewMetrics | null;
  onSelectTab: (tab: NavTab) => void;
  health: HealthResponse | null;
  healthError: string | null;
  children: ReactNode;
}

interface NavItem {
  tab: NavTab;
  label: string;
  icon: ComponentType<{ size?: number; stroke?: number }>;
  count?: number;
}

const contextLabels: Record<NavTab, string> = {
  overview: 'Overview', live: 'Live stream', projects: 'Projects', sessions: 'Sessions', traces: 'Traces',
  errors: 'Error traces', intelligence: 'Session intelligence', settings: 'Settings and retention',
};

export function DashboardLayout({ activeTab, selectedTraceId, metrics, onSelectTab, health, healthError, children }: DashboardLayoutProps) {
  const [opened, { toggle, close }] = useDisclosure(false);
  const groups: Array<{ label: string; items: NavItem[] }> = [
    {
      label: 'Observe',
      items: [
        { tab: 'overview', label: 'Overview', icon: IconLayoutDashboard },
        { tab: 'live', label: 'Live', icon: IconActivity, count: metrics?.total_events },
        { tab: 'projects', label: 'Projects', icon: IconFolder, count: metrics?.total_projects },
        { tab: 'sessions', label: 'Sessions', icon: IconListDetails, count: metrics?.total_sessions },
      ],
    },
    {
      label: 'Investigate',
      items: [
        { tab: 'traces', label: 'Traces', icon: IconTimeline, count: metrics?.total_traces },
        { tab: 'errors', label: 'Errors', icon: IconAlertTriangle, count: metrics?.error_traces },
        { tab: 'intelligence', label: 'Intelligence', icon: IconBrain },
      ],
    },
    { label: 'System', items: [{ tab: 'settings', label: 'Settings', icon: IconSettings }] },
  ];

  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    close();
  };

  return (
    <>
      <a className='skip-link' href='#main-content'>Skip to main content</a>
      <AppShell
      header={{ height: 64 }}
      navbar={{ width: 252, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding={0}
    >
      <AppShell.Header className='app-header'>
        <Group h='100%' px='lg' justify='space-between' wrap='nowrap'>
          <Group gap='sm' wrap='nowrap' miw={0}>
            <Burger opened={opened} onClick={toggle} hiddenFrom='sm' size='sm' aria-label='Toggle navigation' aria-expanded={opened} aria-controls='primary-navigation' />
            <div className='brand-mark' aria-hidden='true'><IconActivity size={21} stroke={2.2} /></div>
            <Stack gap={0} miw={0}>
              <Text size='lg' fw={760} lh={1.1}>AgentTrace</Text>
              <Text size='xs' c='dimmed' className='header-subtitle'>Local-first forensic debugger</Text>
            </Stack>
            <Text size='sm' c='dimmed' visibleFrom='lg' ml='lg'>
              {selectedTraceId ? 'Trace detail' : contextLabels[activeTab]}
            </Text>
          </Group>
          <Group gap='xs' wrap='nowrap'>
            <Box visibleFrom='md'>
              <Badge variant='outline' color='gray' leftSection={<IconLock size={12} />}>Local only</Badge>
            </Box>
            {health ? (
              <Badge className='health-badge' color='teal' variant='light' role='status' aria-live='polite' leftSection={<span className='status-dot' aria-hidden='true' />}>
                {health.service} v{health.version}
              </Badge>
            ) : (
              <Badge className='health-badge' color='red' variant='light' role='status' aria-live='polite' leftSection={<span className='status-dot' aria-hidden='true' />} title={healthError ?? 'Backend unreachable'}>
                Backend offline
              </Badge>
            )}
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar className='app-navbar' p='md'>
        <Stack h='100%' gap='lg'>
          <Paper withBorder p='sm' className='surface-card'>
            <Group gap='sm' wrap='nowrap'>
              <ThemeIcon size={36} radius='md' variant='light' color='teal'><IconShieldCheck size={19} /></ThemeIcon>
              <Stack gap={1} miw={0}>
                <Text size='sm' fw={680}>Local workspace</Text>
                <Text size='xs' c='dimmed' lh={1.45}>SQLite storage · secrets redacted before persistence</Text>
              </Stack>
            </Group>
          </Paper>

          <Stack gap='lg' component='nav' id='primary-navigation' aria-label='Primary navigation'>
            {groups.map((group) => (
              <Stack key={group.label} gap={4}>
                <Text className='nav-section-label'>{group.label}</Text>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.tab}
                      className='nav-link'
                      label={item.label}
                      leftSection={<Icon size={17} stroke={1.8} />}
                      rightSection={item.count !== undefined ? (
                        <Badge size='xs' variant='light' color={item.tab === 'errors' && item.count > 0 ? 'red' : 'gray'}>{item.count}</Badge>
                      ) : undefined}
                      active={activeTab === item.tab} aria-current={activeTab === item.tab ? 'page' : undefined}
                      onClick={() => handleSelect(item.tab)}
                    />
                  );
                })}
              </Stack>
            ))}
          </Stack>

          <Paper withBorder p='sm' className='surface-card' mt='auto'>
            <Group gap='sm' wrap='nowrap'>
              <ThemeIcon size={34} radius='md' variant='light' color='brand'><IconServer size={17} /></ThemeIcon>
              <Stack gap={1} miw={0}>
                <Text size='xs' fw={650}>Core API</Text>
                <Text size='xs' c='dimmed' ff='monospace' truncate>127.0.0.1:8080</Text>
              </Stack>
              <ThemeIcon size={28} radius='md' variant='transparent' color='gray' ml='auto'><IconDatabase size={16} /></ThemeIcon>
            </Group>
          </Paper>
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main className='app-main' id='main-content' tabIndex={-1}>
        <Box className='page-shell'>{children}</Box>
      </AppShell.Main>
      </AppShell>
    </>
  );
}
