import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchHealth, fetchOverview } from '../services/api';
import type { HealthResponse, OverviewMetrics } from '../types/trace';

const LIVE_POLL_MS = 5000;

export function useAgentTraceData() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (!silent) setRefreshing(true);
    try {
      const [healthRes, overviewRes] = await Promise.allSettled([fetchHealth(), fetchOverview()]);

      if (healthRes.status === 'fulfilled') {
        setHealth(healthRes.value);
        setHealthError(null);
      } else {
        setHealth(null);
        setHealthError(healthRes.reason instanceof Error ? healthRes.reason.message : 'Health check failed');
      }

      if (overviewRes.status === 'fulfilled') {
        setMetrics(overviewRes.value);
        setLastUpdated(new Date());
        setLoadError(null);
      } else {
        setLoadError(overviewRes.reason instanceof Error ? overviewRes.reason.message : 'Failed to load overview');
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const refreshOverview = useCallback(async () => {
    await load(false);
  }, [load]);

  useEffect(() => {
    void load(true);
  }, [load]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!document.hidden) void load(true);
    }, LIVE_POLL_MS);
    return () => window.clearInterval(interval);
  }, [load]);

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
