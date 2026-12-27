import Meeting from '@/models/Meeting';
import { closeHostedMeeting } from './aggregateClassroomActivity';
import { expiredAt, transition, TIMEOUT, GRACE } from './attendance.mjs';

export async function changePresence(id, actor, action, changes = {}) {
  const { key, tab, studentId, name, role, initials } = actor;
  const identity = actor.userId ? { userId: actor.userId } : { userId: null, name };
  if (action === 'heartbeat') {
    const now = new Date();
    const hit = await Meeting.updateOne({
      _id: id, active: true, participants: { $elemMatch: identity },
      presence: { $elemMatch: { key, tab, leftAt: null,
        lastSeen: { $gt: new Date(+now - TIMEOUT) } } },
    }, {
      $max: { 'presence.$[s].lastSeen': now, 'participants.$[p].lastSeen': now,
        ...(role !== 'observer' ? { lastPresenceAt: now } : {}) },
      $inc: { presenceRevision: 1 },
      ...(Object.keys(changes).length ? { $set: changes } : {}),
    }, { arrayFilters: [
      { 's.key': key, 's.tab': tab, 's.leftAt': null },
      actor.userId ? { 'p.userId': actor.userId } : { 'p.userId': null, 'p.name': name },
    ] });
    if (hit.matchedCount) return { ok: true };
  }
  for (let n = 0; n < 12; n++) {
    const row = await Meeting.findOne({ _id: id, active: true })
      .select('startedAt participants presenceRevision presence').lean();
    if (!row) return null;
    const now = new Date();
    const spans = row.presence || [];
    const expired = expiredAt(spans, now);
    if (expired) {
      if (await closeHostedMeeting(id, true)) return null;
      continue;
    }
    const change = transition(spans, { key, tab, studentId, name, role,
      rollNumber: actor.rollNumber }, action, now);
    if (!change) return null;
    const matches = p => actor.userId ? String(p.userId) === String(actor.userId)
      : !p.userId && p.name === name;
    const prev = row.participants.find(matches);
    const participants = row.participants.filter(p => !matches(p));
    if (change.connected) {
      const live = change.next.filter(s => s.key === key && !s.leftAt);
      const lastSeen = new Date(Math.max(...live.map(s => +s.lastSeen)));
      const person = { ...(prev || { score: 80, camOff: false, muted: false, handRaised: false }),
        userId: actor.userId, name, initials, role, lastSeen };
      for (const [field, value] of Object.entries(changes)) person[field.split('.').at(-1)] = value;
      participants.push(person);
    }
    const set = { presence: change.next, participants, startedAt: row.startedAt || now };
    if (role !== 'observer' && action !== 'leave') set.lastPresenceAt = now;
    const result = await Meeting.updateOne({ _id: id, active: true,
      presenceRevision: row.presenceRevision ?? { $exists: false } },
    { $set: set, $inc: { presenceRevision: 1, __v: 1 } }, { runValidators: true });
    if (result.matchedCount) return { ok: true, first: !prev, connected: change.connected };
  }
  throw Error('Concurrent presence change. Retry.');
}

export async function sweepEmptyMeetings() {
  const rows = await Meeting.find({ active: true,
    lastPresenceAt: { $lte: new Date(Date.now() - GRACE) }
  }).select('_id').lean();
  for (const row of rows) {
    try { await closeHostedMeeting(row._id, true); }
    catch (error) { console.error('Automatic classroom close failed', error); }
  }
}
