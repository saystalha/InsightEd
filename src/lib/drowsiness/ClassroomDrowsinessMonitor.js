'use client';

import { useEffect, useRef, useState } from 'react';
import { DrowsinessProcessor } from './DrowsinessProcessor';
import { DROWSINESS_CONFIG as C } from './config';
import { drawFaceLandmarks } from './DrowsinessDebugPanel';

export default function ClassroomDrowsinessMonitor({
    faceFeed,
    stream,
    onPrediction,
}) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    const [measurement, setMeasurement] = useState(null);
    const [phase, setPhase] = useState('loading');
    const [progress, setProgress] = useState(0);
    const [prediction, setPrediction] = useState(null);
    const [lastSkip, setLastSkip] = useState('');
    const [predictionCount, setPredictionCount] = useState(0);
    const [error, setError] = useState('');

    const videoTrack = stream?.getVideoTracks()[0];

    useEffect(() => {
        const video = videoRef.current;

        if (
            !video ||
            !videoTrack ||
            videoTrack.readyState !== 'live'
        ) {
            return;
        }

        let active = true;

        // Reuse the existing classroom camera track.
        // Do not request another camera or microphone.
        video.srcObject = new MediaStream([videoTrack]);

        const processor = new DrowsinessProcessor({
            video,

            onEvent: (event) => {
                if (!active) return;

                // Forward valid model predictions to the classroom collector.
                // Must continue working even when debug mode is disabled.
                if (event.type === 'measurement') {
                    faceFeed?.current?.(Boolean(event.measurement?.face) &&
                        videoTrack.readyState === 'live' && videoTrack.enabled && !videoTrack.muted);
                }
                if (event.type === 'live-prediction') {
                    onPrediction?.(event.status);
                }
                if (event.type === 'error') {
                    setError(event.message);
                    return;
                }

                // Disabling debug mode must not stop inference.
                if (!C.DEBUG_MODE) return;

                switch (event.type) {
                    case 'loading':
                        setPhase('loading');
                        break;

                    case 'status':
                        setPhase(event.phase);
                        setProgress(event.progress ?? 0);

                        if (event.phase === 'calibrating') {
                            setPrediction(null);
                        }

                        break;

                    case 'measurement':
                        setMeasurement(event.measurement);

                        // Keep the last valid result across brief face loss.

                        break;

                    case 'live-prediction':
                        setLastSkip('');
                        setPrediction({ ...event, displayTime: new Date().toLocaleTimeString() });
                        setPredictionCount(count => count + 1);
                        break;

                    case 'prediction-skipped':
                    case 'calibration-failed':
                        setLastSkip(event.reason || event.type);
                        console.warn('[InsightEd]', event.type, event.reason);
                        if (event.type === 'calibration-failed') setPrediction(null);
                        break;

                    default:
                        break;
                }
            },

            // TEMPORARY DEBUG VISUALIZATION
            onLandmarks: (landmarks) => {
                if (!active || !C.DEBUG_MODE) return;

                const canvas = canvasRef.current;

                if (canvas) {
                    drawFaceLandmarks(
                        canvas,
                        video,
                        landmarks
                    );
                }
            }
        });

        async function startDetection() {
            try {
                await video.play();

                if (active) {
                    await processor.start();
                }
            } catch (err) {
                if (active) {
                    setError(err.message);
                }
            }
        }

        startDetection();

        return () => {
            active = false;

            processor.dispose();

            video.pause();
            video.srcObject = null;

            // The classroom owns the physical camera.
            // Never stop its video track here.
        };
    }, [videoTrack, onPrediction, faceFeed]);

    const format = (value) =>
        Number.isFinite(value) ? value.toFixed(3) : '--';

    return (
        <div
            className={
                C.DEBUG_MODE
                    ? 'fixed top-20 right-4 z-40 w-64 rounded-xl border border-white/15 bg-[#202124] p-3 text-white shadow-xl'
                    : 'absolute h-px w-px overflow-hidden opacity-0 pointer-events-none'
            }
        >
            {C.DEBUG_MODE && (
                <div className="mb-2 text-xs font-semibold">
                    Local AI Debug View
                </div>
            )}

            <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
                <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-contain"
                />

                {C.DEBUG_MODE && (
                    <canvas
                        ref={canvasRef}
                        className="absolute inset-0 h-full w-full pointer-events-none"
                    />
                )}
            </div>

            {C.DEBUG_MODE && (
                <div className="mt-3 space-y-2 text-xs">
                    <div className="text-white/70">
                        Face: {measurement?.face ? 'Detected' : 'Not detected'}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div>EAR: {format(measurement?.ear)}</div>
                        <div>MAR: {format(measurement?.mar)}</div>

                        <div>Pitch: {format(measurement?.pitch)}</div>
                        <div>Yaw: {format(measurement?.yaw)}</div>

                        <div>Roll: {format(measurement?.roll)}</div>
                    </div>

                    <div className="text-white/70">
                        {phase === 'calibrating'
                            ? 'Personal baseline calibration'
                            : phase === 'collecting'
                                ? 'Feature window'
                                : 'Loading AI model'}

                        {' '}{Math.round(progress * 100)}%
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                            className="h-full rounded-full bg-blue-500"
                            style={{
                                width: `${progress * 100}%`
                            }}
                        />
                    </div>

                    <div className="border-t border-white/10 pt-2">
                        <div className="text-white/60">
                            Last valid prediction {prediction?.displayTime}
                        </div>

                        <div
                            className={`mt-1 text-base font-bold ${
                                prediction?.status === 'Alert'
                                    ? 'text-green-400'
                                    : prediction?.status === 'Not Alert'
                                        ? 'text-orange-400'
                                        : 'text-white/60'
                            }`}
                        >
                            {prediction?.status || 'Waiting for prediction'}
                        </div>

                        <div className="mt-1">
                            Last features: {prediction?.featureCount ?? '--'}/28
                        </div>

                        <div>
                            Predictions completed: {predictionCount}
                        </div>
                        {lastSkip && (
                            <div className="mt-1 text-amber-300">
                                Skipped — {lastSkip}
                            </div>
                        )}
                        <div className="text-white/60">
                            {!measurement?.face && 'Waiting for face detection'}
                        </div>
                    </div>

                    {error && (
                        <p className="text-red-400">{error}</p>
                    )}
                </div>
            )}
        </div>
    );
}