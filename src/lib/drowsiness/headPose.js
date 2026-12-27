// Head pose estimation based on the original Python training pipeline.

const PNP_IDX = [1, 152, 33, 263, 61, 291];

const MODEL_3D = [
    0.0, 0.0, 0.0,
    0.0, -330.0, -65.0,
    -225.0, 170.0, -135.0,
    225.0, 170.0, -135.0,
    -150.0, -150.0, -125.0,
    150.0, -150.0, -125.0
];

const RAD_TO_DEG = 180 / Math.PI;

// Extract Euler angles from a rotation matrix.
// Must be validated against Python OpenCV RQDecomp3x3.
export function rotationToAngles(r) {
    const sy = Math.hypot(r[0], r[3]);

    let pitch;
    let yaw;
    let roll;

    if (sy > 1e-6) {
        pitch = Math.atan2(r[7], r[8]);
        yaw = Math.atan2(-r[6], sy);
        roll = Math.atan2(r[3], r[0]);
    } else {
        pitch = Math.atan2(-r[5], r[4]);
        yaw = Math.atan2(-r[6], sy);
        roll = 0;
    }

    pitch *= RAD_TO_DEG;
    yaw *= RAD_TO_DEG;
    roll *= RAD_TO_DEG;

    // Match the original Python pitch correction.
    if (Math.abs(pitch) > 90) {
        pitch -= 180 * Math.sign(pitch);
    }

    return { pitch, yaw, roll };
}

export function estimateHeadPose(cv, landmarks, width, height) {
    const mats = [];

    const invalid = {
        pitch: NaN,
        yaw: NaN,
        roll: NaN
    };

    if (!landmarks || width <= 0 || height <= 0) {
        return invalid;
    }

    try {
        const points = PNP_IDX.flatMap(index => [
            landmarks[index].x * width,
            landmarks[index].y * height
        ]);

        const modelPoints = cv.matFromArray(
            6, 3, cv.CV_64F, MODEL_3D
        );
        mats.push(modelPoints);

        const imagePoints = cv.matFromArray(
            6, 2, cv.CV_64F, points
        );
        mats.push(imagePoints);

        const cameraMatrix = cv.matFromArray(
            3, 3, cv.CV_64F, [
                width, 0, width / 2,
                0, width, height / 2,
                0, 0, 1
            ]
        );
        mats.push(cameraMatrix);

        const distCoeffs = cv.Mat.zeros(
            4, 1, cv.CV_64F
        );
        mats.push(distCoeffs);

        const rvec = new cv.Mat();
        mats.push(rvec);

        const tvec = new cv.Mat();
        mats.push(tvec);

        const rotation = new cv.Mat();
        mats.push(rotation);

        const ok = cv.solvePnP(
            modelPoints,
            imagePoints,
            cameraMatrix,
            distCoeffs,
            rvec,
            tvec,
            false,
            cv.SOLVEPNP_ITERATIVE
        );

        if (!ok) return invalid;

        cv.Rodrigues(rvec, rotation);

        return rotationToAngles(rotation.data64F);

    } finally {
        // Release OpenCV WASM memory after each calculation.
        for (const mat of mats.reverse()) {
            mat.delete();
        }
    }
}
