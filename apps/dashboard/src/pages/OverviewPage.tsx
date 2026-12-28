import { Alert, Card, Group, SimpleGrid, Skeleton, Stack, Text, Title } from '@mantine/core';
import type { OverviewMetrics } from '../types/trace';

interface OverviewPageProps {
  metrics: OverviewMetrics | null;
  loading: boolean;
  error: string | null;
}

export function OverviewPage({ metrics, loading, error }: OverviewPageProps) {
  if (error) {
    return (
      <Alert color="red" title="Failed to load overview metrics">
        {error}
      </Alert>
    );
  }

  const cards = [
    { label: 'Projects', value: metrics?.total_projects ?? 0 },
    { label: 'Sessions', value: metrics?.total_sessions ?? 0 },
    { label: 'Traces', value: metrics?.total_traces ?? 0 },
    { label: 'Error Traces', value: metrics?.error_traces ?? 0, error: true },
    { label: 'Spans', value: metrics?.total_spans ?? 0 },
    { label: 'Events', value: metrics?.total_events ?? 0 },
  ];

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Title order={3}>Overview</Title>
        <Text size="sm" c="dimmed">
          Observed local SQLite telemetry
        </Text>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
        {cards.map((item) => (
          <Card key={item.label} withBorder p="md">
            <Text size="xs" tt="uppercase" fw={700} c="dimmed">
              {item.label}
            </Text>
            {loading ? (
              <Skeleton height={32} mt="xs" width="40%" />
            ) : (
              <Text
                size="xl"
                fw={700}
                mt="xs"
                c={item.error && item.value > 0 ? 'red' : undefined}
              >
                {item.value}
              </Text>
            )}
          </Card>
        ))}
      </SimpleGrid>
    </Stack>
  );
}
