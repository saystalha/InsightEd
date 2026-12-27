import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import connectDB from '@/lib/db';
import User from '@/models/User';
import Meeting from '@/models/Meeting';
import ClassroomActivity from '@/models/ClassroomActivity';
import { valid } from '@/lib/runSession.mjs';

export const runtime='nodejs';
export async function POST(req) {
  const fail=status=>Response.json({ok:false},{status});
  const id=req.cookies.get('insighted_session')?.value;
  if(!valid(id,req.cookies.get('insighted_run')?.value) ||
    req.headers.get('sec-fetch-site')!=='same-origin')return fail(403);
  const get=k=>req.headers.get('x-'+k)||'';
  const code=get('code').toUpperCase(), action=get('action'), tab=get('tab');
  if(!/^[A-Z0-9]{6}$/.test(code)|| !/^[a-f0-9-]{36}$/.test(tab) ||
    !['clip','alert','clear'].includes(action))return fail(400);
  await connectDB();
  if(!await User.exists({_id:id,role:'teacher'}))return fail(403);
  const room=await Meeting.findOne({code,teacherId:id,active:true}).select('_id').lean();
  if(!room)return fail(403);
  let body;
  if(action==='clip'){
    if(!req.headers.get('content-type')?.startsWith('audio/') ||
       !(Number(req.headers.get('content-length'))<=600000))return fail(413);
    const parts=[];let size=0;
    if(!req.body)return fail(400);
    for await(const chunk of req.body){size+=chunk.length;if(size>600000)return fail(413);parts.push(chunk);}
    if(!size)return fail(400);
    body=Buffer.concat(parts);
    if(body.byteLength>600000)return fail(413);
  }
  if(action==='alert'){
    const row=await ClassroomActivity.findOne({meetingId:room._id,finalizedAt:{$ne:null}})
      .sort({intervalIndex:-1}).select('belowThreshold intervalEnd activityPercentage').lean();
    const age=Date.now()-new Date(row?.intervalEnd).getTime();
    if(!row || String(row._id)!==get('event') || row.belowThreshold!==true ||
       !Number.isFinite(row.activityPercentage) || !(age>=0 && age<90000))return fail(409);
  }
  try{
    const token=await readFile(join(homedir(),'.insighted-coach.key'),'ascii');
    const res=await fetch('http://127.0.0.1:8766/coach',{method:'POST',body,
      headers:{'x-token':token,'x-room':String(room._id),'x-tab':tab,
        'x-action':action,'x-event':action==='alert'?get('event'):''},
      signal:AbortSignal.timeout(action==='alert'?75000:30000),cache:'no-store',redirect:'error'});
    if(!res.ok)return fail(503);
    return Response.json(await res.json(),{headers:{'Cache-Control':'no-store'}});
  }catch{return fail(503);}
}
