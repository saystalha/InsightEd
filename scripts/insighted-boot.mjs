import { randomBytes } from 'node:crypto';
// Set once before Next starts. Worker processes inherit this run's key.
process.env.INSIGHTED_RUN_KEY = randomBytes(32).toString('hex');
