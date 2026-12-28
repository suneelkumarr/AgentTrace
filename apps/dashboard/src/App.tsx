import { useState } from 'react';
import { useAgentTraceData } from './hooks/useAgentTraceData';
import { DashboardLayout, type NavTab } from './layouts/DashboardLayout';
import { IntelligencePage } from './pages/IntelligencePage';
import { OverviewPage } from './pages/OverviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { SessionsPage } from './pages/SessionsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TraceDetailPage } from './pages/TraceDetailPage';
import { TracesPage } from './pages/TracesPage';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [sessionFilter, setSessionFilter] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);

  const { health, healthError, metrics, loading, loadError, refreshOverview } =
    useAgentTraceData();

  const handleSelectTab = (tab: NavTab) => {
    setSelectedTraceId(null);
    if (tab !== 'traces') setSessionFilter(null);
    if (tab !== 'sessions') setProjectFilter(null);
    setActiveTab(tab);
  };

  return (
    <DashboardLayout
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      health={health}
      healthError={healthError}
    >
      {selectedTraceId ? (
        <TraceDetailPage
          traceId={selectedTraceId}
          onBack={() => setSelectedTraceId(null)}
        />
      ) : activeTab === 'overview' ? (
        <OverviewPage metrics={metrics} loading={loading} error={loadError} />
      ) : activeTab === 'projects' ? (
        <ProjectsPage
          onSelectProject={(pid) => {
            setProjectFilter(pid);
            setActiveTab('sessions');
          }}
        />
      ) : activeTab === 'sessions' ? (
        <SessionsPage
          projectFilter={projectFilter}
          onClearProjectFilter={() => setProjectFilter(null)}
          onSelectSession={(sid) => {
            setSessionFilter(sid);
            setActiveTab('traces');
          }}
        />
      ) : activeTab === 'errors' ? (
        <TracesPage
          title="Error Traces"
          sessionFilter={null}
          forcedStatus="error"
          onClearSessionFilter={() => setSessionFilter(null)}
          onSelectTrace={setSelectedTraceId}
        />
      ) : activeTab === 'intelligence' ? (
        <IntelligencePage />
      ) : activeTab === 'settings' ? (
        <SettingsPage
          health={health}
          onSessionDeleted={() => {
            void refreshOverview();
          }}
        />
      ) : (
        <TracesPage
          title="Traces"
          sessionFilter={sessionFilter}
          onClearSessionFilter={() => setSessionFilter(null)}
          onSelectTrace={setSelectedTraceId}
        />
      )}
    </DashboardLayout>
  );
}
