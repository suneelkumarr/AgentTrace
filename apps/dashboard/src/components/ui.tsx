import { ActionIcon, Badge, Button, CopyButton, Group, Paper, Stack, Text, ThemeIcon, Title, Tooltip } from '@mantine/core';
import { IconCheck, IconChevronLeft, IconChevronRight, IconCopy, IconX } from '@tabler/icons-react';
import type { CSSProperties, ReactNode } from 'react';

export function formatNumber(value: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value);
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'UTC' }).format(date)} UTC`;
}

export function formatDurationMs(value: number): string {
  if (value < 1000) return `${formatNumber(value)} ms`;
  if (value < 60000) return `${(value / 1000).toFixed(2)} s`;
  return `${(value / 60000).toFixed(2)} min`;
}

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <Group justify='space-between' align='flex-start' wrap='wrap' gap='md'>
      <Stack gap={5} maw={780}>
        <Text className='eyebrow'>{eyebrow}</Text>
        <Title order={1} className='page-title'>{title}</Title>
        {description && <Text c='dimmed' size='sm' lh={1.65}>{description}</Text>}
      </Stack>
      {actions && <Group gap='xs' wrap='wrap'>{actions}</Group>}
    </Group>
  );
}

type MetricTone = 'cyan' | 'teal' | 'red' | 'amber' | 'violet' | 'gray';
const toneColors: Record<MetricTone, string> = {
  cyan: '#22d3ee', teal: '#2dd4bf', red: '#fb7185', amber: '#fbbf24', violet: '#a78bfa', gray: '#94a3b8',
};

interface MetricCardProps {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  icon: ReactNode;
  tone?: MetricTone;
}

export function MetricCard({ label, value, detail, icon, tone = 'cyan' }: MetricCardProps) {
  return (
    <Paper withBorder p='lg' className='surface-card metric-card' style={{ '--metric-accent': toneColors[tone] } as CSSProperties}>
      <Group justify='space-between' align='flex-start' wrap='nowrap'>
        <Stack gap={4} miw={0}>
          <Text size='xs' tt='uppercase' fw={750} c='dimmed' style={{ letterSpacing: '0.09em' }}>{label}</Text>
          <Text size='28px' fw={760} lh={1.1} className='metric-value'>{value}</Text>
          {detail && <Text size='xs' c='dimmed' lh={1.5}>{detail}</Text>}
        </Stack>
        <ThemeIcon size={38} radius='md' variant='light' color={tone === 'cyan' ? 'brand' : tone} aria-hidden='true'>{icon}</ThemeIcon>
      </Group>
    </Paper>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const color = ['error', 'failed', 'failure'].includes(normalized)
    ? 'red'
    : ['completed', 'complete', 'ok', 'success', 'healthy'].includes(normalized)
      ? 'teal'
      : ['active', 'running', 'started'].includes(normalized)
        ? 'brand'
        : ['interrupted', 'warning', 'pending'].includes(normalized)
          ? 'yellow'
          : 'gray';
  return (
    <Badge color={color} variant='light' leftSection={<span className='status-dot' aria-hidden='true' />}>
      {status}
    </Badge>
  );
}

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <Paper withBorder p='xl' className='empty-state'>
      <Stack align='center' gap='sm' ta='center' maw={560} mx='auto'>
        <ThemeIcon size={46} radius='lg' variant='light' color='brand' aria-hidden='true'>{icon}</ThemeIcon>
        <Title order={2} style={{ fontSize: 20 }}>{title}</Title>
        <Text size='sm' c='dimmed' lh={1.65}>{description}</Text>
        {action}
      </Stack>
    </Paper>
  );
}

interface PaginationControlsProps {
  page: number;
  count: number;
  pageSize: number;
  label: string;
  onPageChange: (page: number) => void;
}

export function PaginationControls({ page, count, pageSize, label, onPageChange }: PaginationControlsProps) {
  return (
    <Group component='nav' aria-label={`${label} pagination`} justify='space-between' wrap='wrap'>
      <Text size='xs' c='dimmed' aria-live='polite' aria-atomic='true'>Page {page + 1} · Showing {count} {label}</Text>
      <Group gap='xs'>
        <Button size='sm' variant='default' disabled={page === 0} aria-label={`Previous page of ${label}`} leftSection={<IconChevronLeft size={14} />} onClick={() => onPageChange(page - 1)}>Previous</Button>
        <Button size='sm' variant='default' disabled={count < pageSize} aria-label={`Next page of ${label}`} rightSection={<IconChevronRight size={14} />} onClick={() => onPageChange(page + 1)}>Next</Button>
      </Group>
    </Group>
  );
}

export function FilterChip({ label, value, onClear }: { label: string; value: string; onClear: () => void }) {
  return (
    <Badge
      variant='outline'
      color='brand'
      maw='100%'
      rightSection={
        <ActionIcon size='sm' variant='transparent' color='brand' aria-label={`Clear ${label} filter`} onClick={onClear}>
          <IconX size={14} />
        </ActionIcon>
      }
    >
      {label}: {value}
    </Badge>
  );
}

export function IdText({ value, maxWidth = 340 }: { value: string; maxWidth?: number }) {
  return (
    <Group gap={3} wrap='nowrap' miw={0}>
      <Text component='span' className='id-text' title={value} style={{ maxWidth }}>{value}</Text>
      <CopyButton value={value} timeout={1800}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? 'Copied' : 'Copy ID'} withArrow>
            <ActionIcon size='sm' variant='subtle' color={copied ? 'teal' : 'gray'} aria-label={copied ? `Copied ${value}` : `Copy ${value}`} onClick={copy}>
              {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>
    </Group>
  );
}
