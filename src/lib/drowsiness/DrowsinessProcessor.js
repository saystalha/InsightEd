import { DROWSINESS_CONFIG as C, MODEL_URLS } from './config.js';

export class DrowsinessProcessor {
    constructor({ video, onEvent, onLandmarks }) {
        this.video = video;
        this.onEvent = onEvent;
        this.onLandmarks = onLandmarks;

        this.worker = null;
        this.landmarker = null;
        this.timer = null;

        this.disposed = false;
        this.busy = false;
        this.lastVideoTime = -1;
        this.cancelStartup = null;
    }

    async start() {
        try {
            if (this.disposed) return;

            this.onEvent?.({
                type: 'loading',
                message: 'Loading ONNX and OpenCV...'
            });

            this.worker = new Worker(
                new URL('./drowsiness.worker.js', import.meta.url)
            );

            await new Promise((resolve, reject) => {
                this.cancelStartup = () => {
                    reject(new Error('Startup cancelled'));
                };

                this.worker.onmessage = event => {
                    if (this.disposed) return;

                    const message = event.data;

                    if (message.type === 'live-ready') {
                        this.cancelStartup = null;
                        resolve();

                    } else if (message.type === 'error') {
                        if (this.cancelStartup) {
                            this.cancelStartup = null;
                            reject(new Error(message.message));
                        } else {
                            this.onEvent?.(message);
                        }

                    } else if (message.type === 'frame-done') {
                        this.busy = false;

                    } else {
                        this.onEvent?.(message);
                    }
                };

                this.worker.onerror = event => {
                    const error = new Error(
                        event.message || 'Web Worker failed'
                    );

                    if (this.cancelStartup) {
                        this.cancelStartup = null;
                        reject(error);
                    } else {
                        this.onEvent?.({
                            type: 'error',
                            message: error.message
                        });
                    }
                };

                this.worker.postMessage({
                    type: 'init-live'
                });
            });

            if (this.disposed) return;

            this.onEvent?.({
                type: 'loading',
                message: 'Loading MediaPipe Face Landmarker...'
            });

            const { FaceLandmarker, FilesetResolver } =
                await import('@mediapipe/tasks-vision');

            if (this.disposed) return;

            const fileset = await FilesetResolver.forVisionTasks(
                MODEL_URLS.mediapipeWasm
            );

            if (this.disposed) return;

            const landmarker = await FaceLandmarker.createFromOptions(
                fileset,
                {
                    baseOptions: {
                        modelAssetPath: MODEL_URLS.faceLandmarker,
                        delegate: 'CPU'
                    },
                    runningMode: 'VIDEO',
                    numFaces: 1,
                    minFaceDetectionConfidence: 0.5,
                    minTrackingConfidence: 0.5
                }
            );

            // Handle cleanup during asynchronous startup.
            if (this.disposed) {
                landmarker.close();
                return;
            }

            this.landmarker = landmarker;

            this.timer = setInterval(
                () => this.processFrame(),
                1000 / C.TARGET_FPS
            );

            this.onEvent?.({
                type: 'status',
                phase: 'calibrating',
                progress: 0
            });

        } catch (error) {
            if (!this.disposed) {
                this.onEvent?.({
                    type: 'error',
                    message: error.message
                });

                this.dispose();
            }
        }
    }

    processFrame() {
        if (
            this.disposed ||
            this.busy ||
            !this.landmarker ||
            !this.worker
        ) {
            return;
        }

        const video = this.video;

        if (
            video.readyState < 2 ||
            !video.videoWidth ||
            video.currentTime === this.lastVideoTime
        ) {
            return;
        }

        this.lastVideoTime = video.currentTime;

        try {
            const now = performance.now();

            const result = this.landmarker.detectForVideo(
                video,
                now
            );

            const landmarks = result.faceLandmarks?.[0] || null;

            // Temporary visual debugging only.
            if (C.DEBUG_MODE) {
                this.onLandmarks?.(landmarks);
            }

            this.busy = true;

            this.worker.postMessage({
                type: 'frame',
                frame: {
                    landmarks,
                    width: video.videoWidth,
                    height: video.videoHeight,
                    t: now / 1000
                }
            });

        } catch (error) {
            this.busy = false;

            this.onEvent?.({
                type: 'error',
                message: error.message
            });
        }
    }

    dispose() {
        if (this.disposed) return;

        this.disposed = true;

        clearInterval(this.timer);

        this.cancelStartup?.();
        this.cancelStartup = null;

        this.worker?.terminate();
        this.worker = null;

        try {
            this.landmarker?.close();
        } catch {}

        this.landmarker = null;

        // Do not stop the existing classroom camera tracks here.
    }
}
