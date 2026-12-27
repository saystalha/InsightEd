'use client';

import { useCallback, useEffect, useRef } from 'react';
import { ActivityCollector } from './ActivityCollector';
import { DROWSINESS_CONFIG as C } from './config';

export function useClassroomActivity({
  sessionId,
  studentId,
  startedAt,
  enabled,
}) {
  const collectorRef = useRef(null);

  useEffect(() => {
    if (!enabled || !startedAt || !sessionId || !studentId) {
      return;
    }

    const collector = new ActivityCollector(startedAt);

    collectorRef.current = collector;

    let active = true;
    let sending = false;

    // Temporary local queue for completed, unsent reports.
    const storageKey =
      `insighted_activity_${sessionId}_${studentId}_${startedAt}`;

    const pending = new Map();
    const controller = new AbortController();

    // Recover pending reports after a page refresh.
    try {
      const stored = JSON.parse(
        sessionStorage.getItem(storageKey) || '[]'
      );

      if (Array.isArray(stored)) {
        for (const report of stored) {
          if (Number.isSafeInteger(report?.intervalIndex)) {
            pending.set(report.intervalIndex, report);
          }
        }
      }
    } catch {
      // Continue with an in-memory queue if storage is unavailable.
    }

    function savePending() {
      try {
        if (pending.size === 0) {
          sessionStorage.removeItem(storageKey);
        } else {
          sessionStorage.setItem(
            storageKey,
            JSON.stringify([...pending.values()])
          );
        }
      } catch {
        // Keep pending reports in memory.
      }
    }

    async function sendPendingReports() {
      if (!active || sending || pending.size === 0) {
        return;
      }

      sending = true;

      try {
        for (const [index, report] of pending) {
          if (!active) break;

          const response = await fetch(
            `/api/classroom/${sessionId}/activity`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              signal: controller.signal,
              body: JSON.stringify({
                intervalIndex: report.intervalIndex,
                activePredictions: report.activePredictions,
                notActivePredictions:
                  report.notActivePredictions,
              }),
            }
          );

          const data = await response.json();

          if (!active) break;

          if (!response.ok || !data.success) {
            if (C.DEBUG_MODE) {
              console.warn(
                '[InsightEd] Activity report pending:',
                data.error
              );
            }

            break;
          }

          pending.delete(index);
          savePending();

          // TEMPORARY DEBUG: Successful database storage.
          if (C.DEBUG_MODE) {
            console.info(
              '[InsightEd] Activity report saved:',
              data.report
            );
          }
        }
      } catch (err) {
        if (active && C.DEBUG_MODE) {
          console.warn(
            '[InsightEd] Activity submission will retry:',
            err.message
          );
        }
      } finally {
        sending = false;
      }
    }

    // One early class vote. The original individual report still uses the full period.
    let acceptedIndex = -1;
    let pendingIndex = -1;
    let retryAt = 0;

    async function submitSnapshot() {
      const now = Date.now();
      const vote = collector.getClassroomSnapshot(now);
      if (!vote || vote.intervalIndex <= acceptedIndex ||
          pendingIndex === vote.intervalIndex || now < retryAt) return;
      const left = Date.parse(vote.intervalEnd) - now;
      if (left <= 0 || left > 10000) return;
      pendingIndex = vote.intervalIndex;
      retryAt = now + 1800;
      try {
        const response = await fetch(
          `/api/classroom/${sessionId}/activity`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              type: 'classroom-snapshot',
              intervalIndex: vote.intervalIndex,
              activePredictions: vote.activePredictions,
              notActivePredictions: vote.notActivePredictions,
            }),
          }
        );
        const data = await response.json();
        if (active && C.DEBUG_MODE && (!response.ok || !data.accepted)) {
          console.warn('[InsightEd] Class vote not accepted', vote.intervalIndex, response.status,
            data.error || 'Check cutoff, registration, or duplicate vote');
        }
        if (active && response.ok && data.accepted) {
          acceptedIndex = vote.intervalIndex;
          if (C.DEBUG_MODE) console.info('[InsightEd] Class vote accepted', acceptedIndex);
        }
      } catch (err) {
        if (active && C.DEBUG_MODE) console.warn('[InsightEd] Snapshot failed', err.message);
      } finally {
        pendingIndex = -1;
      }
    }

    const votingTimer = setInterval(() => {
      void submitSnapshot();
      const reports = collector.closeCompletedIntervals();

      for (const report of reports) {
        if (!pending.has(report.intervalIndex)) {
          pending.set(report.intervalIndex, report);
        }

        if (C.DEBUG_MODE) {
          console.info(
            '[InsightEd] 5-minute activity result:',
            report
          );
        }
      }

      if (reports.length > 0) {
        savePending();
        void sendPendingReports();
      }
    }, 1000);

    // Retry only if there are pending reports.
    const retryTimer = setInterval(() => {
      void sendPendingReports();
    }, 10000);

    void sendPendingReports();

    return () => {
      active = false;

      clearInterval(votingTimer);
      clearInterval(retryTimer);
      controller.abort();

      if (collectorRef.current === collector) {
        collectorRef.current = null;
      }
    };
  }, [sessionId, studentId, startedAt, enabled]);

  const recordPrediction = useCallback((status) => {
    collectorRef.current?.recordPrediction(status);
  }, []);

  return { recordPrediction };
}