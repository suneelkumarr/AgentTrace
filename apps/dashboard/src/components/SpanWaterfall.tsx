import { Badge, Group, Stack, Text, ThemeIcon, UnstyledButton } from '@mantine/core';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { EmptyState, formatDateTime, StatusBadge } from './ui';
import type { KeyboardEvent } from 'react';
import type { SpanTreeRow } from '../services/spanTree';

interface SpanWaterfallProps {
  rows: SpanTreeRow[];
  selectedSpanId: string | null;
  onSelectSpan: (spanId: string) => void;
}

export function SpanWaterfall({ rows, selectedSpanId, onSelectSpan }: SpanWaterfallProps) {
  if (rows.length === 0) {
    return <EmptyState icon={<IconCircleCheck size={22} />} title='No spans recorded' description='This trace has no span records available for inspection.' />;
  }
  const tabbableIndex = Math.max(0, rows.findIndex((row) => row.span.id === selectedSpanId));
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = rows.length - 1;
    const nextIndex = event.key === 'ArrowDown' ? Math.min(index + 1, last) : event.key === 'ArrowUp' ? Math.max(index - 1, 0) : event.key === 'Home' ? 0 : event.key === 'End' ? last : null;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = rows[nextIndex];
    onSelectSpan(next.span.id);
    requestAnimationFrame(() => document.getElementById(`span-row-${next.span.id}`)?.focus());
  };

  return (
    <Stack gap='xs' role='group' aria-label='Span waterfall'>
      {rows.map(({ span, depth, orphanParent, events }, index) => {
        const isSelected = span.id === selectedSpanId;
        const isError = span.status === 'error';
        return (
          <UnstyledButton
            key={span.id}
            id={`span-row-${span.id}`}
            tabIndex={index === tabbableIndex ? 0 : -1}
            onKeyDown={(event) => handleKeyDown(event, index)}
            aria-pressed={isSelected}
            aria-label={`Inspect span ${span.name}`}
            className='span-row'
            data-selected={isSelected}
            data-error={isError}
            style={{ marginLeft: Math.min(depth, 6) * 18, width: `calc(100% - ${Math.min(depth, 6) * 18}px)` }}
            onClick={() => onSelectSpan(span.id)}
          >
            <Group justify='space-between' wrap='nowrap' gap='md'>
              <Group gap='sm' wrap='nowrap' miw={0}>
                <ThemeIcon size={34} radius='md' variant='light' color={isError ? 'red' : 'teal'}>
                  {isError ? <IconAlertTriangle size={17} /> : <IconCircleCheck size={17} />}
                </ThemeIcon>
                <Stack gap={2} miw={0}>
                  <Group gap='xs' wrap='nowrap'>
                    <Text fw={680} size='sm' truncate>{span.name}</Text>
                    <StatusBadge status={span.status} />
                    {orphanParent && <Badge size='xs' color='yellow' variant='outline'>Orphan parent</Badge>}
                  </Group>
                  <Text size='xs' c='dimmed' ff='monospace' truncate title={span.id}>{span.id}</Text>
                </Stack>
              </Group>
              <Stack gap={2} align='flex-end' style={{ flexShrink: 0 }}>
                <Badge size='xs' variant='default'>{events.length} {events.length === 1 ? 'event' : 'events'}</Badge>
                <Text size='xs' c='dimmed' visibleFrom='sm' title={span.started_at}>{formatDateTime(span.started_at)}</Text>
              </Stack>
            </Group>
          </UnstyledButton>
        );
      })}
    </Stack>
  );
}
