import { useEffect, useState } from 'react';
import {
  fetchHealth,
  fetchOverview,
  fetchProjects,
  fetchSessions,
  fetchTraces,
} from '../services/api';
import type {
  HealthResponse,
  OverviewMetrics,
  ProjectSummary,
  SessionSummary,
  TraceSummary,
} from '../types/trace';

export function useAgentTraceData() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [traces, setTraces] = useState<TraceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    Promise.allSettled([
      fetchHealth(),
      fetchOverview(),
      fetchProjects(100, 0),
      fetchSessions({ limit: 100 }),
      fetchTraces({ limit: 100 }),
    ])
      .then(([healthRes, overviewRes, projectsRes, sessionsRes, tracesRes]) => {
        if (cancelled) return;

        if (healthRes.status === 'fulfilled') {
          setHealth(healthRes.value);
          setHealthError(null);
        } else {
          setHealth(null);
          setHealthError(
            healthRes.reason instanceof Error
              ? healthRes.reason.message
              : 'Health check failed',
          );
        }

        if (overviewRes.status === 'fulfilled') {
          setMetrics(overviewRes.value);
        } else {
          setLoadError(
            overviewRes.reason instanceof Error
              ? overviewRes.reason.message
              : 'Failed to load overview',
          );
        }

        if (projectsRes.status === 'fulfilled') setProjects(projectsRes.value);
        if (sessionsRes.status === 'fulfilled') setSessions(sessionsRes.value);
        if (tracesRes.status === 'fulfilled') setTraces(tracesRes.value);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return {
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
  };
}
