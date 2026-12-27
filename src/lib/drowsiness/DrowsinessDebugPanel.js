// TEMPORARY AI DEBUG DISPLAY.
// Can be disabled using DEBUG_MODE in config.js.

export function drawFaceLandmarks(canvas, video, landmarks) {
    if (!canvas || !video.videoWidth) return;

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, width, height);

    if (!landmarks?.length) return;

    ctx.fillStyle = '#22c55e';

    const xs = [];
    const ys = [];

    for (const point of landmarks) {
        const x = point.x * width;
        const y = point.y * height;

        xs.push(x);
        ys.push(y);

        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2;

    ctx.strokeRect(
        left,
        top,
        right - left,
        bottom - top
    );
}

function formatValue(value) {
    return Number.isFinite(value)
        ? value.toFixed(3)
        : '--';
}

export default function DrowsinessDebugPanel({
    measurement,
    phase,
    progress,
    prediction,
    predictionCount
}) {
    const faceDetected = measurement?.face === 1;

    const metrics = [
        ['EAR', measurement?.ear],
        ['MAR', measurement?.mar],
        ['Pitch', measurement?.pitch],
        ['Yaw', measurement?.yaw],
        ['Roll', measurement?.roll]
    ];

    return (
        <div className="bg-slate-800 rounded-xl p-5 space-y-5">
            <h2 className="text-xl font-semibold">
                Live Detection
            </h2>

            <p>
                Face:
                <span className={
                    faceDetected
                        ? 'text-green-400 ml-2'
                        : 'text-orange-400 ml-2'
                }>
                    {faceDetected ? 'Detected' : 'Not detected'}
                </span>
            </p>

            <div className="grid grid-cols-2 gap-3">
                {metrics.map(([name, value]) => (
                    <div
                        key={name}
                        className="bg-slate-900 rounded-lg p-3"
                    >
                        <p className="text-slate-400 text-sm">
                            {name}
                        </p>

                        <p className="text-xl font-mono">
                            {formatValue(value)}
                        </p>
                    </div>
                ))}
            </div>

            <div>
                <p className="mb-2">
                    {phase === 'calibrating'
                        ? 'Baseline calibration'
                        : 'Feature window progress'}
                    {' '}
                    {Math.round(progress * 100)}%
                </p>

                <div className="h-3 bg-slate-700 rounded-full">
                    <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{
                            width: `${progress * 100}%`
                        }}
                    />
                </div>
            </div>

            <div className="bg-slate-900 rounded-xl p-4">
                <p className="text-slate-400">
                    Random Forest prediction
                </p>

                <p className={
                    prediction?.label === 0
                        ? 'text-green-400 text-3xl font-bold'
                        : prediction?.label === 1
                            ? 'text-orange-400 text-3xl font-bold'
                            : 'text-slate-300 text-xl'
                }>
                    {prediction?.status || 'Waiting for prediction'}
                </p>

                <p className="mt-2 text-sm">
                    Features: {prediction?.featureCount || 0}/28
                </p>

                <p className="text-sm">
                    Predictions completed: {predictionCount}
                </p>
            </div>
        </div>
    );
}
