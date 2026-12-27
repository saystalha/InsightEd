import { DROWSINESS_CONFIG as C } from './config.js';

// ======================================================
// Statistical helper functions (NumPy equivalents)
// ======================================================

function mean(values) {
    if (!values.length) return NaN;

    return values.reduce((sum, value) => sum + value, 0)
        / values.length;
}

function percentile(values, p) {
    const sorted = values
        .filter(Number.isFinite)
        .sort((a, b) => a - b);

    if (!sorted.length) return NaN;

    const position = (sorted.length - 1) * p / 100;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    const fraction = position - lower;

    return sorted[lower]
        + fraction * (sorted[upper] - sorted[lower]);
}

function median(values) {
    return percentile(values, 50);
}

function std(values) {
    const average = mean(values);

    return Math.sqrt(
        mean(values.map(value => (value - average) ** 2))
    );
}

function mad(values) {
    const center = median(values);

    return median(
        values.map(value => Math.abs(value - center))
    );
}

function differences(values) {
    return values.slice(1).map(
        (value, index) => value - values[index]
    );
}

function slope(x, y) {
    const mx = mean(x);
    const my = mean(y);

    let numerator = 0;
    let denominator = 0;

    for (let i = 0; i < x.length; i++) {
        numerator += (x[i] - mx) * (y[i] - my);
        denominator += (x[i] - mx) ** 2;
    }

    return denominator > 0
        ? numerator / denominator
        : NaN;
}

// ======================================================
// Raw frame cleaning and head angle smoothing
// Equivalent to clean_video() in feature_generation.py.
// ======================================================

function foldAngle(angle) {
    if (!Number.isFinite(angle)) return NaN;

    let folded = ((angle + 180) % 360 + 360) % 360 - 180;

    if (Math.abs(folded) > 90) {
        folded -= 180 * Math.sign(folded);
    }

    return folded;
}

export function cleanFrames(frames) {
    const sorted = [...frames]
        .sort((a, b) => a.t - b.t)
        .map(frame => ({
            ...frame,

            ear: frame.ear > 0 && frame.ear <= C.EAR_MAX
                ? frame.ear
                : NaN,

            mar: frame.mar >= 0 && frame.mar <= C.MAR_MAX
                ? frame.mar
                : NaN,

            pitch: foldAngle(frame.pitch),
            yaw: foldAngle(frame.yaw),
            roll: foldAngle(frame.roll)
        }));

    const radius = Math.floor(C.HEAD_SMOOTHING_FRAMES / 2);

    return sorted.map((frame, index) => {
        const neighborhood = sorted.slice(
            Math.max(0, index - radius),
            index + radius + 1
        );

        return {
            ...frame,
            pitch: median(neighborhood.map(f => f.pitch)),
            yaw: median(neighborhood.map(f => f.yaw)),
            roll: median(neighborhood.map(f => f.roll))
        };
    });
}

// ======================================================
// Personal 60-second baseline calibration
// Input: already cleaned frames.
// ======================================================

export function buildBaseline(frames) {
    if (!frames.length) return null;

    const start = frames[0].t;

    const calibration = frames.filter(
        frame => frame.t < start + C.CALIBRATION_SEC
    );

    const baseline = {};

    for (const key of ['ear', 'mar', 'pitch', 'yaw', 'roll']) {
        baseline[key] = median(
            calibration.map(frame => frame[key])
        );
    }

    if (
        !Object.values(baseline).every(Number.isFinite) ||
        baseline.ear <= 0
    ) {
        return null;
    }

    return baseline;
}

// ======================================================
// Detect consecutive eye closure runs.
// Equivalent to runs() in the Python implementation.
// ======================================================

function closureRuns(closed, timestamps, dt) {
    const durations = [];
    let start = -1;

    for (let i = 0; i <= closed.length; i++) {
        if (closed[i] && start === -1) {
            start = i;
        }

        if (!closed[i] && start !== -1) {
            durations.push(
                timestamps[i - 1] - timestamps[start] + dt
            );

            start = -1;
        }
    }

    return durations;
}

// ======================================================
// Generate the exact 28 Random Forest input features.
// Input: cleaned frames belonging to one 30-second window.
// ======================================================

export function computeFeatures(frames, baseline) {
    if (!baseline || baseline.ear <= 0 || frames.length < 2) {
        return { ok: false, reason: 'Invalid window or baseline' };
    }

    const t = frames.map(frame => frame.t);
    const dt = median(differences(t));

    if (!Number.isFinite(dt) || dt <= 0) {
        return { ok: false, reason: 'Invalid frame timestamps' };
    }

    // Match original training normalization.
    const ear = frames.map(frame => frame.ear / baseline.ear);
    const mar = frames.map(frame => frame.mar - baseline.mar);

    const yaw = frames.map(frame => frame.yaw - baseline.yaw);
    const pitch = frames.map(frame => frame.pitch - baseline.pitch);
    const roll = frames.map(frame => frame.roll - baseline.roll);

    const valid = ear.map(Number.isFinite);
    const validEar = ear.filter(Number.isFinite);

    if (validEar.length < C.MIN_VALID_EAR_SAMPLES) {
        return { ok: false, reason: 'Insufficient valid EAR samples' };
    }

    const validTimes = t.filter((_, i) => valid[i]);
    const relativeTimes = validTimes.map(
        value => value - validTimes[0]
    );

    const features = {};

    // Features 1-7: EAR statistics.
    features.ear_mean = mean(validEar);
    features.ear_std = std(validEar);
    features.ear_med = median(validEar);
    features.ear_p05 = percentile(validEar, 5);
    features.ear_p25 = percentile(validEar, 25);
    features.ear_min = Math.min(...validEar);
    features.ear_slope = slope(relativeTimes, validEar) * 60;

    // Features 8-10: PERCLOS at three thresholds.
    for (const threshold of C.PERCLOS_THRESHOLDS) {
        const name = `perclos_${Math.round(threshold * 100)}`;

        features[name] = mean(
            validEar.map(value => Number(value < threshold))
        );
    }

    // Features 11-15: Blinks and prolonged eye closures.
    const closed = ear.map(
        value => Number.isFinite(value) &&
            value < C.BLINK_CLOSED_RATIO
    );

    const durations = closureRuns(closed, t, dt);

    const short = durations.filter(
        duration => duration < C.LONG_CLOSE_SEC
    );

    const long = durations.filter(
        duration => duration >= C.LONG_CLOSE_SEC
    );

    const windowLength = Math.max(
        t[t.length - 1] - t[0] + dt,
        1e-6
    );

    features.blink_rate = short.length * 60 / windowLength;

    features.blink_dur_mean = short.length
        ? mean(short)
        : 0;

    features.long_close_count = long.length;

    features.long_close_frac = long.reduce(
        (sum, duration) => sum + duration, 0
    ) / windowLength;

    features.max_close_dur = durations.length
        ? Math.max(...durations)
        : 0;

    // Features 16-18: MAR statistics and yawning.
    const validMar = mar.filter(Number.isFinite);

    features.mar_mean = mean(validMar);
    features.mar_p95 = percentile(validMar, 95);

    features.yawn_frac = mean(
        validMar.map(value => Number(value > C.YAWN_THRESHOLD))
    );

    // Features 19-24: Head pose statistics.
    for (const [name, values] of [
        ['yaw', yaw],
        ['pitch', pitch],
        ['roll', roll]
    ]) {
        features[`${name}_med`] = median(values);
        features[`${name}_mad`] = mad(values);
    }

    // Features 25-28: Motion, away, nod and missing face.
    features.motion =
        median(differences(yaw).map(Math.abs)) +
        median(differences(pitch).map(Math.abs));

    features.away_frac = mean(
        yaw.map(value => Number(Math.abs(value) > C.AWAY_YAW))
    );

    features.nod_frac = mean(
        pitch.map(value => Number(value > C.NOD_PITCH))
    );

    features.face_missing = 1 - mean(
        frames.map(frame => Number(frame.face))
    );

    // Reject incomplete numerical feature vectors.
    if (
        Object.keys(features).length !== C.NUMBER_OF_FEATURES ||
        !Object.values(features).every(Number.isFinite)
    ) {
        return { ok: false, reason: 'Invalid feature values' };
    }

    return { ok: true, features };
}
