import { createRandomForest } from './onnxInference.js';
import { loadOpenCV } from './opencvRuntime.js';
import { LivePipeline } from './livePipeline.js';

let model = null;
let pipeline = null;

let queue = Promise.resolve();

const post = message => self.postMessage(message);

self.onmessage = event => {
    const message = event.data;

    queue = queue.then(async () => {
        try {
            switch (message.type) {
                case 'init':
                    if (!model) {
                        model = await createRandomForest();
                    }

                    post({ type: 'ready' });
                    break;

                case 'init-live': {
                    if (!model) {
                        model = await createRandomForest();
                    }

                    const cv = await loadOpenCV();

                    pipeline = new LivePipeline(
                        cv,
                        model,
                        post
                    );

                    post({ type: 'live-ready' });
                    break;
                }

                case 'predict': {
                    if (!model) {
                        throw new Error('Model is not initialized');
                    }

                    const result = await model.predict(
                        message.features
                    );

                    post({
                        type: 'prediction',
                        id: message.id,
                        ...result
                    });

                    break;
                }

                case 'frame':
                    if (!pipeline) {
                        throw new Error('Live pipeline not initialized');
                    }

                    await pipeline.processFrame(message.frame);
                    break;

                case 'reset-live':
                    pipeline?.reset();
                    break;

                case 'dispose':
                    if (model) {
                        await model.release();
                    }

                    model = null;
                    pipeline = null;
                    self.close();
                    break;

                default:
                    throw new Error('Unknown worker message');
            }

        } catch (error) {
            post({
                type: 'error',
                message: error?.message || String(error)
            });

        } finally {
            // Prevent an unlimited queue of webcam frames.
            if (message.type === 'frame') {
                post({ type: 'frame-done' });
            }
        }
    });
};
