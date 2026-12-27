import { cookies } from 'next/headers';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Meeting from '@/models/Meeting';
import StudentActivity from '@/models/StudentActivity';
import { coursesFor, recordsFor } from '@/components/studentDashboard/records.mjs';

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(request){
  try{
    const sid=(await cookies()).get('insighted_session')?.value;
    if(!/^[0-9a-f]{24}$/i.test(sid||''))return reply({error:'Sign in again.'},401);
    await connectDB();
    const me=await User.findOne({_id:sid,role:'student'}).select('_id teacher mappedSubject').lean();
    if(!me)return reply({error:'Sign in with a student account.'},403);
    const links=await User.db.collection('subjectEnrollments').find({studentId:me._id},
      {projection:{teacherId:1,subject:1}}).toArray();
    const ids=[me.teacher,...links.map(l=>l.teacherId)].filter(Boolean);
    const teachers=ids.length?await User.find({_id:{$in:ids},role:'teacher'}).select('_id firstName lastName').lean():[];
    const courses=coursesFor(me,links,teachers);
    const live=teachers.length?await Meeting.find({active:true,teacherId:{$in:teachers.map(t=>t._id)}})
      .select('_id teacherId teacherName title code startedAt').sort({startedAt:-1}).lean():[];
    if(new URL(request.url).searchParams.get('live')==='1')return reply({live,courses});
    const reports=await StudentActivity.find({studentId:me._id})
      .select('meetingId studentId intervalIndex intervalStart intervalEnd activePredictions notActivePredictions status')
      .sort({_id:-1}).lean();
    const onlyMine=field=>({$filter:{input:{$ifNull:['$'+field,[]]},as:'s',cond:{$eq:['$$s.studentId',me._id]}}});
    const meetings=await Meeting.aggregate([
      {$match:{active:false,$or:[{'attendanceResults.studentId':me._id},{'studentAttendance.studentId':me._id},
        {_id:{$in:[...new Map(reports.map(r=>[String(r.meetingId),r.meetingId])).values()]}}]}},
      {$project:{title:1,teacherId:1,teacherName:1,active:1,code:1,startedAt:1,createdAt:1,endedAt:1,
        attendanceResults:onlyMine('attendanceResults'),studentAttendance:onlyMine('studentAttendance')}}
    ]);
    return reply({live,courses,rows:recordsFor(me._id,meetings,reports)});
  }catch(e){
    console.error('Student dashboard read failed',e.name);
    return reply({error:'Could not load your records. Please retry.'},500);
  }
}
