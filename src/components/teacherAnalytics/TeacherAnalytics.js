'use client';
import {Fragment,useEffect,useState} from 'react';
import {analyze,day,subjectKey} from './stats.mjs';

const panel='rounded-2xl bg-white border border-slate-200 shadow-sm p-5';
const field='bg-white border border-slate-200 rounded-xl px-3 py-2 max-w-full';
const link='text-blue-700 font-semibold hover:underline';
const pct=n=>Number.isFinite(n)?n+'%':'No data';
const date=t=>t?new Date(t).toLocaleDateString('en-GB',{timeZone:'Asia/Karachi',day:'numeric',month:'short',year:'numeric'}):'—';
const monthLabel=m=>new Date(m+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});

function History({student,open}){
  return <div className="bg-slate-50 rounded-xl p-4">
    <h4 className="font-bold mb-2">{student.name} · Session history</h4>
    {student.history.map(h=><div key={h.id} className="flex flex-wrap justify-between items-center gap-4 border-t border-slate-200 py-3">
      <div className="min-w-40"><strong>{h.title}</strong> · {h.code}<p className="text-slate-500">{date(h.at)}</p></div>
      <div className="min-w-40"><strong>{pct(h.score)}</strong> active<p className="text-slate-500">{h.active} Active · {h.total-h.active} Not active</p></div>
      <div className="min-w-36">Attendance · {pct(h.attendance)}<p className="capitalize text-slate-500">{h.status||'Unrecorded'}</p></div>
      <button className={link} onClick={()=>open(h.id)}>View report →</button>
    </div>)}
  </div>;
}
function Results({sessions,open}){
  const [period,setPeriod]=useState('all');
  const [subject,setSubject]=useState('');
  const [selected,setSelected]=useState('');
  const [query,setQuery]=useState('');
  const months=[...new Set(sessions.filter(m=>m.at).map(m=>day(m.at).slice(0,7)))].filter(m=>m<day(new Date()).slice(0,7)).sort().reverse();
  const subjects=[...new Map(sessions.map(m=>[subjectKey(m.title),m.title||'Untitled'])).entries()].sort(([a],[b])=>a.localeCompare(b));
  const data=analyze(sessions,period,subject);
  const trend=data.list.slice(0,5).reverse();
  const rows=data.rows.filter(p=>(p.name+' '+(p.roll??'')).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="flex gap-2 flex-wrap">
      <select className={field} aria-label="Time period" value={period} onChange={e=>{setPeriod(e.target.value);setSelected('')}}>
        <option value="all">All time</option><option value="week">This week</option><option value="month">This month</option>
        {months.map(m=><option key={m} value={m}>{monthLabel(m)}</option>)}
      </select>
      <select className={field} aria-label="Subject" value={subject} onChange={e=>{setSubject(e.target.value);setSelected('')}}>
        <option value="">All subjects</option>
        {subjects.map(([id,title])=><option key={id} value={id}>{title}</option>)}
      </select>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[
        ['Average class focus',pct(data.average),data.monitored+(data.monitored===1?' session':' sessions')+' with a CFI'],
        ['Completed sessions',data.list.length,'Includes short classes'],
        ['Unique students',data.rows.length,data.ranked+' with activity data']
      ].map(([label,value,note])=><div className={panel} key={label}><p className="text-slate-600">{label}</p>
        <p className="text-3xl font-bold my-2">{value}</p><p className="text-xs text-slate-500">{note}</p></div>)}
    </div>
    <section className={panel}>
      <h3 className="font-bold text-lg">Class Focus Index</h3>
      <p className="text-slate-500 mb-4">Up to five recent sessions, oldest first. Select a session to open its report.</p>
      {trend.length===0 && <p>No completed sessions for these filters.</p>}
      {trend.map(m=><button key={m.id} onClick={()=>open(m.id)} className="w-full grid grid-cols-[minmax(90px,1fr)_2fr_70px] items-center gap-3 text-left py-2 hover:bg-slate-50 rounded-lg">
        <span className="min-w-0"><span className="block truncate font-semibold text-blue-700">{m.title} · {m.code}</span><span className="text-xs text-slate-500">{date(m.at)}</span></span>
        <span className="bg-slate-100 rounded-full h-3 overflow-hidden"><span className="block h-full bg-blue-600 rounded-full" style={{width:(m.cfi??0)+'%'}}/></span>
        <span className="text-right font-semibold">{pct(m.cfi)}</span>
      </button>)}
    </section>
    <section className={panel}>
      <div className="flex flex-wrap gap-3 items-center justify-between"><h3 className="font-bold text-lg">Student Engagement Leaderboard</h3>
        <input className={field} type="search" placeholder="Name or roll number" aria-label="Find a student" value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <p className="text-slate-600 mt-2 mb-4">Ranked by the share of valid predictions marked Active. Attendance is separate. Select a name to see session history.</p>
      {rows.length===0 ? <p>{query?'No matching students.':'No saved student records for these filters.'}</p> :
      <div className="overflow-x-auto"><table className="text-left w-full tabular-nums">
        <thead className="bg-slate-50 text-slate-600"><tr>{['Rank','Student name','Roll number','Sessions joined','Active / total','Engagement'].map(h=><th className="p-3 whitespace-nowrap font-semibold" key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map(p=><Fragment key={p.id}>
          <tr className="border-t border-slate-100">
            <td className="p-3">{p.rank===null?'—':'#'+p.rank}</td>
            <td className="p-3"><button className={link} aria-expanded={selected===p.id} onClick={()=>setSelected(selected===p.id?'':p.id)}>{p.name} {selected===p.id?'↑':'↓'}</button></td>
            <td className="p-3">{p.roll||'—'}</td><td className="p-3">{p.history.length}</td>
            <td className="p-3">{p.total?p.active+' / '+p.total:'—'}</td><td className="p-3 font-bold">{pct(p.score)}</td>
          </tr>
          {selected===p.id && <tr><td colSpan={6}><History student={p} open={open}/></td></tr>}
        </Fragment>)}</tbody>
      </table></div>}
      <p className="text-xs text-slate-500 mt-4">These estimates reflect detected alertness. They do not measure learning or academic ability. Students without predictions are unranked.</p>
    </section>
  </>;
}

export default function TeacherAnalytics({open,revision}){
  const [result,setResult]=useState(null);
  const [reload,setReload]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/teacher/analytics',{cache:'no-store',signal:controller.signal})
      .then(async r=>{
        const data=await r.json();
        if(!controller.signal.aborted)setResult(r.ok && Array.isArray(data.sessions)?data:{error:data.error||'Analytics unavailable.'});
      }).catch(()=>{if(!controller.signal.aborted)setResult({error:'Unable to load analytics. Please retry.'})});
    return ()=>controller.abort();
  },[reload,revision]);
  return <div className="space-y-5 text-sm text-slate-900">
    <div className="flex items-center justify-between gap-4"><div><h2 className="text-2xl font-bold">Classroom analytics</h2>
      <p className="text-slate-500 mt-1">Your completed meetings · Pakistan time</p></div>
      <button className={link} onClick={()=>setReload(v=>v+1)}>Refresh</button></div>
    {!result?<p role="status">Loading analytics…</p>:result.error?<p role="alert">{result.error}</p>:<Results sessions={result.sessions} open={open}/>}
  </div>;
}
