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

  const {
    health,
    healthError,
    metrics,
    projects,
    sessions,
    setSessions,
    traces,
    setTraces,
    loading,
    loadError,
  } = useAgentTraceData();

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
          projects={projects}
          loading={loading}
          error={loadError}
          onSelectProject={(pid) => {
            setProjectFilter(pid);
            setActiveTab('sessions');
          }}
        />
      ) : activeTab === 'sessions' ? (
        <SessionsPage
          initialSessions={sessions}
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
          initialTraces={traces.filter((t) => t.status === 'error')}
          sessionFilter={null}
          forcedStatus="error"
          onClearSessionFilter={() => setSessionFilter(null)}
          onSelectTrace={setSelectedTraceId}
        />
      ) : activeTab === 'intelligence' ? (
        <IntelligencePage sessions={sessions} />
      ) : activeTab === 'settings' ? (
        <SettingsPage
          health={health}
          sessions={sessions}
          onSessionDeleted={(sid) => {
            setSessions((prev) => prev.filter((s) => s.id !== sid));
            setTraces((prev) => prev.filter((t) => t.session_id !== sid));
          }}
        />
      ) : (
        <TracesPage
          title="Traces"
          initialTraces={traces}
          sessionFilter={sessionFilter}
          onClearSessionFilter={() => setSessionFilter(null)}
          onSelectTrace={setSelectedTraceId}
        />
      )}
    </DashboardLayout>
  );
}
