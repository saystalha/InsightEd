export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' ||
      process.env.NEXT_PHASE === 'phase-production-build' ||
      globalThis.insightEdSweep) return;
  const { default: connectDB } = await import('./lib/db');
  const { sweepEmptyMeetings } = await import('./lib/classroom/presence');
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await connectDB();
      await sweepEmptyMeetings();
    } catch (error) {
      console.error('Classroom sweep failed', error);
    } finally {
      running = false;
    }
  }, 15000);
  timer.unref?.();
  globalThis.insightEdSweep = timer;
}
