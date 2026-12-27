import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Meeting from '@/models/Meeting';
import User from '@/models/User';

const reply = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function GET(request) {
  try {
    const session = (await cookies()).get('insighted_session')?.value;
    if (!session || !/^[0-9a-f]{24}$/i.test(session)) return reply({error: 'Please sign in again.'}, 401);
    const id = new URL(request.url).searchParams.get('meeting');
    if (id !== null && !/^[0-9a-f]{24}$/i.test(id)) return reply({error: 'Invalid class.'}, 400);
    await connectDB();
    const teacher = await User.findOne({ _id: session, role: 'teacher' }).select('_id').lean();
    if (!teacher) return reply({error: 'Only the hosting teacher can view attendance.'}, 403);
    const scope = { teacherId: teacher._id, active: false };
    if (!id) {
      const meetings = await Meeting.find(scope).select('title code startedAt createdAt endedAt')
        .sort({createdAt: -1}).lean();
      return reply({meetings});
    }
    const m = await Meeting.collection.findOne(
      { ...scope, _id: new mongoose.Types.ObjectId(id) },
      { projection: { code: 1, title: 1, teacherName: 1, startedAt: 1, endedAt: 1,
        active: 1, studentAttendance: 1, attendanceResults: 1 } }
    );
    if (!m) return reply({error: 'This completed class was not found.'}, 404);
    return reply({ meeting: {
      ...m,
      attendanceResults: (m.attendanceResults || []).map(
        ({ studentId, name, rollNumber, connectedMs, durationMs, status }) =>
          ({ studentId, name, rollNumber, connectedMs, durationMs, status })
      ),
      studentAttendance: (m.studentAttendance || []).map(
        ({ studentId, joinedAt, leftAt }) => ({ studentId, joinedAt, leftAt })
      ),
    } });
  } catch (error) {
    console.error('Teacher attendance read failed', error.name);
    return reply({error:'Could not load attendance. Please retry.'}, 500);
  }
}
