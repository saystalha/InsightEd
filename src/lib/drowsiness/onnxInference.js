import * as ort from 'onnxruntime-web/wasm';
import { DROWSINESS_CONFIG as C, MODEL_URLS } from './config.js';

// Load an asset and verify its HTTP response.
async function loadAsset(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Failed to load ${url}: HTTP ${response.status}`
        );
    }

    return response;
}

// Initialize the trained Random Forest in the browser.
export async function createRandomForest() {
    ort.env.wasm.wasmPaths = MODEL_URLS.ortBase;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.proxy = false;

    const [columnsResponse, modelResponse] = await Promise.all([
        loadAsset(MODEL_URLS.featureColumns),
        loadAsset(MODEL_URLS.onnx)
    ]);

    const columns = await columnsResponse.json();
    const modelBuffer = await modelResponse.arrayBuffer();

    if (
        !Array.isArray(columns) ||
        columns.length !== C.NUMBER_OF_FEATURES ||
        new Set(columns).size !== C.NUMBER_OF_FEATURES
    ) {
        throw new Error('Invalid model feature configuration');
    }

    const session = await ort.InferenceSession.create(
        modelBuffer,
        { executionProviders: ['wasm'] }
    );

    if (
        !session.inputNames.includes('float_input') ||
        !session.outputNames.includes('label')
    ) {
        await session.release();
        throw new Error('Unexpected ONNX model input or output');
    }

    async function predict(features) {
        // Preserve the exact feature order used during training.
        const values = columns.map(name => {
            const value = features[name];

            if (!Number.isFinite(value)) {
                throw new Error(`Invalid feature: ${name}`);
            }

            return value;
        });

        const input = new ort.Tensor(
            'float32',
            Float32Array.from(values),
            [1, C.NUMBER_OF_FEATURES]
        );

        let output;

        try {
            output = await session.run(
                { float_input: input },
                ['label']
            );

            const label = Number(output.label.data[0]);

            if (label !== 0 && label !== 1) {
                throw new Error(`Unexpected model label: ${label}`);
            }

            return {
                label,
                status: label === 0 ? 'Alert' : 'Not Alert'
            };

        } finally {
            input.dispose();

            for (const tensor of Object.values(output || {})) {
                tensor.dispose();
            }
        }
    }

    return {
        predict,
        release: () => session.release()
    };
}
