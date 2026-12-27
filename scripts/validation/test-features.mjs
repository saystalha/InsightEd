import fs from 'node:fs';

import {
    cleanFrames,
    buildBaseline,
    computeFeatures
} from '../../src/lib/drowsiness/features.js';

const reference = JSON.parse(
    fs.readFileSync(
        new URL('./feature_validation_reference.json', import.meta.url),
        'utf8'
    )
);

const videos = {};

for (const [id, frames] of Object.entries(reference.videos)) {
    // Restore missing numerical values from JSON.
    const restored = frames.map(frame =>
        Object.fromEntries(
            Object.entries(frame).map(([key, value]) => [
                key,
                value === null ? NaN : value
            ])
        )
    );

    videos[id] = cleanFrames(restored);
}

const baseline = buildBaseline(
    videos[reference.baselineVideoId]
);

if (!baseline) {
    throw new Error('Invalid calibration baseline');
}

const TOLERANCE = 0.000001;

let passed = 0;
let failed = 0;

for (const test of reference.cases) {
    const window = videos[test.videoId].slice(test.lo, test.hi);

    const result = computeFeatures(window, baseline);

    console.log(`\nTesting: ${test.videoId}`);

    for (const name of reference.columns) {
        const expected = test.expected[name];
        const actual = result.features?.[name];
        const difference = Math.abs(actual - expected);

        if (
            result.ok &&
            Number.isFinite(actual) &&
            difference <= TOLERANCE
        ) {
            passed++;
        } else {
            failed++;

            console.log(`FAIL: ${name}`);
            console.log(`  Python: ${expected}`);
            console.log(`  JavaScript: ${actual}`);
            console.log(`  Difference: ${difference}`);
        }
    }
}

console.log('\nFEATURE VALIDATION RESULTS');
console.log('--------------------------');
console.log(`Total comparisons: ${passed + failed}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

process.exitCode = failed === 0 ? 0 : 1;
