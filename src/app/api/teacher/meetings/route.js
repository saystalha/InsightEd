import { cookies } from 'next/headers';
import mongoose from 'mongoose';
import connectDB from '@/lib/db';
import Meeting from '@/models/Meeting';
import User from '@/models/User';
import StudentActivity from '@/models/StudentActivity';
import ClassroomActivity from '@/models/ClassroomActivity';
import { buildReport } from '@/components/teacherMeetings/report.mjs';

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
    if (!teacher) return reply({error: 'Sign in with a teacher account to see your meetings.'}, 403);
    const teacherId = teacher._id;
    if (!id) {
      const meetings = await Meeting.aggregate([
        {$match:{teacherId}},
        {$sort:{createdAt:-1}},
        {$project:{
          code:1,title:1,teacherName:1,startedAt:1,endedAt:1,createdAt:1,active:1,threshold:1,
          cfi:{$cond:['$active',null,{$ifNull:['$activitySummary.overallActivityPercentage',null]}]},
          intervals:{$ifNull:['$activitySummary.intervalsRecorded',null]},
          participants:{$map:{input:{$ifNull:['$participants',[]]},as:'p',in:{name:'$$p.name',role:'$$p.role'}}},
          joined:{$size:{$ifNull:['$attendanceResults',[]]}},
          present:{$size:{$filter:{input:{$ifNull:['$attendanceResults',[]]},as:'a',cond:{$eq:['$$a.status','present']}}}},
        }},
      ]);
      return reply({success:true,meetings});
    }
    const m = await Meeting.collection.findOne(
      {teacherId,active:false,_id:new mongoose.Types.ObjectId(id)},
      {projection:{title:1,code:1,teacherName:1,startedAt:1,endedAt:1,threshold:1,
        attendanceResults:1,'studentAttendance.studentId':1,activitySummary:1,messages:1,topicMarkers:1}}
    );
    if (!m) return reply({error:'Completed meeting not found.'},404);
    const filter = {meetingId:m._id,...(m.endedAt ? {intervalEnd:{$lte:m.endedAt}} : {})};
    const [classes,students] = await Promise.all([
      ClassroomActivity.find({...filter,finalizedAt:{$ne:null}})
        .select('intervalIndex intervalStart intervalEnd finalizedAt eligibleStudentIds totalStudents activeStudents notActiveStudents undeterminedStudents receivedReports activityPercentage belowThreshold').sort({intervalIndex:1}).lean(),
      StudentActivity.find({meetingId:m._id}).select('studentId intervalIndex intervalEnd activePredictions notActivePredictions activityPercentage status').sort({intervalIndex:1}).lean(),
    ]);
    const ids = [...(m.studentAttendance||[]).map(a=>a.studentId),...classes.flatMap(r=>r.eligibleStudentIds||[]),...students.map(r=>r.studentId)];
    const users = ids.length ? await User.find({_id:{$in:[...new Set(ids.map(String))]}}).select('firstName lastName name rollNumber').lean() : [];
    return reply({report:buildReport(m,classes,students,users)});
  } catch (error) {
    console.error('Teacher meetings read failed',error.name);
    return reply({error:'Could not load meeting records.'},500);
  }
}
