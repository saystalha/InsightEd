import {
    calculateStudentActivity,
    getActivityInterval,
} from './activityVoting.js';

export class ActivityCollector {
    constructor(startedAt) {
        this.startedAt = startedAt;
        this.periods = new Map();
        this.lastClosedInterval = -1;
    }

    recordPrediction(status, observedAt = Date.now()) {
        if (status !== 'Alert' && status !== 'Not Alert') {
            return false;
        }

        const interval = getActivityInterval(
            this.startedAt,
            observedAt
        );

        if (
            !interval ||
            interval.intervalIndex <= this.lastClosedInterval
        ) {
            return false;
        }

        if (!this.periods.has(interval.intervalIndex)) {
            this.periods.set(interval.intervalIndex, {
                ...interval,
                activePredictions: 0,
                notActivePredictions: 0,
            });
        }

        const period = this.periods.get(
            interval.intervalIndex
        );

        if (status === 'Alert') {
            period.activePredictions += 1;
        } else {
            period.notActivePredictions += 1;
        }

        return true;
    }
    // Read current predictions without clearing them.
    getClassroomSnapshot(now = Date.now()) {
        const interval = getActivityInterval(
            this.startedAt,
            now
        );

        if (!interval) return null;

        const period = this.periods.get(
            interval.intervalIndex
        );

        if (!period) return null;

        const result = calculateStudentActivity(
            period.activePredictions,
            period.notActivePredictions
        );

        return {
            intervalIndex: period.intervalIndex,
            intervalStart: period.intervalStart,
            intervalEnd: period.intervalEnd,
            ...result,
        };
    }
    closeCompletedIntervals(now = Date.now()) {
        const current = getActivityInterval(
            this.startedAt,
            now
        );

        if (!current) return [];

        const reports = [];

        for (const [index, period] of this.periods) {
            if (index >= current.intervalIndex) {
                continue;
            }

            const result = calculateStudentActivity(
                period.activePredictions,
                period.notActivePredictions
            );

            reports.push({
                intervalIndex: period.intervalIndex,
                intervalStart: period.intervalStart,
                intervalEnd: period.intervalEnd,
                ...result,
            });

            this.periods.delete(index);
        }

        this.lastClosedInterval = Math.max(
            this.lastClosedInterval,
            current.intervalIndex - 1
        );

        return reports.sort(
            (a, b) => a.intervalIndex - b.intervalIndex
        );
    }
}