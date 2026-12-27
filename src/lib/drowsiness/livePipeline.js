import { DROWSINESS_CONFIG as C } from './config.js';
import { calculateFacialMeasurements } from './facialMeasurements.js';
import {
    cleanFrames,
    buildBaseline,
    computeFeatures
} from './features.js';

export class LivePipeline {
    constructor(cv, model, onEvent) {
        this.cv = cv;
        this.model = model;
        this.onEvent = onEvent;

        this.reset();
    }

    reset() {
        this.rawFrames = [];
        this.calibrationFrames = [];
        this.calibrationStart = null;

        this.baseline = null;
        this.windowFrames = [];
        this.windowStart = null;
        this.lastFrameTime = null;

        this.onEvent({
            type: 'status',
            phase: 'calibrating',
            progress: 0
        });
    }

    // Reset interrupted feature collection without deleting
    // the student's completed personal baseline.
    resetFeatureWindow() {
        this.rawFrames = [];
        this.windowFrames = [];
        this.windowStart = null;
        this.lastFrameTime = null;

        this.onEvent({
            type: 'prediction-skipped',
            reason: 'Temporary stream interruption'
        });

        this.onEvent({
            type: 'status',
            phase: 'collecting',
            progress: 0
        });
    }

    async processFrame({ landmarks, width, height, t }) {
        if (!Number.isFinite(t)) return;

        if (
            this.lastFrameTime !== null &&
            t <= this.lastFrameTime
        ) {
            return;
        }

        // Handle temporary stream interruptions.
        // Preserve an already completed personal baseline.
        if (
            this.lastFrameTime !== null &&
            t - this.lastFrameTime > 1
        ) {
            if (this.baseline) {
                this.resetFeatureWindow();
            } else {
                this.reset();
            }
        }

        this.lastFrameTime = t;

        const raw = calculateFacialMeasurements(
            this.cv,
            landmarks,
            width,
            height,
            t
        );

        // Temporary debugging measurements.
        this.onEvent({
            type: 'measurement',
            measurement: raw
        });

        // Centered smoothing requires two future frames.
        this.rawFrames.push(raw);

        if (this.rawFrames.length < 3) return;

        const cleaned = cleanFrames(this.rawFrames);
        const frame = cleaned[cleaned.length - 3];

        if (this.rawFrames.length >= 5) {
            this.rawFrames.shift();
        }

        await this.processCleanFrame(frame);
    }

    async processCleanFrame(frame) {
        // ==========================================
        // PHASE 1: Personal baseline calibration
        // ==========================================

        if (!this.baseline) {
            if (this.calibrationStart === null) {
                this.calibrationStart = frame.t;
            }

            const elapsed = frame.t - this.calibrationStart;

            this.calibrationFrames.push(frame);

            this.onEvent({
                type: 'status',
                phase: 'calibrating',
                progress: Math.min(
                    1,
                    elapsed / C.CALIBRATION_SEC
                )
            });

            if (elapsed < C.CALIBRATION_SEC) return;

            const validFrames = this.calibrationFrames.filter(
                sample => sample.face === 1 &&
                    Number.isFinite(sample.ear) &&
                    Number.isFinite(sample.mar)
            );

            const minimumFrames =
                C.TARGET_FPS * C.CALIBRATION_SEC * 0.6;

            const baseline = buildBaseline(
                this.calibrationFrames
            );

            // Deployment quality check:
            // Do not calibrate from insufficient facial data.
            if (
                !baseline ||
                validFrames.length < minimumFrames ||
                validFrames.length /
                    this.calibrationFrames.length < 0.6
            ) {
                this.onEvent({
                    type: 'calibration-failed',
                    reason: 'Insufficient valid facial measurements'
                });

                this.calibrationFrames = [];
                this.calibrationStart = null;

                return;
            }

            this.baseline = baseline;
            this.windowStart =
                this.calibrationStart + C.CALIBRATION_SEC;

            this.calibrationFrames = [];

            this.onEvent({
                type: 'status',
                phase: 'collecting',
                progress: 0
            });
        }

        // ==========================================
        // PHASE 2: Rolling 30-second feature windows
        // ==========================================

        // Start a fresh window after a temporary interruption.
        if (this.windowStart === null) {
            this.windowStart = frame.t;
        }

        this.windowFrames.push(frame);

        const windowEnd = this.windowStart + C.WINDOW_SEC;

        this.onEvent({
            type: 'status',
            phase: 'collecting',
            progress: Math.min(
                1,
                Math.max(
                    0,
                    (frame.t - this.windowStart) / C.WINDOW_SEC
                )
            )
        });

        if (frame.t < windowEnd) return;

        const window = this.windowFrames.filter(
            sample => sample.t >= this.windowStart &&
                sample.t < windowEnd
        );

        const minimumSamples =
            C.TARGET_FPS * C.WINDOW_SEC * 0.6;

        const faceCount = window.filter(
            sample => sample.face === 1
        ).length;

        const result = computeFeatures(window, this.baseline);

        // Advance by 10 seconds for the next overlapping window.
        this.windowStart += C.PREDICT_EVERY_SEC;

        this.windowFrames = this.windowFrames.filter(
            sample => sample.t >= this.windowStart
        );

        // Reject incomplete or low-quality detection windows.
        if (
            window.length < minimumSamples ||
            faceCount / window.length < 0.6 ||
            !result.ok
        ) {
            this.onEvent({
                type: 'prediction-skipped',
                reason: [
                    window.length < minimumSamples &&
                        'Low frame count ' + window.length + '/' + Math.ceil(minimumSamples),
                    window.length > 0 && faceCount / window.length < 0.6 &&
                        'Face detected in ' + faceCount + '/' + window.length + ' frames (need 60%)',
                    !result.ok && (result.reason || 'Feature calculation failed')
                ].filter(Boolean).join(' | ')
            });

            return;
        }

        // ==========================================
        // PHASE 3: Random Forest prediction
        // ==========================================

        const prediction = await this.model.predict(
            result.features
        );

        this.onEvent({
            type: 'live-prediction',
            ...prediction,
            featureCount: Object.keys(result.features).length,
            timestamp: frame.t
        });
    }
}