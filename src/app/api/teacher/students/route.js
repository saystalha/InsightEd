import { cookies } from 'next/headers';
import connectDB from '@/lib/db';
import User from '@/models/User';

const reply = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
});

export async function GET() {
  try {
    const session = (await cookies()).get('insighted_session')?.value;
    if (!session || !/^[0-9a-f]{24}$/i.test(session)) return reply({error: 'Please sign in again.'}, 401);
    await connectDB();
    const teacher = await User.findOne({ _id: session, role: 'teacher' }).select('_id').lean();
    if (!teacher) return reply({error: 'Sign in with a teacher account to view students.'}, 403);
    const links=await User.db.collection('subjectEnrollments').find(
      {teacherId:teacher._id},{projection:{studentId:1,subject:1}}
    ).toArray();
    const extra=new Map();
    for(const link of links){
      const key=String(link.studentId);
      if(!extra.has(key))extra.set(key,new Set());
      extra.get(key).add(link.subject);
    }
    const students=await User.find({role:'student',$or:[
      {teacher:teacher._id},{_id:{$in:links.map(l=>l.studentId)}}
    ]}).select('firstName lastName email rollNumber degreeBatch mappedSubject teacher')
      .sort({firstName:1,lastName:1}).lean();
    return reply({students:students.map(s=>{
      const subjects=extra.get(String(s._id))||new Set();
      if(String(s.teacher)===String(teacher._id)&&s.mappedSubject)subjects.add(s.mappedSubject);
      return {_id:s._id,firstName:s.firstName||'',lastName:s.lastName||'',email:s.email,
        rollNumber:s.rollNumber,degreeBatch:s.degreeBatch,mappedSubject:[...subjects].join(', ')};
    })});
  }catch{
    return reply({error:'Could not load assigned students.'},500);
  }
}
