import { ActionIcon, Badge, Button, Group, Paper, Progress, Select, SimpleGrid, Slider, Stack, Text, Title, Tooltip } from '@mantine/core';
import { IconAlertTriangle, IconPlayerPause, IconPlayerPlay, IconPlayerSkipBack, IconPlayerSkipForward, IconRefresh } from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  clampReplayIndex,
  findNextErrorIndex,
  formatReplayOffset,
  replayDelayMs,
  summarizeReplay,
  type ReplayStep,
} from '../services/replay';
import { formatDateTime, formatDurationMs, formatNumber, IdText, StatusBadge } from './ui';

interface ExecutionReplayProps {
  steps: ReplayStep[];
  spanIds: Set<string>;
  onStepChange: (step: ReplayStep | null) => void;
  onSelectSpan: (spanId: string) => void;
}

const SPEED_OPTIONS = [
  { value: '0.5', label: '0.5×' },
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
  { value: '4', label: '4×' },
];

function categoryLabel(step: ReplayStep): string {
  return step.category.charAt(0).toUpperCase() + step.category.slice(1);
}

export function ExecutionReplay({ steps, spanIds, onStepChange, onSelectSpan }: ExecutionReplayProps) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState('1');
  const currentEventIdRef = useRef<string | null>(null);

  const currentIndex = clampReplayIndex(index, steps.length);
  const current = steps[currentIndex] ?? null;
  const summary = useMemo(() => summarizeReplay(steps, currentIndex), [steps, currentIndex]);
  const nextErrorIndex = useMemo(() => findNextErrorIndex(steps, currentIndex), [steps, currentIndex]);
  const progress = steps.length <= 1 ? 100 : (currentIndex / (steps.length - 1)) * 100;

  const visibleStart = Math.min(Math.max(currentIndex - 20, 0), Math.max(steps.length - 41, 0));
  const visibleSteps = steps.slice(visibleStart, visibleStart + 41);

  useEffect(() => {
    if (steps.length === 0) {
      setIndex(0);
      setPlaying(false);
      return;
    }
    const preservedIndex = currentEventIdRef.current ? steps.findIndex((step) => step.event.id === currentEventIdRef.current) : -1;
    if (preservedIndex >= 0) setIndex(preservedIndex);
    else setIndex((value) => clampReplayIndex(value, steps.length));
  }, [steps]);

  useEffect(() => {
    currentEventIdRef.current = current?.event.id ?? null;
    onStepChange(current);
    if (current && spanIds.has(current.spanId)) onSelectSpan(current.spanId);
  }, [current, onSelectSpan, onStepChange, spanIds]);

  useEffect(() => {
    if (!playing || !current) return;
    if (currentIndex >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const next = steps[currentIndex + 1];
    const timer = window.setTimeout(() => setIndex(currentIndex + 1), replayDelayMs(current, next, Number(speed)));
    return () => window.clearTimeout(timer);
  }, [current, currentIndex, playing, speed, steps]);

  const goTo = (nextIndex: number) => {
    setPlaying(false);
    setIndex(clampReplayIndex(nextIndex, steps.length));
  };

  const togglePlayback = () => {
    if (steps.length <= 1) return;
    if (!playing && currentIndex >= steps.length - 1) setIndex(0);
    setPlaying((value) => !value);
  };

  if (!current) {
    return (
      <Paper withBorder p='lg' className='surface-card'>
        <Stack gap='xs'>
          <Text className='eyebrow'>Execution replay</Text>
          <Title order={2} style={{ fontSize: 20 }}>No events to replay</Title>
          <Text size='sm' c='dimmed'>This trace has spans but no stored events available for chronological replay.</Text>
        </Stack>
      </Paper>
    );
  }

  return (
    <Paper withBorder p='lg' className='surface-card' aria-label='Execution replay'>
      <Stack gap='md'>
        <Group justify='space-between' align='flex-start' wrap='wrap' gap='md'>
          <Stack gap={3} miw={0}>
            <Text className='eyebrow'>Execution replay</Text>
            <Title order={2} style={{ fontSize: 20 }}>Step {formatNumber(currentIndex + 1)} of {formatNumber(steps.length)}</Title>
            <Text size='sm' c='dimmed'>Play or scrub through stored events in chronological order. The waterfall and inspector follow the current step.</Text>
          </Stack>
          <Group gap='xs' wrap='wrap'>
            <Badge variant='light' color={current.isError ? 'red' : 'brand'}>{categoryLabel(current)}</Badge>
            <StatusBadge status={current.status} />
            <Badge variant='default'>{formatReplayOffset(current.offsetMs)}</Badge>
          </Group>
        </Group>

        <Group gap='sm' wrap='wrap' align='center'>
          <Tooltip label='Restart replay' withArrow>
            <ActionIcon size='lg' variant='default' aria-label='Restart replay' onClick={() => { setIndex(0); setPlaying(steps.length > 1); }}>
              <IconRefresh size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label='Previous step' withArrow>
            <ActionIcon size='lg' variant='default' aria-label='Previous replay step' disabled={currentIndex === 0} onClick={() => goTo(currentIndex - 1)}>
              <IconPlayerSkipBack size={18} />
            </ActionIcon>
          </Tooltip>
          <Button
            leftSection={playing ? <IconPlayerPause size={16} /> : <IconPlayerPlay size={16} />}
            disabled={steps.length <= 1}
            onClick={togglePlayback}
            aria-label={playing ? 'Pause execution replay' : 'Play execution replay'}
          >
            {playing ? 'Pause' : currentIndex >= steps.length - 1 ? 'Replay' : 'Play'}
          </Button>
          <Tooltip label='Next step' withArrow>
            <ActionIcon size='lg' variant='default' aria-label='Next replay step' disabled={currentIndex >= steps.length - 1} onClick={() => goTo(currentIndex + 1)}>
              <IconPlayerSkipForward size={18} />
            </ActionIcon>
          </Tooltip>
          <Button
            variant='light'
            color='red'
            leftSection={<IconAlertTriangle size={15} />}
            disabled={nextErrorIndex < 0}
            onClick={() => goTo(nextErrorIndex)}
          >
            Jump to error
          </Button>
          <Select
            aria-label='Replay speed'
            data={SPEED_OPTIONS}
            value={speed}
            onChange={(value) => setSpeed(value ?? '1')}
            w={92}
            allowDeselect={false}
          />
        </Group>

        <Stack gap={6}>
          <Slider
            aria-label='Replay step'
            min={0}
            max={Math.max(steps.length - 1, 0)}
            step={1}
            value={currentIndex}
            disabled={steps.length <= 1}
            onChange={goTo}
            label={(value) => `Step ${value + 1}`}
          />
          <Progress value={progress} size='sm' radius='xl' aria-label='Replay progress' />
        </Stack>

        <Paper withBorder p='md' radius='md' style={{ background: 'rgba(148, 163, 184, 0.045)' }}>
          <Stack gap='sm'>
            <Group justify='space-between' wrap='wrap' gap='md'>
              <Stack gap={3} miw={0}>
                <Text fw={720} aria-live='polite' style={{ overflowWrap: 'anywhere' }}>{current.label}</Text>
                <Text size='xs' c='dimmed'>{current.event.event_type} · {formatDateTime(current.event.timestamp)}</Text>
              </Stack>
              <IdText value={current.event.id} maxWidth={320} />
            </Group>
            {current.detail && (
              <Text size='sm' ff='monospace' style={{ overflowWrap: 'anywhere' }}>{current.detail}</Text>
            )}
            <Group gap='xs' wrap='wrap'>
              {current.durationMs !== null && <Badge variant='default'>Duration {formatDurationMs(current.durationMs)}</Badge>}
              {(current.inputTokens > 0 || current.outputTokens > 0) && (
                <Badge variant='default'>{formatNumber(current.inputTokens)} input · {formatNumber(current.outputTokens)} output tokens</Badge>
              )}
              <Badge variant='outline' color='gray'>Span {current.spanId}</Badge>
            </Group>
          </Stack>
        </Paper>

        <SimpleGrid cols={{ base: 2, sm: 3, lg: 6 }} spacing='sm'>
          <Stack gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Shown</Text><Text fw={720}>{formatNumber(summary.steps)}</Text></Stack>
          <Stack gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Errors</Text><Text fw={720}>{formatNumber(summary.errors)}</Text></Stack>
          <Stack gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Commands</Text><Text fw={720}>{formatNumber(summary.commands)}</Text></Stack>
          <Stack gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>File changes</Text><Text fw={720}>{formatNumber(summary.fileChanges)}</Text></Stack>
          <Stack gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Tokens</Text><Text fw={720}>{summary.inputTokens + summary.outputTokens > 0 ? `${formatNumber(summary.inputTokens)} in / ${formatNumber(summary.outputTokens)} out` : '—'}</Text></Stack>
          <Stack gap={2}><Text size='xs' c='dimmed' tt='uppercase' fw={700}>Timed duration</Text><Text fw={720}>{summary.timedSteps > 0 ? formatDurationMs(summary.totalDurationMs) : '—'}</Text></Stack>
        </SimpleGrid>

        <Stack gap='xs'>
          <Group justify='space-between' wrap='wrap'>
            <Text size='xs' c='dimmed' tt='uppercase' fw={700}>Steps</Text>
            {steps.length > visibleSteps.length && (
              <Text size='xs' c='dimmed'>Showing {formatNumber(visibleStart + 1)}–{formatNumber(visibleStart + visibleSteps.length)} of {formatNumber(steps.length)}</Text>
            )}
          </Group>
          <Group gap={6} wrap='wrap'>
            {visibleSteps.map((step) => (
              <Button
                key={step.event.id}
                size='compact-xs'
                variant={step.index === currentIndex ? 'filled' : 'default'}
                color={step.isError ? 'red' : 'brand'}
                aria-label={`Go to replay step ${step.index + 1}: ${step.label}`}
                aria-current={step.index === currentIndex ? 'step' : undefined}
                title={step.label}
                onClick={() => goTo(step.index)}
              >
                {step.index + 1}
              </Button>
            ))}
          </Group>
        </Stack>
      </Stack>
    </Paper>
  );
}
