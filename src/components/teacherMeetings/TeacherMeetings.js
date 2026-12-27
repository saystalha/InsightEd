'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const zone = {timeZone:'Asia/Karachi'};
const day = t => t ? new Date(t).toLocaleDateString('en-CA',zone) : '';
const date = t => t ? new Date(t).toLocaleDateString('en-GB',{...zone,dateStyle:'medium'}) : '—';
const time = t => t ? new Date(t).toLocaleTimeString('en-GB',zone) : '—';
const duration = ms => Number.isFinite(ms) && ms>=0 ? [ms/3600000,ms/60000%60,ms/1000%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':') : '—';
const lengthOf = m => m.startedAt && m.endedAt ? duration(Date.parse(m.endedAt)-Date.parse(m.startedAt)) : '—';
const pct = n => Number.isFinite(n) ? n+'%' : 'No data';
const panel='rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
const link='font-semibold text-blue-700 hover:underline';
const field='rounded-xl border border-slate-200 px-3 py-2 bg-white min-w-0';
const primary='rounded-xl bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700';
function Stats({items}) {
  return <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{items.map(([label,value])=>
    <div key={label} className={panel}><div className="text-slate-500">{label}</div><div className="mt-2 text-xl font-bold tabular-nums">{value}</div></div>)}</div>;
}
function Grid({headers,rows}) {
  return <div className="overflow-x-auto"><table className="w-full text-left whitespace-nowrap tabular-nums">
    <thead className="bg-slate-50 text-slate-600"><tr>{headers.map(h=><th className="px-3 py-3 font-medium" key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i} className="border-t border-slate-100">{row.map((v,j)=><td key={j} className="p-3">{v}</td>)}</tr>)}</tbody>
  </table></div>;
}
function Detail({id,attendance}) {
  const [data,setData]=useState(null);
  const [retry,setRetry]=useState(0);
  const [selected,setSelected]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/teacher/meetings?meeting='+encodeURIComponent(id),{cache:'no-store',signal:controller.signal})
      .then(r=>r.json()).then(d=>{if(!controller.signal.aborted)setData(d)})
      .catch(()=>{if(!controller.signal.aborted)setData({error:'Could not load report.'})});
    return ()=>controller.abort();
  },[id,retry]);
  if(!data)return <p>Loading report…</p>;
  const m=data.report;
  if(!m)return <p role="alert">{data.error} <button className={link} onClick={()=>{setData(null);setRetry(retry+1)}}>Retry</button></p>;
  const student=m.roster.find(p=>p.id===selected);
  const marked=m.roster.filter(p=>p.attendance);
  const missing=m.expected!==null && m.expected>m.intervals.length;
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-2xl font-bold">{m.title} <span className="text-sm text-blue-700">{m.code}</span></h2>
      <p className="mt-1 text-slate-600">{m.teacherName} · {date(m.startedAt)} · {time(m.startedAt)} – {time(m.endedAt)} PKT</p></div>
      <button className={primary} onClick={()=>attendance(id)}>View attendance →</button>
    </div>
    <Stats items={[[ 'Duration',lengthOf(m)],['Overall CFI',pct(m.cfi)],['Saved intervals',m.intervals.length],['Present / marked',marked.length ? marked.filter(p=>p.attendance.status==='present').length+' / '+marked.length : '—']]}/>
    <section className={panel}>
      <h3 className="font-bold text-lg">Class Focus Index</h3>
      <p className="my-2 text-slate-600">Each completed 5-minute interval counts one vote per classified student. Attendance uses the full session.</p>
      {missing && <p className="my-3 text-amber-800">Expected {m.expected} complete intervals based on class time. Found {m.intervals.length} finalized records.</p>}
      {m.intervals.length ? <Grid headers={['Interval · PKT','Votes received','Active','Not active','Undetermined','CFI','Threshold']} rows={m.intervals.map(r=>[
        time(r.start)+' – '+time(r.end),r.received+' / '+r.total,r.active,r.inactive,r.unknown,
        <strong key="cfi" className={r.low?'text-amber-700':'text-blue-700'}>{pct(r.cfi)}</strong>,
        pct(m.threshold)+(r.low?' · Below':'')
      ])}/> : <p>{m.expected===0?'This class ended before the first 5 minutes.':'No finalized focus records.'}</p>}
    </section>
    <section className={panel}>
      <h3 className="font-bold text-lg mb-3">Students ({m.roster.length})</h3>
      {m.roster.length ? <Grid headers={['Student','Roll number','Connected','Attendance','Status','Activity reports']} rows={m.roster.map(p=>[
        <button key={p.id} className={link} aria-expanded={selected===p.id} onClick={()=>setSelected(selected===p.id?'':p.id)}>{p.name} {selected===p.id?'↑':'↓'}</button>,
        p.rollNumber||'—',duration(p.attendance?.connectedMs),pct(p.attendance?.percentage),
        <span key="status" className="capitalize">{p.attendance?.status||'Unrecorded'}</span>,p.reports.length
      ])}/> : <p>No saved student records.</p>}
      {student && <div className="mt-4 rounded-xl bg-blue-50 p-4">
        <h4 className="font-bold mb-2">{student.name} · Individual activity</h4>
        {student.reports.length ? <Grid headers={['Interval','Active predictions','Not active predictions','Active share','Vote']} rows={student.reports.map(r=>[
          r.intervalIndex+1,r.active,r.inactive,pct(r.percentage),r.status==='not-active'?'Not active':r.status==='active'?'Active':'Undetermined'
        ])}/> : <p>No individual activity reports were saved.</p>}
      </div>}
    </section>
    {[['Topic markers',m.topics],['Class chat',m.messages]].map(([label,rows])=><details key={label} className={panel}>
      <summary className="cursor-pointer font-bold">{label} ({rows.length})</summary>
      {rows.length===0 && <p className="mt-3">No entries recorded.</p>}
      {rows.map((r,i)=><p key={i} className="mt-3 break-words"><span className="text-slate-500">{r.time} · </span>{r.sender && <strong>{r.sender} </strong>}{r.label??r.msg}</p>)}
    </details>)}
  </>;
}
export default function TeacherMeetings({meetings,error,refresh,id,open,attendance,end,average}) {
  const [filters,set]=useState({q:'',status:'',date:'',score:'',page:1});
  function bind(key){
    return {value:filters[key],onChange:e=>set({...filters,[key]:e.target.value,page:1}),className:field};
  }
  const list=meetings.filter(m=>
    (m.title+' '+m.code).toLowerCase().includes(filters.q.trim().toLowerCase()) &&
    (!filters.status || filters.status===(m.active?'Live':'Ended')) &&
    (!filters.date || day(m.startedAt||m.createdAt)===filters.date) &&
    (!filters.score || filters.score===(m.cfi==null?'No data':m.cfi<m.threshold?'Below threshold':'At or above threshold')));
  const pages=Math.max(1,Math.ceil(list.length/8));
  const page=Math.min(pages,filters.page);
  const below=meetings.filter(m=>m.cfi!=null && m.cfi<m.threshold).length;
  return <div className="space-y-5 text-sm text-slate-900">
    {id ? <>
      <button className={link} onClick={()=>open('')}>← My Meetings</button>
      <Detail key={id} id={id} attendance={attendance}/>
    </> : <>
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h2 className="font-bold text-2xl">My Meetings</h2>
        <Link className={primary} href="/dashboard/create-meeting">+ Start new meeting</Link>
      </div>
      {error ? <p className={panel} role="status">{error} <button className={link} onClick={refresh}>Refresh</button></p> : <>
        <Stats items={[[ 'Total meetings',meetings.length],['Live now',meetings.filter(m=>m.active).length],['Average CFI',average],['Below threshold',below]]}/>
        <section className={panel}>
          <div className="flex flex-wrap gap-3 mb-5">
            <input aria-label="Search meetings" placeholder="Search subject or code" {...bind('q')}/>
            <input type="date" aria-label="Meeting date" {...bind('date')}/>
            <select aria-label="Meeting status" {...bind('status')}><option value="">All meetings</option><option>Live</option><option>Ended</option></select>
            <select aria-label="Class focus" {...bind('score')}><option value="">All CFI scores</option><option>Below threshold</option><option>At or above threshold</option><option>No data</option></select>
            <button className={link} onClick={()=>set({q:'',date:'',status:'',score:'',page:1})}>Reset</button>
          </div>
          {list.length ? <Grid headers={['Meeting','Start · PKT','Duration','Class focus','Present / joined','Actions']} rows={list.slice((page-1)*8,page*8).map(m=>[
            <div key="subject"><strong>{m.title}</strong><div className="text-slate-500">{m.code} · {m.active?'Live':'Ended'}</div></div>,
            <div key="date">{date(m.startedAt||m.createdAt)}<div className="text-slate-500">{time(m.startedAt)}</div></div>,
            lengthOf(m),m.active?'Pending':pct(m.cfi),m.joined?m.present+' / '+m.joined:'—',
            m.active?<div key="live" className="flex gap-3"><Link className={link} href={'/dashboard/classroom/'+m.code+'?role=teacher'}>Return</Link><button className="text-red-700" onClick={()=>end(m.code)}>End</button></div>:
            <button key="report" className={link} onClick={()=>open(m._id)}>View report →</button>
          ])}/> : <p>No meetings found.</p>}
          {pages>1 && <div className="mt-4 flex gap-4 justify-end"><button disabled={page===1} onClick={()=>set({...filters,page:page-1})}>Previous</button>{page} / {pages}<button disabled={page===pages} onClick={()=>set({...filters,page:page+1})}>Next</button></div>}
        </section>
      </>}
    </>}
  </div>;
}
