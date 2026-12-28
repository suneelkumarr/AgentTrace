import { Badge, Card, Group, Stack, Text, UnstyledButton } from '@mantine/core';
import type { SpanTreeRow } from '../services/spanTree';

interface SpanWaterfallProps {
  rows: SpanTreeRow[];
  selectedSpanId: string | null;
  onSelectSpan: (spanId: string) => void;
}

export function SpanWaterfall({
  rows,
  selectedSpanId,
  onSelectSpan,
}: SpanWaterfallProps) {
  if (rows.length === 0) {
    return (
      <Card withBorder p="md">
        <Text c="dimmed" size="sm">
          No spans recorded for this trace.
        </Text>
      </Card>
    );
  }

  return (
    <Stack gap="xs">
      {rows.map(({ span, depth, orphanParent, events }) => {
        const isSelected = span.id === selectedSpanId;
        const isError = span.status === 'error';
        return (
          <UnstyledButton
            key={span.id}
            onClick={() => onSelectSpan(span.id)}
            style={{ width: '100%' }}
          >
            <Card
              withBorder
              p="xs"
              style={{
                marginLeft: Math.min(depth, 8) * 20,
                borderColor: isSelected
                  ? 'var(--mantine-color-blue-5)'
                  : isError
                  ? 'var(--mantine-color-red-5)'
                  : undefined,
                backgroundColor: isSelected
                  ? 'var(--mantine-color-blue-light)'
                  : undefined,
              }}
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap="xs" wrap="nowrap">
                  <Badge
                    size="xs"
                    color={isError ? 'red' : 'teal'}
                    variant="light"
                  >
                    {span.status}
                  </Badge>
                  <Text fw={600} size="sm">
                    {span.name}
                  </Text>
                  <Text size="xs" c="dimmed" ff="monospace">
                    {span.id}
                  </Text>
                  {orphanParent && (
                    <Badge size="xs" color="yellow" variant="outline">
                      orphan parent: {span.parent_id}
                    </Badge>
                  )}
                </Group>
                <Group gap="xs">
                  <Badge size="xs" variant="default">
                    {events.length} {events.length === 1 ? 'event' : 'events'}
                  </Badge>
                  <Text size="xs" c="dimmed" ff="monospace">
                    {span.started_at}
                  </Text>
                </Group>
              </Group>
            </Card>
          </UnstyledButton>
        );
      })}
    </Stack>
  );
}
