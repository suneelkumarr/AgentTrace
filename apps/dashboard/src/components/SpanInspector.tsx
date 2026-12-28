import { Badge, Card, Code, Divider, Group, Stack, Text, Title } from '@mantine/core';
import { formatAttributesJson, type SpanTreeRow } from '../services/spanTree';

interface SpanInspectorProps {
  row: SpanTreeRow | null;
}

export function SpanInspector({ row }: SpanInspectorProps) {
  if (!row) {
    return (
      <Card withBorder p="md">
        <Text c="dimmed" size="sm">
          Select a span from the waterfall to inspect execution metadata and events.
        </Text>
      </Card>
    );
  }

  const { span, events } = row;

  return (
    <Card withBorder p="md">
      <Stack gap="sm">
        <Group justify="space-between">
          <Title order={5}>Span Inspector</Title>
          <Badge color={span.status === 'error' ? 'red' : 'teal'}>{span.status}</Badge>
        </Group>

        <Stack gap={4}>
          <Text size="xs" c="dimmed">
            Span ID: <Code>{span.id}</Code>
          </Text>
          <Text size="xs" c="dimmed">
            Parent Span ID: <Code>{span.parent_id ?? 'null (root)'}</Code>
          </Text>
          <Text size="xs" c="dimmed">
            Started At: <Code>{span.started_at}</Code>
          </Text>
        </Stack>

        <Divider label={`Events (${events.length})`} labelPosition="left" />

        {events.length === 0 ? (
          <Text size="sm" c="dimmed">
            No events attached to this span.
          </Text>
        ) : (
          <Stack gap="xs">
            {events.map((ev) => (
              <Card key={ev.id} withBorder p="xs" radius="sm">
                <Stack gap={4}>
                  <Group justify="space-between">
                    <Badge size="xs" variant="light">
                      {ev.event_type}
                    </Badge>
                    <Text size="xs" c="dimmed" ff="monospace">
                      {ev.timestamp}
                    </Text>
                  </Group>
                  <Text size="xs" c="dimmed">
                    Event ID: <Code>{ev.id}</Code> · Schema v{ev.schema_version}
                  </Text>
                  <Text size="xs" c="dimmed" ff="monospace">
                    Ingested: {ev.ingested_at || 'unavailable'}
                  </Text>
                  <Code block>{formatAttributesJson(ev.attributes_json)}</Code>
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
