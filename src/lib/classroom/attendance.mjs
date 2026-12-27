export const TIMEOUT = 25000;
export const GRACE = 60000;
export const THRESHOLD = 75;

// A missing heartbeat ends credited time at the last confirmed server contact.
// Explicit departure and normal host closure credit the final live seconds.
export function lastPresence(spans) {
  let last = 0;
  for (const s of spans) {
    if (s.role !== 'observer') last = Math.max(last, +(s.leftAt ?? s.lastSeen));
  }
  return last;
}

export function expiredAt(spans, now) {
  const last = lastPresence(spans);
  return last && +now - last >= GRACE ? new Date(last) : null;
}

export function transition(spans, actor, action, now) {
  const next = spans.map(s => ({ ...s }));
  const same = s => s.key === actor.key && !s.leftAt;
  let current = next.find(s => same(s) && s.tab === actor.tab);
  if (!current && action !== 'join') return null;
  if (current && +now < +current.lastSeen) return null;
  if (current && +now - current.lastSeen >= TIMEOUT) {
    current.leftAt = current.lastSeen;
    current = null;
  }
  if (action === 'leave') {
    if (current) current.leftAt = now;
  } else if (current) {
    current.lastSeen = now;
  } else {
    next.push({ ...actor, joinedAt: now, lastSeen: now, leftAt: null });
  }
  const connected = next.some(s => same(s) && now - s.lastSeen < TIMEOUT);
  return { next, connected };
}

export function attendanceAtClose(spans, startedAt, endedAt) {
  const duration = endedAt - startedAt;
  if (!startedAt || !Number.isFinite(duration) || duration <= 0) {
    throw Error('Invalid classroom duration');
  }
  const groups = new Map();
  for (const s of spans) {
    if (s.role !== 'student' || !s.studentId || +s.joinedAt > +endedAt) continue;
    const key = String(s.studentId);
    if (!groups.has(key)) groups.set(key, { studentId: s.studentId,
      name: s.name, rollNumber: s.rollNumber || '', periods: [] });
    const start = Math.max(+startedAt, +s.joinedAt);
    const stop = s.leftAt ?? (endedAt - s.lastSeen >= TIMEOUT ? s.lastSeen : endedAt);
    const end = Math.min(+endedAt, +stop);
    if (end > start) groups.get(key).periods.push([start, end]);
  }
  const studentAttendance = [];
  const attendanceResults = [];
  for (const { periods, ...student } of groups.values()) {
    const merged = [];
    for (const [a, b] of periods.sort((x, y) => x[0] - y[0])) {
      const previous = merged.at(-1);
      if (previous && a <= previous[1]) previous[1] = Math.max(previous[1], b);
      else merged.push([a, b]);
    }
    let connectedMs = 0;
    for (const [a, b] of merged) {
      studentAttendance.push({ studentId: student.studentId, joinedAt: new Date(a), leftAt: new Date(b) });
      connectedMs += b - a;
    }
    attendanceResults.push({ ...student, connectedMs, durationMs: duration,
      percentage: Math.floor(connectedMs * 10000 / duration) / 100,
      status: connectedMs * 100 >= duration * THRESHOLD ? 'present' : 'absent' });
  }
  return { studentAttendance, attendanceResults };
}
