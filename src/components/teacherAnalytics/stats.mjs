const dateFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Karachi',year:'numeric',month:'2-digit',day:'2-digit'});
export const day = t => dateFormat.format(new Date(t));
export const subjectKey = s => (s||'Untitled').trim().replace(/\s+/g,' ').toLowerCase();
const percent = (n,d) => d ? Number((100*n/d).toFixed(2)) : null;

export function compact(m,report) {
  const people = report.roster.map(p=>{
    let active=0,total=0;
    for(const r of p.reports){
      if(![r.active,r.inactive].every(n=>Number.isSafeInteger(n)&&n>=0)) continue;
      active+=r.active;
      total+=r.active+r.inactive;
    }
    return {id:p.id,name:p.name,roll:p.rollNumber,active,total,
      attendance:p.attendance?.percentage??null,status:p.attendance?.status??null};
  });
  return {id:String(m._id),code:m.code,title:m.title,at:m.startedAt||m.createdAt,
    cfi:report.cfi,people};
}

export function analyze(sessions,period='all',subject='',now=new Date()){
  const today=day(now);
  const monday=new Date(today+'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
  const start=monday.toISOString().slice(0,10);
  const list=sessions.filter(m=>{
    if(subject && subjectKey(m.title)!==subject)return false;
    if(period==='all')return true;
    if(!m.at)return false;
    const d=day(m.at);
    if(period==='week')return d>=start && d<=today;
    return d.slice(0,7)===(period==='month'?today.slice(0,7):period);
  }).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  const people=new Map();
  for(const m of list){
    for(const p of m.people){
      if(!people.has(p.id)) people.set(p.id,{id:p.id,name:p.name,roll:p.roll,active:0,total:0,history:[],rank:null});
      const s=people.get(p.id);
      s.active+=p.active;
      s.total+=p.total;
      s.history.push({id:m.id,at:m.at,code:m.code,title:m.title,score:percent(p.active,p.total),
        active:p.active,total:p.total,attendance:p.attendance,status:p.status});
    }
  }
  const rows=[...people.values()].map(s=>({...s,score:percent(s.active,s.total)}))
    .sort((a,b)=>(b.score??-1)-(a.score??-1)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  rows.forEach((s,i)=>{
    if(s.score!==null) s.rank=i && rows[i-1].score===s.score ? rows[i-1].rank : i+1;
  });
  const scores=list.map(m=>m.cfi).filter(Number.isFinite);
  return {list,rows,average:scores.length?Number((scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(2)):null,
    monitored:scores.length,ranked:rows.filter(s=>s.total>0).length};
}
