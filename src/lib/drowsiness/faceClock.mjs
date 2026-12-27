export const LIMIT_MS = 60000;
export const WARN_MS = 30000;

// One clock per classroom, independent of re-renders, camera changes and AI votes.
export function faceClock(start) {
  let lastSeen = start;
  let lastSample = null;
  let expired = false;
  function read(now) {
    const age = Math.max(0, now - lastSeen);
    if (age >= LIMIT_MS) expired = true;
    return {
      expired,
      warn: age >= WARN_MS,
      stalled: lastSample === null || now - lastSample > 5000,
      seconds: Math.max(0, Math.ceil((LIMIT_MS - age) / 1000)),
    };
  }
  return {
    read,
    sample(now, visible) {
      if (read(now).expired) return;
      lastSample = now;
      if (visible) lastSeen = now;
    },
  };
}
