'use client';

import { useState, useEffect } from 'react';

const endpoint = '/api/teacher/attendance';
const fmt = (value, options) => value ? new Date(value).toLocaleString('en-GB',
  { ...options, timeZone: 'Asia/Karachi' }) : '—';
const date = v => fmt(v, { day: 'numeric', month: 'short', year: 'numeric', weekday: 'short' });
const time = v => fmt(v, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
function duration(ms) {
  if (!Number.isFinite(ms) || ms < 0) return '—';
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2,'0')).join(':');
}
function useRead(url) {
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw Error(data.error || 'Unable to load attendance.');
        if (!controller.signal.aborted) setResult({ url, attempt, data });
      } catch (e) {
        if (!controller.signal.aborted) setResult({ url, attempt, error: e.message });
      }
    }
    void load();
    return () => controller.abort();
  }, [url, attempt]);
  return { ...(result.url === url && result.attempt === attempt ? result : {}),
    retry: () => setAttempt(n => n + 1) };
}
const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
const field = 'rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 max-w-full';
function Loading({state}) {
  return <div className={card} role="status">{state.error || 'Loading attendance…'}
    {state.error && <button type="button" className="ml-3 text-blue-700" onClick={state.retry}>Retry</button>}
  </div>;
}

function Register({meetingId}) {
  const state = useRead(endpoint + '?meeting=' + encodeURIComponent(meetingId));
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const m = state.data?.meeting;
  if (!m) return <Loading state={state} />;
  const rows = m.attendanceResults;
  const available = rows.length > 0 && m.startedAt && m.endedAt;
  const present = rows.filter(r => r.status === 'present').length;
  const span = new Date(m.endedAt) - new Date(m.startedAt);
  const sessions = new Map();
  for (const s of m.studentAttendance) {
    if (!sessions.has(s.studentId)) sessions.set(s.studentId,[]);
    sessions.get(s.studentId).push(s);
  }
  const filtered = rows.filter(r => (status === 'all' || status === r.status) &&
    [r.name,r.rollNumber].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  async function download() {
    setBusy(true);
    setProblem('');
    try {
      const { attendanceWorkbook, attendanceFilename } = await import('./attendance.mjs');
      const blob = new Blob([attendanceWorkbook(m)], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attendanceFilename(m);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { setProblem(e.message); }
    finally { setBusy(false); }
  }
  return <>
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold">{m.title} <span className="ml-1 rounded-lg bg-blue-50 px-2 py-1 text-sm text-blue-800">{m.code}</span></h3>
          <p className="mt-2 text-sm text-slate-600">{date(m.startedAt)} · {time(m.startedAt)} – {time(m.endedAt)} PKT</p>
          <p className="text-sm text-slate-600">Host · {m.teacherName}</p>
        </div>
        <button type="button" disabled={!available || busy} onClick={download}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300">
          {busy ? 'Preparing…' : '↓ Download Excel'}
        </button>
      </div>
      {problem && <p role="alert" className="mt-3 text-red-700">{problem}</p>}
      {available && <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 lg:grid-cols-5">
        {[['Duration',duration(span)],['Students joined',rows.length],['Present',present],
          ['Absent',rows.length-present],['Required · 75%',duration(Math.ceil(span*0.75/1000)*1000)]].map(([label,value]) =>
          <div key={label}><div className="text-xs font-medium text-slate-600">{label}</div>
            <strong className="text-xl tabular-nums">{value}</strong></div>)}
      </div>}
    </section>
    {!available ? <section className={card}>No saved attendance for this class. An Excel file is available only for sessions with recorded attendance.</section> :
      <section className={card}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold">Students ({filtered.length})</h3>
          <div className="flex flex-wrap gap-2">
            <input type="search" aria-label="Search by student name or roll number" className={field}
              value={query} onChange={e => setQuery(e.target.value)} placeholder="Name or roll number" />
            <select aria-label="Attendance status" className={field} value={status} onChange={e => setStatus(e.target.value)}>
              <option value="all">All students</option><option value="present">Present</option><option value="absent">Absent</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600"><tr>{['Student','Roll number','Connected','Attendance','Status','Reason'].map(t=>
              <th key={t} className="whitespace-nowrap p-3">{t}</th>)}</tr></thead>
            <tbody>{filtered.map(r=>{
              const list = sessions.get(r.studentId) || [];
              const ok = r.status === 'present';
              return <tr className="border-b border-slate-100 align-top" key={r.studentId}>
                <td className="p-3 font-semibold">{r.name}
                  {!!list.length && <details className="mt-1 whitespace-nowrap text-xs font-normal text-blue-700">
                    <summary className="cursor-pointer">{list.length} connected {list.length===1?'period':'periods'}</summary>
                    {list.map(s=><p key={s.joinedAt} className="mt-1 text-slate-600">{time(s.joinedAt)} – {time(s.leftAt)}</p>)}
                  </details>}
                </td>
                <td className="p-3">{r.rollNumber || '—'}</td>
                <td className="p-3 tabular-nums">{duration(r.connectedMs)}</td>
                <td className="p-3 font-semibold">{Math.floor(10000*r.connectedMs/r.durationMs)/100}%</td>
                <td className="p-3"><span className={'rounded-full px-3 py-1 text-xs font-bold '+
                  (ok?'bg-emerald-50 text-emerald-800':'bg-red-50 text-red-700')}>{ok?'Present':'Absent'}</span></td>
                <td className="p-3 text-slate-600">{ok?'—':'Connected for less than 75% of class time'}</td>
              </tr>;
            })}</tbody>
          </table>
          {!filtered.length && <p className="p-4">No matching students.</p>}
        </div>
        <p className="mt-4 text-xs text-slate-600">The Excel workbook includes everyone who joined, regardless of filters. Time is shown as hours, minutes and seconds.</p>
      </section>}
  </>;
}

export default function TeacherAttendance({selected, onSelect}) {
  const state = useRead(endpoint);
  if (!state.data) return <Loading state={state} />;
  const meetings = state.data.meetings;
  const id = selected || meetings[0]?._id;
  return <div className="flex flex-col gap-5 text-slate-900">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h2 className="text-2xl font-bold">Attendance</h2>
        <p className="mt-1 text-sm text-slate-600">Present at 75% or more of class time. Activity scores do not affect attendance.</p></div>
      {!!meetings.length && <select className={field} aria-label="Select a completed class" value={id} onChange={e=>onSelect(e.target.value)}>
        {!meetings.some(m=>m._id===id) && <option value={id}>Select a completed class</option>}
        {meetings.map(m=><option key={m._id} value={m._id}>{m.title} · {m.code} · {date(m.startedAt||m.createdAt)}</option>)}
      </select>}
    </div>
    {meetings.some(m=>m._id===id) ? <Register key={id} meetingId={id} /> :
      <div className={card}>{meetings.length?'Select a completed class to see attendance.':'No completed classes found for your teacher account.'}</div>}
  </div>;
}
