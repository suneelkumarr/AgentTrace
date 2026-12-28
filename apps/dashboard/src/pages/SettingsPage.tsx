import { Alert, Badge, Button, Card, Group, Stack, Text, Title } from '@mantine/core';
import { useState } from 'react';
import { SessionPicker } from '../components/SessionPicker';
import { deleteSession } from '../services/api';
import type { HealthResponse } from '../types/trace';

interface SettingsPageProps {
  health: HealthResponse | null;
  onSessionDeleted: () => void;
}

export function SettingsPage({ health, onSessionDeleted }: SettingsPageProps) {
  const [targetSession, setTargetSession] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!targetSession) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const deleted = await deleteSession(targetSession);
      setStatusMsg(`Deleted session '${targetSession}' (${deleted} events removed).`);
      setTargetSession(null);
      setRefreshKey((key) => key + 1);
      onSessionDeleted();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete session');
    }
  };

  return (
    <Stack gap="md">
      <Title order={3}>Settings &amp; Retention</Title>

      <Card withBorder p="md">
        <Stack gap="xs">
          <Title order={5}>Local-First Privacy Defaults</Title>
          <Group gap="xs">
            <Badge color="teal">Localhost Binding: 127.0.0.1:8080</Badge>
            <Badge color="teal">Pre-Persistence Secret Redaction: Enabled</Badge>
            <Badge color="blue">
              Core: {health ? `${health.service} v${health.version}` : 'Offline'}
            </Badge>
          </Group>
          <Text size="sm" c="dimmed">
            Traces remain on your machine in SQLite. API keys, tokens, cookies, and authorization headers are redacted before persistence.
          </Text>
        </Stack>
      </Card>

      <Card withBorder p="md">
        <Stack gap="sm">
          <Title order={5}>Session Retention &amp; Deletion</Title>
          <Text size="sm" c="dimmed">
            Permanently remove a session and its traces, spans, and events from local SQLite storage.
          </Text>
          <Group align="flex-start">
            <SessionPicker
              value={targetSession}
              onChange={setTargetSession}
              placeholder="Search session to delete"
              refreshKey={refreshKey}
              width={360}
            />
            <Button color="red" disabled={!targetSession} onClick={handleDelete}>
              Delete Session
            </Button>
          </Group>
          {statusMsg && <Alert color="teal">{statusMsg}</Alert>}
          {errorMsg && <Alert color="red">{errorMsg}</Alert>}
        </Stack>
      </Card>
    </Stack>
  );
}
