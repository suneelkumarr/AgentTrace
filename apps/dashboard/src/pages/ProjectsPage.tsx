import { ActionIcon, Alert, Badge, Button, Group, Paper, Skeleton, Stack, Table, Text, TextInput, ThemeIcon } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconAlertTriangle, IconArrowRight, IconDatabase, IconFolder, IconSearch, IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { EmptyState, IdText, PageHeader, PaginationControls } from '../components/ui';
import { fetchProjects } from '../services/api';
import type { ProjectSummary } from '../types/trace';

const PAGE_SIZE = 20;

export function ProjectsPage({ onSelectProject, liveVersion = 0 }: { onSelectProject: (projectId: string) => void; liveVersion?: number }) {
  const [search, setSearch] = useState('');
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const [page, setPage] = useState(0);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const hasLoadedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setPage(0); }, [debouncedSearch]);
  useEffect(() => {
    let cancelled = false;
    setLoading(!hasLoadedRef.current);
    setError(null);
    fetchProjects({ q: debouncedSearch.trim() || undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE })
      .then((rows) => { if (!cancelled) { setProjects(rows); hasLoadedRef.current = true; } })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load projects'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [debouncedSearch, page, liveVersion]);

  return (
    <Stack gap='lg'>
      <PageHeader eyebrow='Workspace' title='Projects' description='Projects represented in local AgentTrace storage. Open one to inspect its coding-agent sessions.' />
      <Paper withBorder p='sm' className='toolbar-card'>
        <Group justify='space-between' wrap='wrap'>
          <TextInput
            aria-label='Search projects'
            placeholder='Search projects…'
            leftSection={<IconSearch size={15} />}
            rightSection={search ? <ActionIcon variant='subtle' color='gray' aria-label='Clear search' onClick={() => setSearch('')}><IconX size={14} /></ActionIcon> : undefined}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            flex={1}
            maw={440}
            miw={240}
          />
          <Text size='xs' c='dimmed' aria-live='polite' aria-atomic='true'>{projects.length} shown · server-side search</Text>
        </Group>
      </Paper>
      {error && <Alert color='red' icon={<IconAlertTriangle size={18} />} title='Failed to load projects'>{error}</Alert>}
      {loading ? (
        <Paper withBorder p='lg' className='surface-card' role='status' aria-label='Loading projects' aria-busy='true'><Stack gap='sm'><Skeleton height={42} /><Skeleton height={42} /><Skeleton height={42} /></Stack></Paper>
      ) : projects.length === 0 ? (
        <EmptyState icon={<IconFolder size={22} />} title='No projects found' description={search ? 'Try a different search term.' : 'Import a coding-agent session or seed the demo data to create the first project.'} />
      ) : (
        <Paper withBorder p={0} className='surface-card' style={{ overflow: 'hidden' }}>
          <Table.ScrollContainer minWidth={760}>
            <Table className='data-table' highlightOnHover verticalSpacing='sm' horizontalSpacing='lg'>
              <Table.Caption className='sr-only'>Local projects</Table.Caption>
              <Table.Thead><Table.Tr><Table.Th>Project</Table.Th><Table.Th>Project ID</Table.Th><Table.Th>Storage</Table.Th><Table.Th ta='right'>Action</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>
                {projects.map((project) => (
                  <Table.Tr key={project.id}>
                    <Table.Td><Group gap='sm' wrap='nowrap'><ThemeIcon size={34} radius='md' variant='light' color='brand'><IconFolder size={17} /></ThemeIcon><Text fw={650} truncate>{project.name}</Text></Group></Table.Td>
                    <Table.Td><IdText value={project.id} /></Table.Td>
                    <Table.Td><Badge variant='light' color='gray' leftSection={<IconDatabase size={12} />}>Local SQLite</Badge></Table.Td>
                    <Table.Td ta='right'><Button size='xs' variant='light' rightSection={<IconArrowRight size={14} />} onClick={() => onSelectProject(project.id)}>View sessions</Button></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        </Paper>
      )}
      <PaginationControls page={page} count={projects.length} pageSize={PAGE_SIZE} label='projects' onPageChange={setPage} />
    </Stack>
  );
}
