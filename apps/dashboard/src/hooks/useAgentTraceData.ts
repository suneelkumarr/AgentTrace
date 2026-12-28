import { useCallback, useEffect, useState } from 'react';
import { fetchHealth, fetchOverview } from '../services/api';
import type { HealthResponse, OverviewMetrics } from '../types/trace';

export function useAgentTraceData() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshOverview = useCallback(async () => {
    try {
      setMetrics(await fetchOverview());
      setLoadError(null);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load overview');
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    Promise.allSettled([fetchHealth(), fetchOverview()])
      .then(([healthRes, overviewRes]) => {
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
    loading,
    loadError,
    refreshOverview,
  };
}
