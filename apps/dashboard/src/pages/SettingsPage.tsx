import { Alert, Badge, Button, Code, Group, Modal, Paper, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertTriangle, IconCheck, IconDatabase, IconLock, IconShieldCheck, IconTrash } from '@tabler/icons-react';
import { useState } from 'react';
import { SessionPicker } from '../components/SessionPicker';
import { PageHeader } from '../components/ui';
import { deleteSession } from '../services/api';
import type { HealthResponse } from '../types/trace';

interface SettingsPageProps { health: HealthResponse | null; onSessionDeleted: () => void; }

export function SettingsPage({ health, onSessionDeleted }: SettingsPageProps) {
  const [targetSession, setTargetSession] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!targetSession || deleting) return;
    setDeleting(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const deleted = await deleteSession(targetSession);
      setStatusMsg(`Deleted session ${targetSession} (${deleted} events removed).`);
      setTargetSession(null);
      setConfirmOpen(false);
      setRefreshKey((key) => key + 1);
      onSessionDeleted();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete session');
    } finally {
      setDeleting(false);
    }
  };

  const posture = [
    { icon: <IconLock size={20} />, title: 'Localhost by default', description: 'The core binds to 127.0.0.1:8080 unless wider binding is explicitly configured.', badge: '127.0.0.1:8080' },
    { icon: <IconShieldCheck size={20} />, title: 'Redaction before persistence', description: 'API keys, tokens, cookies, authorization headers, and common secret formats are removed before SQLite storage.', badge: 'Enabled' },
    { icon: <IconDatabase size={20} />, title: 'Local SQLite storage', description: 'Projects, sessions, traces, spans, and events remain in the local database file.', badge: health ? `${health.service} v${health.version}` : 'Core offline' },
  ];

  return (
    <Stack gap='lg'>
      <PageHeader eyebrow='System' title='Settings and retention' description='Review the local-first privacy posture and permanently remove session data when it is no longer needed.' />
      <SimpleGrid cols={{ base: 1, md: 3 }} spacing='md'>
        {posture.map((item) => (
          <Paper key={item.title} withBorder p='lg' className='surface-card'>
            <Stack gap='sm'>
              <Group justify='space-between'><ThemeIcon size={40} radius='md' variant='light' color='teal'>{item.icon}</ThemeIcon><Badge variant='light' color='teal'>{item.badge}</Badge></Group>
              <Title order={2} style={{ fontSize: 20 }}>{item.title}</Title>
              <Text size='sm' c='dimmed' lh={1.65}>{item.description}</Text>
            </Stack>
          </Paper>
        ))}
      </SimpleGrid>
      <Paper withBorder p='lg' className='surface-card danger-zone'>
        <Stack gap='md'>
          <Group gap='sm'>
            <ThemeIcon size={40} radius='md' variant='light' color='red'><IconTrash size={20} /></ThemeIcon>
            <Stack gap={2}><Title order={2} style={{ fontSize: 20 }}>Session retention and deletion</Title><Text size='sm' c='dimmed'>Permanently remove a session and its traces, spans, and events from local SQLite storage.</Text></Stack>
          </Group>
          <Group align='flex-end' wrap='wrap'>
            <SessionPicker value={targetSession} onChange={setTargetSession} label='Session to delete' placeholder='Search session to delete' refreshKey={refreshKey} width={460} />
            <Button color='red' leftSection={<IconTrash size={16} />} disabled={!targetSession} onClick={() => setConfirmOpen(true)}>Delete session</Button>
          </Group>
          {statusMsg && <Alert color='teal' icon={<IconCheck size={18} />}>{statusMsg}</Alert>}
          {errorMsg && <Alert color='red' icon={<IconAlertTriangle size={18} />}>{errorMsg}</Alert>}
        </Stack>
      </Paper>
      <Modal opened={confirmOpen} onClose={() => !deleting && setConfirmOpen(false)} title='Delete session permanently?' centered overlayProps={{ blur: 3 }}>
        <Stack gap='md'>
          <Alert color='red' icon={<IconAlertTriangle size={18} />}>This action cannot be undone. The session, its traces, spans, and events will be removed from local SQLite storage.</Alert>
          {targetSession && <Code block>{targetSession}</Code>}
          <Group justify='flex-end'>
            <Button variant='default' disabled={deleting} onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button color='red' leftSection={<IconTrash size={16} />} loading={deleting} onClick={() => void handleDelete()}>Delete permanently</Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
