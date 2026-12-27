import { estimateHeadPose } from './headPose.js';

// Original facial landmark indices used during model training.
const L_EYE = [33, 160, 158, 133, 153, 144];
const R_EYE = [362, 385, 387, 263, 373, 380];
const MOUTH = [78, 308, 13, 14];

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// Eye Aspect Ratio (EAR).
function calculateEAR(points) {
    return (
        distance(points[1], points[5]) +
        distance(points[2], points[4])
    ) / (
        2.0 * distance(points[0], points[3]) + 1e-9
    );
}

// Mouth Aspect Ratio (MAR).
function calculateMAR(points) {
    return distance(points[2], points[3]) / (
        distance(points[0], points[1]) + 1e-9
    );
}

export function measureEyeAndMouth(landmarks, width, height) {
    // Convert normalized landmarks into pixel coordinates,
    // matching the original Python implementation.
    const points = landmarks.map(point => ({
        x: point.x * width,
        y: point.y * height
    }));

    const ear_l = calculateEAR(
        L_EYE.map(index => points[index])
    );

    const ear_r = calculateEAR(
        R_EYE.map(index => points[index])
    );

    const mar = calculateMAR(
        MOUTH.map(index => points[index])
    );

    return {
        ear_l,
        ear_r,
        ear: (ear_l + ear_r) / 2,
        mar
    };
}

// Generate one frame of raw facial measurements.
export function calculateFacialMeasurements(
    cv,
    landmarks,
    width,
    height,
    timestamp
) {
    // Missing face handling matches the Python extraction.
    if (!landmarks || landmarks.length === 0) {
        return {
            t: timestamp,
            ear_l: NaN,
            ear_r: NaN,
            ear: NaN,
            mar: NaN,
            pitch: NaN,
            yaw: NaN,
            roll: NaN,
            face: 0
        };
    }

    const measurements = measureEyeAndMouth(
        landmarks,
        width,
        height
    );

    const pose = estimateHeadPose(
        cv,
        landmarks,
        width,
        height
    );

    return {
        t: timestamp,
        ...measurements,
        ...pose,
        face: 1
    };
}
