import { cookies } from 'next/headers';
import connectDB from '@/lib/db';
import Meeting from '@/models/Meeting';
import User from '@/models/User';
import StudentActivity from '@/models/StudentActivity';
import ClassroomActivity from '@/models/ClassroomActivity';
import { buildReport } from '@/components/teacherMeetings/report.mjs';
import { compact } from "@/components/teacherAnalytics/stats.mjs";

const reply = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function GET() {
  try {
    const session = (await cookies()).get('insighted_session')?.value;
    if (!session || !/^[0-9a-f]{24}$/i.test(session)) return reply({error: 'Please sign in again.'}, 401);
    await connectDB();
    const teacher = await User.findOne({ _id: session, role: 'teacher' }).select('_id').lean();
    if (!teacher) return reply({error: 'Sign in with a teacher account to view analytics.'}, 403);
    const meetings = await Meeting.collection.find({teacherId:teacher._id,active:false},{
      projection:{title:1,code:1,startedAt:1,createdAt:1,endedAt:1,'activitySummary.overallActivityPercentage':1,
        'studentAttendance.studentId':1,attendanceResults:1}
    }).sort({startedAt:-1}).toArray();
    if(!meetings.length)return reply({sessions:[]});
    const scope={meetingId:{$in:meetings.map(m=>m._id)}};
    const [classes,students]=await Promise.all([
      ClassroomActivity.find({...scope,finalizedAt:{$ne:null}}).select('meetingId intervalIndex intervalEnd finalizedAt eligibleStudentIds').lean(),
      StudentActivity.find(scope).select('meetingId studentId intervalIndex intervalEnd activePredictions notActivePredictions').sort({_id:-1}).lean()
    ]);
    const groups=new Map(meetings.map(m=>[String(m._id),{classes:[],students:[]}]));
    const ids=new Set();
    for(const m of meetings){
      for(const a of [...(m.studentAttendance||[]),...(m.attendanceResults||[])]) if(a.studentId)ids.add(String(a.studentId));
    }
    for(const r of classes){
      const g=groups.get(String(r.meetingId));
      if(!g)continue;
      g.classes.push(r);
      for(const id of r.eligibleStudentIds||[])ids.add(String(id));
    }
    for(const r of students){
      const g=groups.get(String(r.meetingId));
      if(!g||!r.studentId)continue;
      g.students.push(r);
      ids.add(String(r.studentId));
    }
    const users=ids.size?await User.find({_id:{$in:[...ids]}}).select('firstName lastName name rollNumber').lean():[];
    const names=new Map(users.map(u=>[String(u._id),u]));
    const sessions=meetings.map(m=>{
      const g=groups.get(String(m._id));
      const rosterIds=new Set([...(m.studentAttendance||[]).map(a=>a.studentId),...(m.attendanceResults||[]).map(a=>a.studentId),
        ...g.students.map(r=>r.studentId),...g.classes.flatMap(r=>r.eligibleStudentIds||[])].map(String));
      const roster=[...rosterIds].map(id=>names.get(id)).filter(Boolean);
      return compact(m,buildReport(m,g.classes,g.students,roster));
    });
    return reply({sessions});
  }catch(error){
    console.error('Teacher analytics read failed',error.name);
    return reply({error:'Could not load classroom analytics.'},500);
  }
}
