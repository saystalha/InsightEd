'use client';
import Link from 'next/link';
import {useState} from 'react';
import {summary,matchesCourse} from './records.mjs';

const card='rounded-2xl border border-slate-200 bg-white shadow-sm p-5 min-w-0';
const link='text-blue-700 hover:underline font-semibold';
const primary='inline-flex items-center justify-center rounded-xl bg-blue-600 text-white px-5 py-3 hover:bg-blue-700 font-semibold';
const field='rounded-xl border border-slate-200 bg-white px-3 py-2 max-w-full';
const zone={timeZone:'Asia/Karachi'};
const date=t=>t?new Date(t).toLocaleDateString('en-GB',{...zone,dateStyle:'medium'}):'—';
const clock=t=>t?new Date(t).toLocaleTimeString('en-GB',zone):'—';
const month=t=>new Date(t).toLocaleDateString('sv-SE',zone).slice(0,7);
const pct=n=>Number.isFinite(n)?n+'%':'No data';
const duration=ms=>Number.isFinite(ms)&&ms>=0?[ms/3600000,ms/60000%60,ms/1000%60].map(x=>String(Math.floor(x)).padStart(2,'0')).join(':'):'—';
const title=m=><div><strong className="text-base">{m.title}</strong> <span className="text-xs text-slate-500">{m.code}</span>
  <p className="text-xs text-slate-600 mt-1">{date(m.start)} · {m.teacher}</p></div>;

const homeIcons = {
  join: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 7l5 5-5 5M3 12h12',
  report: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 8h2M8 12h8M8 16h8',
  video: 'M4 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM16 10l6-3v10l-6-3',
  attendance: 'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM8 14l3 3 5-6',
  pulse: 'M2 12h5l3-9 5 18 3-9h4',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
};
function HomeIcon({name,large=false}){
  return <span aria-hidden="true" className={'grid place-items-center shrink-0 bg-blue-100/80 border border-blue-200 text-slate-900 '+(large?'h-12 w-12 rounded-2xl':'h-10 w-10 rounded-xl')}>
    <svg width={large?22:17} height={large?22:17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={homeIcons[name]}/>
    </svg>
  </span>;
}

function HomeActions({navigate}){
  const style='group relative isolate overflow-hidden flex flex-col items-start text-left gap-4 p-5 lg:p-8 rounded-[24px] border border-slate-200 bg-white shadow-[0_8px_26px_rgba(15,23,42,0.035)] transition hover:border-blue-300 hover:shadow-md motion-safe:hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-blue-600';
  return <div className="grid md:grid-cols-2 gap-5">
    <Link href="/dashboard/join-meeting" className={style}>
      <span aria-hidden="true" className="absolute -z-10 -right-8 -top-8 w-40 h-40 rounded-full bg-blue-100/60 blur-2xl"/>
      <HomeIcon name="join" large/>
      <div>
        <h2 className="text-xl font-black mb-1.5">Join a Meeting</h2>
        <p className="leading-relaxed text-slate-600">Enter a class code to join your classroom, or choose a live class below.</p>
      </div>
      <span className="mt-auto text-blue-700 font-bold text-[0.82rem] group-hover:underline">Join Classroom →</span>
    </Link>
    <button type="button" onClick={()=>navigate('nav-reports')} className={style}>
      <span aria-hidden="true" className="absolute -z-10 -right-8 -top-8 w-40 h-40 rounded-full bg-blue-100/60 blur-2xl"/>
      <HomeIcon name="report" large/>
      <span>
        <span className="block text-xl font-black mb-1.5">View My Reports</span>
        <span className="block leading-relaxed text-slate-600">Check your attendance, alertness and connected time for each completed class.</span>
      </span>
      <span className="mt-auto text-blue-700 font-bold text-[0.82rem] group-hover:underline">Open Reports →</span>
    </button>
  </div>;
}

function HomeStats({rows}){
  const s=summary(rows);
  return <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-4">
    {[
      ['video','Classes Joined',rows.length,'Completed sessions'],
      ['attendance','Attendance Rate',pct(s.rate),s.marked?s.present+' of '+s.marked+' marked present':'No attendance marks'],
      ['pulse','Alertness',pct(s.score),s.total?s.yes+' of '+s.total+' predictions':'No valid predictions'],
      ['time','Connected Time',duration(s.time),'Hours · Minutes · Seconds']
    ].map(([icon,label,value,note])=><div key={icon} className="flex flex-col items-start min-w-0 rounded-[20px] bg-white border border-slate-100 shadow-[0_6px_24px_rgba(15,23,42,0.04)] p-3 sm:p-5">
      <HomeIcon name={icon}/>
      <p className="mt-3 text-xs font-semibold text-slate-600">{label}</p>
      <p className="text-lg sm:text-2xl font-black tabular-nums tracking-tight my-1">{value}</p>
      <span className="mt-auto inline-block rounded-full border border-blue-100 bg-blue-50 text-blue-700 text-[0.7rem] font-medium px-2 py-1">{note}</span>
    </div>)}
  </div>;
}

function Stats({rows}){
  const s=summary(rows);
  return <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
    {[
      ['Classes joined',rows.length,'Completed sessions'],
      ['Attendance rate',pct(s.rate),s.marked?s.present+' of '+s.marked+' marked present':'No attendance marks'],
      ['Alertness',pct(s.score),s.total?s.yes+' of '+s.total+' predictions':'No valid predictions'],
      ['Connected time',duration(s.time),'Recorded hours, minutes, seconds']
    ].map(([label,value,note])=><div key={label} className={card}>
      <p className="text-slate-600">{label}</p><p className="my-2 text-xl lg:text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-slate-500">{note}</p></div>)}
  </div>;
}
function Status({m}){
  return <span className={'inline-flex py-1 px-3 rounded-full text-xs capitalize font-semibold '+(m.status==='present'?'bg-emerald-50 text-emerald-800':m.status==='absent'?'bg-amber-50 text-amber-900':'bg-slate-100 text-slate-600')}>{m.status||'Unrecorded'}</span>;
}
function List({rows,open}){
  if(!rows.length)return <p className="py-5 text-slate-600">No matching completed classes.</p>;
  return <div className="divide-y divide-slate-100">
    {rows.map(m=><div key={m.id} className="grid grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-4 items-center py-4">
      {title(m)}
      <div><Status m={m}/></div>
      <div><p className="text-xs text-slate-500">Attendance</p><strong>{pct(m.attendance)}</strong></div>
      <div><p className="text-xs text-slate-500">Alertness</p><strong>{pct(m.score)}</strong></div>
      <button className={link+' text-left'} onClick={()=>open(m.id)}>View report →</button>
    </div>)}
  </div>;
}
function Detail({m,back}){
  return <div className="space-y-5 text-sm text-slate-900">
    <button className={link} onClick={back}>← Back</button>
    <div className={card}>
      <div className="flex gap-4 items-center justify-between">{title(m)}<Status m={m}/></div>
      <p className="my-4 text-slate-600">{clock(m.start)} – {clock(m.end)} PKT · Class duration {duration(m.duration)}</p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-slate-100 pt-4">
        {[
          ['Connected',duration(m.connected)],['Attendance',pct(m.attendance)],
          ['Alertness',pct(m.score)],['Alert / Not alert',m.total?m.yes+' / '+(m.total-m.yes):'No data']
        ].map(([label,v])=><div key={label}><p className="text-slate-500">{label}</p><strong className="text-xl">{v}</strong></div>)}
      </div>
      {m.status==='absent' && <p className="mt-4 text-amber-900">Marked absent because you attended {pct(m.attendance)} of class time. At least 75% is required.</p>}
      {m.periods.length>0 && <details open className="mt-4"><summary className={link+' cursor-pointer'}>Join and leave times ({m.periods.length})</summary>
        {m.periods.map((p,i)=><p key={i} className="mt-2">{date(p.start)} · Joined {clock(p.start)} · Left {date(p.start)===date(p.end)?null:date(p.end)} {clock(p.end)} PKT</p>)}</details>}
    </div>
    <section className={card}>
      <h3 className="text-lg font-bold">Alertness by interval</h3>
      <p className="text-slate-600 my-2">Each row covers five minutes. Your activity does not affect attendance.</p>
      {!m.intervals.length?<p className="mt-4">{m.duration!=null&&m.duration<300000?'Class ended before the first five minutes.':'No saved activity intervals.'}</p>:
        <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left">
          <thead className="bg-slate-50"><tr>{['Interval · PKT','Alert','Not alert','Alertness','Result'].map(h=><th className="p-3" key={h}>{h}</th>)}</tr></thead>
          <tbody>{m.intervals.map(r=><tr key={r.index} className="border-t border-slate-100">
            {[clock(r.start)+' – '+clock(r.end),r.yes,r.no,pct(r.score),r.vote==='Active'?'Alert':r.vote==='Not active'?'Not alert':'Undetermined'].map((v,i)=><td key={i} className="p-3">{v}</td>)}
          </tr>)}</tbody></table></div>}
    </section>
  </div>;
}
function Live({live,refresh}){
  return <section className={card}>
    {refresh?<div className="flex flex-wrap gap-3 items-center justify-between">
      <h3 className="flex items-center gap-2 text-base font-bold">
        <span className={'w-2.5 h-2.5 rounded-full '+(live.length?'bg-blue-500':'bg-slate-300')}/>
        Live Classes {live.length>0&&<span className="text-xs rounded-full bg-blue-50 text-blue-700 px-2 py-1">{live.length} active</span>}
      </h3>
      <button type="button" className={link} onClick={refresh}>Refresh</button>
    </div>:<h3 className="text-lg font-bold">Live classes</h3>}
    {!live.length&&<p className="mt-2 text-slate-500">No live classes right now.</p>}
    {live.map(m=><div className="flex justify-between items-center gap-2 border-t border-slate-100 mt-3 pt-3" key={m._id}>
      <div><strong>{m.title}</strong><p className="text-slate-600">{m.teacherName} · {m.code}</p></div>
      <Link className={primary} href={'/dashboard/classroom/'+m.code+'?role=student'}>Join →</Link></div>)}
  </section>;
}
function Subjects({data,open,course,choose}){
  const current=data.courses.find(c=>c.id===course);
  if(current){
    const rows=data.rows.filter(m=>matchesCourse(current,m));
    return <div className="space-y-5 text-sm text-slate-900">
      <button className={link} onClick={()=>choose('')}>← All subjects</button>
      <div><h2 className="text-2xl font-bold">{current.subject}</h2><p className="text-slate-600">{current.teacher}</p></div>
      <Live live={data.live.filter(m=>matchesCourse(current,m))}/>
      <Stats rows={rows}/>
      <section className={card}><h3 className="text-lg font-bold mb-2">Classes you joined</h3>
        <List rows={rows} open={open}/></section>
    </div>;
  }
  return <section className="space-y-5 text-sm text-slate-900">
    <h2 className="text-2xl font-bold">My subjects</h2>
    {data.courses.length===0 && <p className={card}>No subjects assigned yet. You can still join a meeting from your dashboard.</p>}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{data.courses.map(c=>{
      const count=data.rows.filter(m=>matchesCourse(c,m)).length;
      const live=data.live.some(m=>matchesCourse(c,m));
      return <button key={c.id} className={card+' text-left hover:border-blue-400 transition-colors'} onClick={()=>choose(c.id)}>
        <div className="flex gap-4 items-center">
          <span className="grid place-items-center bg-blue-50 text-blue-700 rounded-2xl w-12 h-12 shrink-0 font-bold">{(c.subject||'—').slice(0,3).toUpperCase()}</span>
          <div><h3 className="font-bold text-xl">{c.subject||'Subject unlisted'}</h3><p className="text-slate-600">{c.teacher}</p></div>
        </div>
        <div className="flex flex-wrap gap-2 items-center justify-between border-t border-slate-100 mt-5 pt-4">
          <span>{count} {count===1?'class':'classes'} joined {live&&<strong className="text-emerald-700"> · Live now</strong>}</span>
          <span className={link}>View classes →</span>
        </div>
      </button>;
    })}</div>
  </section>;
}

function Trend({rows,open}){
  return <section className={card}>
    <h3 className="text-lg font-bold">Attendance and alertness by class</h3>
    <p className="mt-1 mb-4 text-slate-600">Select a session for details. Alertness is the share of valid predictions marked Alert.</p>
    {!rows.length&&<p>No sessions for this selection.</p>}
    {rows.map(m=><button key={m.id} onClick={()=>open(m.id)} className="w-full border-t border-slate-100 py-4 grid md:grid-cols-[1fr_2fr] items-center gap-4 text-left hover:bg-slate-50">
      {title(m)}
      <span className="space-y-2 block">
        {[['Attendance',m.attendance,'bg-blue-600'],['Alertness',m.score,'bg-teal-600']].map(([label,value,color])=>
          <span key={label} className="grid grid-cols-[80px_1fr_65px] gap-3 items-center text-xs">
            <span>{label}</span><span className="block rounded-full bg-slate-100 overflow-hidden h-2.5">
              <span className={'block h-full rounded-full '+color} style={{width:(value??0)+'%'}}/>
            </span><strong className="text-right">{pct(value)}</strong>
          </span>)}
      </span>
    </button>)}
  </section>;
}
export default function StudentDashboard({data,tab,navigate,refresh}){
  const [selected,select]=useState('');
  const [search,setSearch]=useState('');
  const [subject,setSubject]=useState('');
  const [period,setPeriod]=useState('');
  const [status,setStatus]=useState('');
  const [course,choose]=useState('');
  const home=tab==='nav-dashboard',stats=tab==='nav-analytics';
  if(!data)return <p role="status">Loading your classes…</p>;
  if(data.error)return <div role="alert">{data.error} <button className={link} onClick={refresh}>Retry</button></div>;
  const m=data.rows.find(r=>r.id===selected);
  if(m)return <Detail m={m} back={()=>select('')}/>;
  if(tab==='nav-subjects')return <Subjects data={data} course={course} choose={choose} open={select}/>;
  if(home)return <div className="space-y-6 text-slate-900 text-sm">
    {data.warning&&<p role="status">{data.warning}</p>}
    <HomeActions navigate={navigate}/>
    <HomeStats rows={data.rows}/>
    <Live live={data.live} refresh={refresh}/>
    <section className={card}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <h3 className="text-base font-bold">Recent Sessions</h3>
        <button className={link} onClick={()=>navigate('nav-reports')}>View all →</button>
      </div>
      {data.rows.length?<List rows={data.rows.slice(0,4)} open={select}/>:<p className="text-slate-500">Your completed classes will appear here.</p>}
    </section>
  </div>;
  const rows=data.rows.filter(r=>(!subject||r.title===subject)&&(!period||month(r.start)===period)&&(!status||r.status===status)&&
    [r.title,r.teacher,r.code].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  const months=Array.from(new Set(data.rows.filter(r=>r.start).map(r=>month(r.start))));
  return <div className="space-y-5 text-slate-900 text-sm">
    <div className="flex justify-between flex-wrap items-center gap-3">
      <h2 className="text-2xl font-bold">{stats?'My analytics':'My reports'}</h2>
      <div className="flex items-center gap-4"><button onClick={refresh} className={link}>Refresh</button>
</div>
    </div>
    {data.warning&&<p role="status">{data.warning}</p>}
    <div className="flex flex-wrap gap-2">
      <input className={field} aria-label="Search classes" placeholder="Subject, teacher or code" value={search} onChange={e=>setSearch(e.target.value)}/>
      <select className={field} aria-label="Subject" value={subject} onChange={e=>setSubject(e.target.value)}>
        <option value="">All subjects</option>{[...new Set(data.rows.map(r=>r.title))].sort().map(t=><option key={t}>{t}</option>)}
      </select>
      <select className={field} aria-label="Month" value={period} onChange={e=>setPeriod(e.target.value)}>
        <option value="">All months</option>{months.map(t=><option key={t} value={t}>{new Date(t+'-01T00:00Z').toLocaleDateString('en-GB',{...zone,year:'numeric',month:'long'})}</option>)}
      </select>
      <select className={field} aria-label="Attendance" value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="">All marks</option><option value="present">Present</option><option value="absent">Absent</option>
      </select>
      <button className={link} onClick={()=>{setSubject('');setSearch('');setPeriod('');setStatus('')}}>Reset</button>
    </div>
    <Stats rows={rows}/>
    {stats?<Trend rows={rows} open={select}/>:
      <section className={card}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-lg font-bold">Completed classes</h3>
        </div>
        <p className="text-slate-600 mb-3">Present at 75% or more of class time. Only classes you joined count.</p>
        <List rows={rows} open={select}/>
      </section>}
  </div>;
}
