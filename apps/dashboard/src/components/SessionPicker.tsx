import { Alert, Button, Group, Select, Stack, Text } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import { fetchSessions } from '../services/api';
import type { SessionSummary } from '../types/trace';

const PAGE_SIZE = 20;

interface SessionPickerProps {
  value: string | null;
  onChange: (sessionId: string | null) => void;
  placeholder: string;
  label?: string;
  autoSelectFirst?: boolean;
  refreshKey?: number;
  width?: number;
}

export function SessionPicker({ value, onChange, placeholder, label = 'Session', autoSelectFirst = false, refreshKey = 0, width = 340 }: SessionPickerProps) {
  const [search, setSearch] = useState('');
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const querySearch = selectedLabel && search === selectedLabel ? '' : search;
  const [debouncedSearch] = useDebouncedValue(querySearch, 250);
  const [page, setPage] = useState(0);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { setPage(0); }, [debouncedSearch, refreshKey]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchSessions({ q: debouncedSearch.trim() || undefined, limit: PAGE_SIZE, offset: page * PAGE_SIZE })
      .then((rows) => {
        if (cancelled) return;
        setSessions(rows);
        if (autoSelectFirst && !value && rows[0]) {
          setSelectedLabel(`${rows[0].id} (${rows[0].project_id})`);
          onChange(rows[0].id);
        }
      })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load sessions'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [autoSelectFirst, debouncedSearch, onChange, page, refreshKey, value]);

  const options = sessions.map((session) => ({ value: session.id, label: `${session.id} (${session.project_id})` }));
  if (value && selectedLabel && !options.some((option) => option.value === value)) options.unshift({ value, label: selectedLabel });

  return (
    <Stack gap={6} style={{ width: `min(100%, ${width}px)` }}>
      <Select
        label={label}
        aria-label={label}
        placeholder={placeholder}
        data={options}
        value={value}
        onChange={(nextValue) => {
          const selected = sessions.find((session) => session.id === nextValue);
          setSelectedLabel(selected ? `${selected.id} (${selected.project_id})` : null);
          onChange(nextValue);
        }}
        searchable
        clearable={!autoSelectFirst}
        onSearchChange={setSearch}
        nothingFoundMessage={loading ? 'Loading sessions…' : 'No sessions found'}
      />
      {error && <Alert color='red' title='Failed to load sessions'>{error}</Alert>}
      {(page > 0 || sessions.length === PAGE_SIZE) && (
        <Group justify='space-between'>
          <Text size='xs' c='dimmed'>Page {page + 1} · {sessions.length} sessions</Text>
          <Group gap='xs'>
            <Button size='xs' variant='default' disabled={page === 0} aria-label='Previous page of sessions' leftSection={<IconChevronLeft size={13} />} onClick={() => setPage((current) => current - 1)}>Previous</Button>
            <Button size='xs' variant='default' disabled={sessions.length < PAGE_SIZE} aria-label='Next page of sessions' rightSection={<IconChevronRight size={13} />} onClick={() => setPage((current) => current + 1)}>Next</Button>
          </Group>
        </Group>
      )}
    </Stack>
  );
}
