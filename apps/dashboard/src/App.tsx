import { Skeleton, Stack, Text } from '@mantine/core';
import { lazy, Suspense, useState } from 'react';
import { useAgentTraceData } from './hooks/useAgentTraceData';
import { DashboardLayout, type NavTab } from './layouts/DashboardLayout';
import { OverviewPage } from './pages/OverviewPage';

const ProjectsPage = lazy(() => import('./pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage })));
const SessionsPage = lazy(() => import('./pages/SessionsPage').then((module) => ({ default: module.SessionsPage })));
const TracesPage = lazy(() => import('./pages/TracesPage').then((module) => ({ default: module.TracesPage })));
const TraceDetailPage = lazy(() => import('./pages/TraceDetailPage').then((module) => ({ default: module.TraceDetailPage })));
const IntelligencePage = lazy(() => import('./pages/IntelligencePage').then((module) => ({ default: module.IntelligencePage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const LivePage = lazy(() => import('./pages/LivePage').then((module) => ({ default: module.LivePage })));

function PageLoading() {
  return (
    <Stack gap='md' role='status' aria-label='Loading view' aria-busy='true'>
      <Text size='sm' c='dimmed' aria-live='polite'>Loading view…</Text>
      <Skeleton height={42} width='42%' />
      <Skeleton height={180} />
      <Skeleton height={260} />
    </Stack>
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [sessionFilter, setSessionFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const { health, healthError, metrics, loading, refreshing, lastUpdated, loadError, refreshOverview } = useAgentTraceData();

  const handleSelectTab = (tab: NavTab) => {
    setSelectedTraceId(null);
    if (tab !== 'traces') setSessionFilter(null);
    if (tab !== 'sessions') setProjectFilter(null);
    setActiveTab(tab);
  };

  return (
    <DashboardLayout
      activeTab={activeTab}
      selectedTraceId={selectedTraceId}
      metrics={metrics}
      onSelectTab={handleSelectTab}
      health={health}
      healthError={healthError}
    >
      <Suspense fallback={<PageLoading />}>
        {selectedTraceId ? (
          <TraceDetailPage liveVersion={metrics?.total_events ?? 0} traceId={selectedTraceId} onBack={() => setSelectedTraceId(null)} />
        ) : activeTab === 'overview' ? (
          <OverviewPage
            metrics={metrics}
            loading={loading}
            refreshing={refreshing}
            lastUpdated={lastUpdated}
            error={loadError}
            health={health}
            healthError={healthError}
            onNavigate={handleSelectTab}
            onRefresh={refreshOverview}
          />
        ) : activeTab === 'live' ? (
          <LivePage onSelectTrace={setSelectedTraceId} />
        ) : activeTab === 'projects' ? (
          <ProjectsPage liveVersion={metrics?.total_events ?? 0} onSelectProject={(pid) => { setProjectFilter(pid); setActiveTab('sessions'); }} />
        ) : activeTab === 'sessions' ? (
          <SessionsPage liveVersion={metrics?.total_events ?? 0}
            projectFilter={projectFilter}
            onClearProjectFilter={() => setProjectFilter(null)}
            onSelectSession={(sid) => { setSessionFilter(sid); setActiveTab('traces'); }}
          />
        ) : activeTab === 'errors' ? (
          <TracesPage liveVersion={metrics?.total_events ?? 0} title='Error Traces' sessionFilter={null} forcedStatus='error' onClearSessionFilter={() => setSessionFilter(null)} onSelectTrace={setSelectedTraceId} />
        ) : activeTab === 'intelligence' ? (
          <IntelligencePage />
        ) : activeTab === 'settings' ? (
          <SettingsPage health={health} onSessionDeleted={() => { void refreshOverview(); }} />
        ) : (
          <TracesPage liveVersion={metrics?.total_events ?? 0} title='Traces' sessionFilter={sessionFilter} onClearSessionFilter={() => setSessionFilter(null)} onSelectTrace={setSelectedTraceId} />
        )}
      </Suspense>
    </DashboardLayout>
  );
}
