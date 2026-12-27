import fs from 'node:fs';
import path from 'node:path';

function copyAssets(source, destination, extensions) {
    fs.mkdirSync(destination, { recursive: true });

    const files = fs.readdirSync(source).filter(
        file => extensions.includes(path.extname(file))
    );

    if (files.length === 0) {
        throw new Error(`No runtime assets found in ${source}`);
    }

    for (const file of files) {
        fs.copyFileSync(
            path.join(source, file),
            path.join(destination, file)
        );

        console.log(`Copied: ${destination}/${file}`);
    }
}

copyAssets(
    'node_modules/onnxruntime-web/dist',
    'public/ort',
    ['.wasm', '.mjs']
);

copyAssets(
    'node_modules/@mediapipe/tasks-vision/wasm',
    'public/mediapipe/wasm',
    ['.wasm', '.js', '.mjs']
);

console.log('WASM setup completed successfully.');

copyAssets(
    'node_modules/@techstark/opencv-js/dist',
    'public/opencv',
    ['.js']
);
