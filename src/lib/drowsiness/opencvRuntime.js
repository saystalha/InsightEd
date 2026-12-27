// Load OpenCV inside the dedicated background worker.
let runtimePromise = null;

export function loadOpenCV() {
    if (!runtimePromise) {
        runtimePromise = (async () => {
            self.importScripts('/opencv/opencv.js');

            const cv = await self.cv;

            if (
                !cv ||
                typeof cv.solvePnP !== 'function' ||
                typeof cv.Rodrigues !== 'function'
            ) {
                throw new Error('OpenCV runtime initialization failed');
            }

            return cv;
        })();
    }

    return runtimePromise;
}
