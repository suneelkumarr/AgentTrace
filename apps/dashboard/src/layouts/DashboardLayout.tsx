import { AppShell, Badge, Group, NavLink, Stack, Text, Title } from '@mantine/core';
import {
  IconActivity,
  IconAlertTriangle,
  IconBrain,
  IconDashboard,
  IconFolder,
  IconListDetails,
  IconSettings,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import type { HealthResponse } from '../types/trace';

export type NavTab =
  | 'overview'
  | 'projects'
  | 'sessions'
  | 'traces'
  | 'errors'
  | 'intelligence'
  | 'settings';

interface DashboardLayoutProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  health: HealthResponse | null;
  healthError: string | null;
  children: ReactNode;
}

export function DashboardLayout({
  activeTab,
  onSelectTab,
  health,
  healthError,
  children,
}: DashboardLayoutProps) {
  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 220, breakpoint: 'sm' }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="xs">
            <IconActivity size={20} />
            <Title order={4}>AgentTrace</Title>
            <Badge variant="light" color="blue" size="sm">
              Local-First Forensic Debugger
            </Badge>
          </Group>
          {health ? (
            <Badge color="teal" variant="dot">
              {health.service} v{health.version} ({health.status})
            </Badge>
          ) : (
            <Badge color="red" variant="dot" title={healthError ?? 'Backend unreachable'}>
              Backend offline
            </Badge>
          )}
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <Stack gap={4}>
          <NavLink
            label="Overview"
            leftSection={<IconDashboard size={16} />}
            active={activeTab === 'overview'}
            onClick={() => onSelectTab('overview')}
          />
          <NavLink
            label="Projects"
            leftSection={<IconFolder size={16} />}
            active={activeTab === 'projects'}
            onClick={() => onSelectTab('projects')}
          />
          <NavLink
            label="Sessions"
            leftSection={<IconListDetails size={16} />}
            active={activeTab === 'sessions'}
            onClick={() => onSelectTab('sessions')}
          />
          <NavLink
            label="Traces"
            leftSection={<IconActivity size={16} />}
            active={activeTab === 'traces'}
            onClick={() => onSelectTab('traces')}
          />
          <NavLink
            label="Errors"
            leftSection={<IconAlertTriangle size={16} />}
            active={activeTab === 'errors'}
            onClick={() => onSelectTab('errors')}
          />
          <NavLink
            label="Intelligence"
            leftSection={<IconBrain size={16} />}
            active={activeTab === 'intelligence'}
            onClick={() => onSelectTab('intelligence')}
          />
          <NavLink
            label="Settings"
            leftSection={<IconSettings size={16} />}
            active={activeTab === 'settings'}
            onClick={() => onSelectTab('settings')}
          />
        </Stack>
        <Text size="xs" c="dimmed" mt="auto" p="xs">
          API: 127.0.0.1:8080
        </Text>
      </AppShell.Navbar>

      <AppShell.Main>{children}</AppShell.Main>
    </AppShell>
  );
}
