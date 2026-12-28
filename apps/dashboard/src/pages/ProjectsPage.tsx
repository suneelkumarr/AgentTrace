import { Alert, Button, Group, Skeleton, Stack, Table, Text, Title } from '@mantine/core';
import type { ProjectSummary } from '../types/trace';

interface ProjectsPageProps {
  projects: ProjectSummary[];
  loading: boolean;
  error: string | null;
  onSelectProject: (projectId: string) => void;
}

export function ProjectsPage({
  projects,
  loading,
  error,
  onSelectProject,
}: ProjectsPageProps) {
  return (
    <Stack gap="md">
      <Group justify="space-between">
        <Title order={3}>Projects</Title>
        <Text size="sm" c="dimmed">
          Local workspace projects
        </Text>
      </Group>

      {error && (
        <Alert color="red" title="Failed to load projects">
          {error}
        </Alert>
      )}

      {loading ? (
        <Stack gap="xs">
          <Skeleton height={36} />
          <Skeleton height={36} />
        </Stack>
      ) : projects.length === 0 ? (
        <Text c="dimmed" size="sm">
          No projects recorded yet.
        </Text>
      ) : (
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Project ID</Table.Th>
              <Table.Th>Name</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {projects.map((p) => (
              <Table.Tr key={p.id}>
                <Table.Td ff="monospace">{p.id}</Table.Td>
                <Table.Td>{p.name}</Table.Td>
                <Table.Td>
                  <Button size="xs" variant="subtle" onClick={() => onSelectProject(p.id)}>
                    View Sessions
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Stack>
  );
}
