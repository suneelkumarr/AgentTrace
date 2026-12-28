import { useCallback, useEffect, useState } from 'react';
import { fetchHealth, fetchOverview } from '../services/api';
import type { HealthResponse, OverviewMetrics } from '../types/trace';

export function useAgentTraceData() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshOverview = useCallback(async () => {
    setRefreshing(true);
    try {
      setMetrics(await fetchOverview());
      setLastUpdated(new Date());
      setLoadError(null);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load overview');
    } finally {
      setRefreshing(false);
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
          setLastUpdated(new Date());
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
    refreshing,
    lastUpdated,
    loadError,
    refreshOverview,
  };
}
