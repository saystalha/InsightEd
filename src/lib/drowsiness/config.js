// Original training pipeline settings.
export const DROWSINESS_CONFIG = Object.freeze({
    TARGET_FPS: 10,
    CALIBRATION_SEC: 60,
    WINDOW_SEC: 30,
    PREDICT_EVERY_SEC: 10,

    PERCLOS_THRESHOLDS: [0.50, 0.65, 0.80],
    BLINK_CLOSED_RATIO: 0.65,
    LONG_CLOSE_SEC: 0.5,

    EAR_MAX: 0.60,
    MAR_MAX: 1.0,
    YAWN_THRESHOLD: 0.05,
    AWAY_YAW: 25,
    NOD_PITCH: 15,

    HEAD_SMOOTHING_FRAMES: 5,
    MIN_VALID_EAR_SAMPLES: 10,
    NUMBER_OF_FEATURES: 28,

    // Deployment setting: configurable majority voting period.
    VOTING_PERIOD_SEC: 300,

    // TEMPORARY DEBUG DISPLAY:
    // Set to false after live integration testing.
    DEBUG_MODE: true
});

export const MODEL_URLS = Object.freeze({
    onnx: '/models/random_forest.onnx',
    featureColumns: '/models/feature_columns.json',
    modelConfig: '/models/model_config.json',
    faceLandmarker: '/models/face_landmarker.task',
    mediapipeWasm: '/mediapipe/wasm',
    ortBase: '/ort/'
});
