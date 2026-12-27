import {checkAdminAuth} from '@/lib/authHelper';
import Meeting from '@/models/Meeting';
import User from '@/models/User';
import AuditLog from '@/models/AuditLog';
import bcrypt from 'bcryptjs';
import {randomBytes} from 'node:crypto';
import {merge,plan,key} from '@/components/adminHub/roster.mjs';

const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const collection=()=>User.db.collection('subjectEnrollments');
async function read(session=null){
  const users=await User.find({}).select('firstName lastName role email subjects department teacher mappedSubject degreeBatch rollNumber').sort({createdAt:-1}).session(session).lean();
  const extra=await collection().find({},{session}).toArray();
  return {users,relationships:merge(users,extra)};
}
async function run(fn){
  try{
    const auth=await checkAdminAuth();
    if(!auth.authorized)return reply({error:auth.error},auth.status);
    return await fn(auth.currentUser.email);
  }catch(e){
    console.error('Roster operation failed',e.name,e.code);
    return reply({error:'Could not complete the request. Refresh the roster before retrying.'},500);
  }
}
export async function GET(request){
  if(request?.url&&new URL(request.url).searchParams.get('live')==='1'){
    return run(async()=>{
      const cutoff=new Date(Date.now()-60000);
      const meetings=await Meeting.find({active:true,$or:[{lastPresenceAt:{$gt:cutoff}},
        {createdAt:{$gt:cutoff}},{participants:{$elemMatch:{role:'teacher',lastSeen:{$gt:cutoff}}}}]})
        .select('title description code teacherName participants.role participants.lastSeen').sort({createdAt:-1}).lean();
      const now=Date.now();
      return reply({meetings:meetings.map(m=>({...m,participants:(m.participants||[]).filter(p=>now-new Date(p.lastSeen).getTime()<25000)}))});
    });
  }
  return run(async()=>reply(await read()));
}
export async function POST(request){
  return run(async actor=>{
    const body=await request.json();
    if(!body||!Array.isArray(body.rows)||!body.rows.length||body.rows.length>500)return reply({error:'Expected 1–500 rows.'},400);
    const {users,relationships}=await read();
    const preview=plan(body.rows,users,relationships);
    if(body.apply!==true)return reply({preview});
    if(preview.some(r=>r.error)||JSON.stringify(preview)!==JSON.stringify(body.preview))return reply({error:'Check the file or refresh your preview.'},409);
    const pending=preview.filter(r=>!r.skip);
    const newEmails=[...new Set(pending.filter(r=>r.create).map(r=>r.studentEmail))];
    if(newEmails.length&&body.allowCreate!==true)return reply({error:'Confirm new accounts first.'},400);
    const hashes=new Map();
    for(const email of newEmails)hashes.set(email,await bcrypt.hash(randomBytes(32).toString('hex'),10));
    await User.db.transaction(async session=>{
      const current=await read(session);
      const verified=plan(body.rows,current.users,current.relationships);
      if(JSON.stringify(verified)!==JSON.stringify(preview))throw Error('Roster changed');
      const accounts=new Map(),audit=[],docs=[],teachers=new Map(),students=new Map();
      for(const r of verified){
        if(r.skip)continue;
        const {teacherId,subject,studentEmail:email,firstName,lastName,degreeBatch,rollNumber}=r;
        if(r.create&&!accounts.has(email)){
          accounts.set(email,new User({firstName,lastName,email,role:'student',rollNumber,degreeBatch,password:hashes.get(email)}));
          audit.push({action:'USER_PROVISIONED',performedBy:actor,details:'Registered student '+email+' via roster import'});
        }
        const studentId=r.studentId||accounts.get(email)._id;
        teachers.set(String(teacherId),teacherId);
        if(!r.create)students.set(String(studentId),studentId);
        docs.push({_id:teacherId+':'+studentId+':'+key(subject),teacherId,studentId,subject,createdAt:new Date()});
        audit.push({action:'RELATIONSHIP_MAPPED',performedBy:actor,details:email+' enrolled in '+subject+' with '+r.teacherEmail});
      }
      for(const [role,ids] of [['teacher',teachers],['student',students]]){
        if(!ids.size)continue;
        const touched=await User.updateMany({_id:{$in:[...ids.values()]},role},{$inc:{__v:1}},{session});
        if(touched.matchedCount!==ids.size)throw Error('Roster changed');
      }
      if(accounts.size)await User.insertMany([...accounts.values()],{session});
      if(docs.length)await collection().insertMany(docs,{session});
      if(audit.length)await AuditLog.insertMany(audit,{session});
    });
    return reply({message:pending.length+' links added, '+newEmails.length+' students registered.'});
  });
}
export async function DELETE(request){
  return run(async actor=>{
    const {id}=await request.json();
    await User.db.transaction(async session=>{
      const {relationships}=await read(session);
      const l=relationships.find(x=>x.id===id);
      if(!l)throw Error('Link missing');
      const {teacherId,studentId,subject}=l;
      if(l.primary){
        await User.updateOne({_id:studentId,teacher:teacherId},{$unset:{teacher:1,mappedSubject:1}},{session});
        await User.updateOne({_id:teacherId},{$pull:{students:studentId}},{session});
      }
      const extra=await collection().find({teacherId,studentId},{session}).toArray();
      for(const e of extra)if(key(e.subject)===key(subject))await collection().deleteOne({_id:e._id},{session});
      await AuditLog.create([{action:'RELATIONSHIP_UNMAPPED',performedBy:actor,details:l.email+' removed from '+subject+' with '+l.teacherEmail}],{session});
    });
    return reply({message:'Enrollment removed.'});
  });
}
