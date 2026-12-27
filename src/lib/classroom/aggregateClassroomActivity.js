import { attendanceAtClose, expiredAt } from './attendance.mjs';
import Meeting from '@/models/Meeting';
import ClassroomActivity from '@/models/ClassroomActivity';
import { getActivityInterval } from '@/lib/drowsiness/activityVoting';
import { calculateClassroomActivity } from '@/lib/drowsiness/classroomActivity';

// Cache only successful registrations. MongoDB is authoritative across servers.
const seen = new Map();

export async function registerStudent(meeting, studentId, at = Date.now()) {
  const period = getActivityInterval(meeting.startedAt, at);
  if (!period || !studentId) return;
  const key = [meeting._id, studentId, period.intervalIndex].join(':');
  if (seen.has(key)) return;
  const filter = { meetingId: meeting._id, intervalIndex: period.intervalIndex };
  await ClassroomActivity.init();
  const update = {
    $setOnInsert: {
      ...filter,
      intervalStart: new Date(period.intervalStart),
      intervalEnd: new Date(period.intervalEnd),
      reportingDeadline: new Date(period.intervalEnd),
      threshold: meeting.threshold ?? 40,
    },
    $addToSet: { eligibleStudentIds: studentId },
  };
  try {
    await ClassroomActivity.updateOne({ ...filter, finalizedAt: null }, update,
      { upsert: true, runValidators: true });
  } catch (e) {
    if (e.code !== 11000) throw e;
    const retry = await ClassroomActivity.updateOne({ ...filter, finalizedAt: null },
      { $addToSet: { eligibleStudentIds: studentId } });
    if (!retry.matchedCount) return;
  }
  if (seen.size >= 5000) seen.clear();
  seen.set(key, true);
  // A class can continue without its host. Catch up at interval boundaries.
  const boundary = 'closed:' + meeting._id + ':' + period.intervalIndex;
  if (period.intervalIndex > 0 && !seen.has(boundary)) {
    seen.set(boundary, true);
    try {
      await finalizeDue(meeting._id);
    } catch (error) {
      seen.delete(boundary);
      seen.delete(key);
      throw error;
    }
  }
}

export function summarize(row) {
  const ids = new Set(row.eligibleStudentIds.map(String));
  const votes = new Map();
  for (const vote of row.snapshots) {
    const id = String(vote.studentId);
    if (ids.has(id) && !votes.has(id)) votes.set(id, vote);
  }
  const result = calculateClassroomActivity([...votes.values()], ids.size, row.threshold);
  return { ...result, receivedReports: votes.size };
}

// Neither a timer nor a delayed individual report can extend the voting window.
export async function finalizeDue(meetingId, cutoff = new Date()) {
  const due = await ClassroomActivity.find({
    meetingId, finalizedAt: null, intervalEnd: { $lte: cutoff },
  }).lean();
  for (const row of due) {
    await ClassroomActivity.updateOne({
      _id: row._id, finalizedAt: null,
      receivedReports: row.receivedReports,
      eligibleStudentIds: { $size: row.eligibleStudentIds.length },
    }, {
      $set: { ...summarize(row), snapshots: [], finalizedAt: new Date() },
    }, { runValidators: true });
  }
}

export async function hostSummary(meeting) {
  await finalizeDue(meeting._id);
  return ClassroomActivity.findOne({
    meetingId: meeting._id, finalizedAt: { $ne: null },
  }).sort({ intervalIndex: -1 }).select(
    'intervalIndex activityPercentage threshold belowThreshold activeStudents notActiveStudents totalStudents receivedReports undeterminedStudents intervalEnd'
  ).lean();
}

// Each classified student contributes one vote per completed interval.
export function buildActivitySummary(rows, endedAt) {
  const totals = {
    intervalsRecorded: 0,
    activeReports: 0,
    notActiveReports: 0,
    undeterminedReports: 0,
  };
  for (const row of rows) {
    if (!row.intervalEnd || row.intervalEnd > endedAt) continue;
    if (!row.finalizedAt) throw new Error('Pending classroom interval');
    const counts = [row.activeStudents, row.notActiveStudents, row.undeterminedStudents];
    if (counts.some(n => !Number.isSafeInteger(n) || n < 0) ||
        counts.reduce((a, b) => a + b, 0) !== row.totalStudents) {
      throw new Error('Inconsistent classroom counts');
    }
    totals.intervalsRecorded += 1;
    totals.activeReports += row.activeStudents;
    totals.notActiveReports += row.notActiveStudents;
    totals.undeterminedReports += row.undeterminedStudents;
  }
  const classified = totals.activeReports + totals.notActiveReports;
  return {
    ...totals,
    overallActivityPercentage: classified
      ? Number((100 * totals.activeReports / classified).toFixed(2))
      : null,
    generatedAt: new Date(),
  };
}

export async function closeHostedMeeting(meetingId, automatic = false) {
  const requested = new Date();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const meeting = await Meeting.findOne({ _id: meetingId, active: true })
      .select('startedAt presenceRevision presence').lean();
    if (!meeting) return false;
    const spans = meeting.presence || [];
    const endedAt = automatic ? expiredAt(spans, new Date()) : requested;
    if (!endedAt) return false;
    const attendance = attendanceAtClose(spans, meeting.startedAt, endedAt);
    await finalizeDue(meetingId, endedAt);
    const rows = await ClassroomActivity.find({
      meetingId, intervalEnd: { $lte: endedAt },
    }).select('intervalEnd finalizedAt totalStudents activeStudents notActiveStudents undeterminedStudents').lean();
    if (rows.some(row => !row.finalizedAt)) continue;
    const activitySummary = buildActivitySummary(rows, endedAt);
    const result = await Meeting.updateOne({
      _id: meetingId, active: true,
      presenceRevision: meeting.presenceRevision ?? { $exists: false },
    }, {
      $set: {
        active: false, participants: [], endedAt, presence: [], ...attendance,
        endReason: automatic ? 'all-participants-left' : 'host-ended',
        emptySince: null, activitySummary,
      },
      $inc: { __v: 1, presenceRevision: 1 },
    }, { runValidators: true });
    if (result.matchedCount) return true;
  }
  throw new Error('Could not finalize classroom. Retry ending the meeting.');
}
