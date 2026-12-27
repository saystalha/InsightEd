export const share=(n,d)=>d>0?Number((100*n/d).toFixed(2)):null;
const key=t=>String(t||'').trim().replace(/\s+/g,' ').toLowerCase();
export function coursesFor(me,extra,teachers){
  const directory=new Map(teachers.map(t=>[String(t._id),[t.firstName,t.lastName].filter(Boolean).join(' ')]));
  const records=new Map();
  const links=[{teacherId:me.teacher,subject:me.mappedSubject},...extra];
  for(const link of links){
    if(!link.teacherId)continue;
    const id=String(link.teacherId),subject=link.subject?.trim()||'';
    if(!directory.has(id))continue;
    const tag=id+'|'+key(subject);
    if(!records.has(tag))records.set(tag,{id:tag,teacherId:id,teacher:directory.get(id),subject});
  }
  return Array.from(records.values()).sort((a,b)=>a.subject.localeCompare(b.subject));
}
export function recordsFor(student,meetings,reports){
  const mine=x=>String(x.studentId)===String(student);
  const groups=new Map();
  for(const r of reports){
    if(!mine(r))continue;
    const id=String(r.meetingId);
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(r);
  }
  const result=[];
  for(const m of meetings){
    if(m.active!==false)continue;
    const id=String(m._id);
    const a=(m.attendanceResults||[]).find(mine);
    const periods=(m.studentAttendance||[]).filter(mine).map(s=>({start:s.joinedAt,end:s.leftAt}));
    const points=new Map();
    for(const r of groups.get(id)||[]){
      const i=r.intervalIndex;
      if(!Number.isSafeInteger(i)||i<0||points.has(i))continue;
      const end=r.intervalEnd?+new Date(r.intervalEnd):m.startedAt?+new Date(m.startedAt)+(i+1)*300000:NaN;
      if(!Number.isFinite(end)||(m.endedAt&&end>+new Date(m.endedAt)))continue;
      const yes=r.activePredictions,no=r.notActivePredictions;
      if(![yes,no].every(n=>Number.isSafeInteger(n)&&n>=0))continue;
      points.set(i,{index:i,start:r.intervalStart||new Date(end-300000),end:new Date(end),yes,no,score:share(yes,yes+no),
        vote:yes+no===0?'Undetermined':r.status==='active'?'Active':r.status==='not-active'?'Not active':'Undetermined'});
    }
    if(!a&&!periods.length&&!points.size)continue;
    const intervals=[...points.values()].sort((x,y)=>x.index-y.index);
    const yes=intervals.reduce((n,r)=>n+r.yes,0),total=intervals.reduce((n,r)=>n+r.yes+r.no,0);
    const duration=a?.durationMs??(m.startedAt&&m.endedAt?new Date(m.endedAt)-new Date(m.startedAt):null);
    result.push({id,teacherId:m.teacherId?String(m.teacherId):null,title:m.title,teacher:m.teacherName,code:m.code,start:m.startedAt||m.createdAt,end:m.endedAt,
      status:a?.status??null,attendance:a?.percentage??null,connected:a?.connectedMs??null,duration,
      periods,intervals,yes,total,score:share(yes,total)});
  }
  return result.sort((a,b)=>new Date(b.start)-new Date(a.start));
}
export function summary(rows){
  const marked=rows.filter(m=>['present','absent'].includes(m.status));
  const present=marked.filter(m=>m.status==='present').length;
  const timed=rows.filter(m=>Number.isFinite(m.connected));
  const total=rows.reduce((n,m)=>n+m.total,0),yes=rows.reduce((n,m)=>n+m.yes,0);
  return {present,marked:marked.length,rate:share(present,marked.length),
    time:timed.length?timed.reduce((n,m)=>n+m.connected,0):null,score:share(yes,total),yes,total};
}

export function matchesCourse(c,m){
  return Boolean(c?.teacherId && m?.teacherId && key(c.subject) &&
    String(c.teacherId)===String(m.teacherId) && key(c.subject)===key(m.title));
}
