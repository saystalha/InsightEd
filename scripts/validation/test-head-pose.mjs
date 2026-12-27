import fs from 'node:fs';
import { createRequire } from 'node:module';
import { estimateHeadPose } from '../../src/lib/drowsiness/headPose.js';

const require = createRequire(import.meta.url);
const cv = await require('@techstark/opencv-js');

const cases = JSON.parse(
    fs.readFileSync(
        new URL('./head_pose_reference.json', import.meta.url),
        'utf8'
    )
);

const TOLERANCE = 0.01;

let passed = 0;
let failed = 0;

for (const test of cases) {
    try {
        const actual = estimateHeadPose(
            cv,
            test.landmarks,
            test.width,
            test.height
        );

        const errors = {
            pitch: Math.abs(actual.pitch - test.expected.pitch),
            yaw: Math.abs(actual.yaw - test.expected.yaw),
            roll: Math.abs(actual.roll - test.expected.roll)
        };

        const success = Object.values(errors).every(
            error => Number.isFinite(error) && error <= TOLERANCE
        );

        console.log(`\n${success ? 'PASS' : 'FAIL'}: ${test.name}`);
        console.log('Python:    ', test.expected);
        console.log('JavaScript:', actual);
        console.log('Difference:', errors);

        if (success) passed++;
        else failed++;

    } catch (error) {
        failed++;
        console.error(`FAIL: ${test.name}`, error);
    }
}

console.log('\nHEAD POSE VALIDATION RESULTS');
console.log('----------------------------');
console.log(`Total cases: ${cases.length}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Tolerance: ${TOLERANCE} degrees`);

process.exitCode = failed === 0 ? 0 : 1;
