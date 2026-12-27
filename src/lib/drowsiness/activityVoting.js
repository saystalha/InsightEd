import { DROWSINESS_CONFIG as C } from './config.js';

export const ACTIVITY_INTERVAL_MS =
  C.VOTING_PERIOD_SEC * 1000;

// Minimum usable predictions for a period.
// Can be adjusted after live classroom testing.
export const MIN_VALID_PREDICTIONS = 1;

/**
 * Calculate a student's final activity result.
 * Ties are classified as Active.
 */
export function calculateStudentActivity(
  activePredictions,
  notActivePredictions
) {
  for (const count of [activePredictions, notActivePredictions]) {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error('Invalid prediction count');
    }
  }

  const totalPredictions =
    activePredictions + notActivePredictions;

  if (totalPredictions < MIN_VALID_PREDICTIONS) {
    return {
      activePredictions,
      notActivePredictions,
      totalPredictions,
      activityPercentage: null,
      status: 'undetermined',
    };
  }

  const activityPercentage = Number(
    ((activePredictions / totalPredictions) * 100).toFixed(2)
  );

  const status =
    activePredictions >= notActivePredictions
      ? 'active'
      : 'not-active';

  return {
    activePredictions,
    notActivePredictions,
    totalPredictions,
    activityPercentage,
    status,
  };
}

/**
 * Synchronize five-minute intervals with the
 * classroom's actual starting time.
 */
export function getActivityInterval(startedAt, observedAt) {
  if (startedAt == null || observedAt == null) {
    return null;
  }

  const start = new Date(startedAt).getTime();
  const observed = new Date(observedAt).getTime();

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(observed) ||
    observed < start
  ) {
    return null;
  }

  const intervalIndex = Math.floor(
    (observed - start) / ACTIVITY_INTERVAL_MS
  );

  const intervalStart =
    start + intervalIndex * ACTIVITY_INTERVAL_MS;

  return {
    intervalIndex,
    intervalStart: new Date(intervalStart).toISOString(),
    intervalEnd: new Date(
      intervalStart + ACTIVITY_INTERVAL_MS
    ).toISOString(),
  };
}