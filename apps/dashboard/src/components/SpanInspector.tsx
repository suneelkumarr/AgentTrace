import { ActionIcon, Badge, CopyButton, Divider, Group, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title, Tooltip } from '@mantine/core';
import { IconCheck, IconCopy, IconTimeline } from '@tabler/icons-react';
import { EmptyState, formatDateTime, IdText, StatusBadge } from './ui';
import { formatAttributesJson, type SpanTreeRow } from '../services/spanTree';

export function SpanInspector({ row }: { row: SpanTreeRow | null }) {
  if (!row) {
    return <EmptyState icon={<IconTimeline size={22} />} title='Select a span' description='Choose a span from the waterfall to inspect execution metadata, attached events, and redacted attributes.' />;
  }
  const { span, events } = row;
  return (
    <Paper withBorder p='lg' className='surface-card inspector-card'>
      <Stack gap='md'>
        <Group justify='space-between' align='flex-start' wrap='nowrap'>
          <Stack gap={2} miw={0}>
            <Text className='eyebrow'>Span inspector</Text>
            <Title order={2} title={span.name} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{span.name}</Title>
          </Stack>
          <StatusBadge status={span.status} />
        </Group>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing='md'>
          <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Span ID</Text><IdText value={span.id} maxWidth={250} /></Stack>
          <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Parent span</Text>{span.parent_id ? <IdText value={span.parent_id} maxWidth={250} /> : <Text size='sm'>Root span</Text>}</Stack>
          <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Started</Text><Text size='sm' title={span.started_at}>{formatDateTime(span.started_at)}</Text></Stack>
          <Stack gap={3}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Attached events</Text><Text size='sm' fw={650}>{events.length}</Text></Stack>
        </SimpleGrid>
        <Divider label={`Events (${events.length})`} labelPosition='left' />
        {events.length === 0 ? (
          <Text size='sm' c='dimmed'>No events are attached to this span.</Text>
        ) : (
          <Stack gap='sm'>
            {events.map((event) => {
              const attributes = formatAttributesJson(event.attributes_json);
              return (
                <Paper key={event.id} withBorder p='md' radius='md' style={{ background: 'rgba(148, 163, 184, 0.045)' }}>
                  <Stack gap='sm'>
                    <Group justify='space-between' wrap='nowrap'>
                      <Badge size='sm' variant='light' color='brand'>{event.event_type}</Badge>
                      <Text size='xs' c='dimmed' title={event.timestamp}>{formatDateTime(event.timestamp)}</Text>
                    </Group>
                    <Stack gap={2}>
                      <IdText value={event.id} maxWidth={320} />
                      <Text size='xs' c='dimmed'>Schema v{event.schema_version} · Ingested {event.ingested_at ? formatDateTime(event.ingested_at) : 'unavailable'}</Text>
                    </Stack>
                    <Stack gap={5}>
                      <Group justify='space-between'>
                        <Text size='xs' c='dimmed' tt='uppercase' fw={700}>Redacted attributes</Text>
                        <CopyButton value={attributes} timeout={1800}>
                          {({ copied, copy }) => (
                            <Tooltip label={copied ? 'Copied' : 'Copy attributes'} withArrow>
                              <ActionIcon size='sm' variant='subtle' color={copied ? 'teal' : 'gray'} aria-label='Copy event attributes' onClick={copy}>
                                {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </CopyButton>
                      </Group>
                      <pre className='code-block'>{attributes}</pre>
                    </Stack>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
        <Group gap='xs'>
          <ThemeIcon size={26} radius='sm' variant='light' color='teal'><IconCheck size={14} /></ThemeIcon>
          <Text size='xs' c='dimmed'>Attributes shown here are the values stored after redaction.</Text>
        </Group>
      </Stack>
    </Paper>
  );
}
