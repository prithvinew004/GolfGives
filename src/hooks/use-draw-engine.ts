"use client";

import { useCallback, useState } from "react";
import {
  executeDraw as executeDrawService,
  fetchDrawResults,
  type ExecuteDrawResponse,
  type DrawResultResponse,
} from "@/lib/services/draws";

export function useDrawEngine() {
  const [executing, setExecuting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ExecuteDrawResponse | null>(null);
  const [drawDetails, setDrawDetails] = useState<DrawResultResponse | null>(null);

  const runDraw = useCallback(async (drawId: string) => {
    try {
      setExecuting(true);
      setError(null);
      const result = await executeDrawService(drawId);
      setLastResult(result);
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Draw execution failed";
      setError(msg);
      throw err;
    } finally {
      setExecuting(false);
    }
  }, []);

  const loadResults = useCallback(async (drawId: string) => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchDrawResults(drawId);
      setDrawDetails(data);
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load results";
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { runDraw, loadResults, executing, loading, error, lastResult, drawDetails };
}
