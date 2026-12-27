import ClassroomActivity from '@/models/ClassroomActivity';
import {
  ACTIVITY_INTERVAL_MS,
  calculateStudentActivity,
} from '@/lib/drowsiness/activityVoting';
import { registerStudent } from '@/lib/classroom/aggregateClassroomActivity';

export async function saveClassroomSnapshot({
  meeting, studentId, intervalIndex, activePredictions, notActivePredictions,
}) {
  const reject = reason => ({ accepted: false, reason });
  if (!meeting?.startedAt || !studentId || !Number.isSafeInteger(intervalIndex) || intervalIndex < 0) {
    return reject('invalid_interval');
  }

  // Use the app server clock for both registration and finalization.
  const start = new Date(meeting.startedAt).getTime();
  const end = start + (intervalIndex + 1) * ACTIVITY_INTERVAL_MS;
  const now = Date.now();
  if (!Number.isFinite(end) || now >= end) return reject('closed');
  if (end - now > 10000) return reject('too_early');

  const result = calculateStudentActivity(activePredictions, notActivePredictions);
  await registerStudent(meeting, studentId, now);
  const receivedAt = new Date();
  if (receivedAt.getTime() >= end) return reject('closed');
  const updated = await ClassroomActivity.updateOne({
    meetingId: meeting._id,
    intervalIndex,
    finalizedAt: null,
    eligibleStudentIds: studentId,
    'snapshots.studentId': { $ne: studentId },
    intervalEnd: { $gt: receivedAt },
  }, {
    $push: { snapshots: { studentId, status: result.status, receivedAt } },
    $inc: { receivedReports: 1 },
  }, { runValidators: true });
  if (updated.modifiedCount === 1) return { accepted: true };
  return reject('duplicate_or_unavailable');
}
