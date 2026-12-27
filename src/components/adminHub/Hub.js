'use client';
import {readSheet} from './sheet.mjs';
import {useState} from 'react';
import {name,key} from './roster.mjs';

const card='bg-white rounded-2xl border border-slate-200 shadow-sm p-5 min-w-0';
const field='block w-full min-w-0 p-3 rounded-xl border border-slate-200 bg-white mt-1 text-sm';
const button='rounded-xl px-4 py-3 bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:opacity-50';
export function Faculty({users,query,links,actions}){
  const list=users.filter(t=>t.role==='teacher'&&key([name(t),t.email,t.department,...(t.subjects||[])].join(' ')).includes(key(query)));
  if(!list.length)return <p>No matching teachers.</p>;
  return <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-start text-sm text-slate-900">
    {list.map(t=>{
      const enrolled=links.filter(l=>String(l.teacherId)===t._id);
      const subjects=[...new Set([...(t.subjects||[]),...enrolled.map(l=>l.subject)].filter(Boolean))];
      return <article className={card} key={t._id}>
        <details>
          <summary className="cursor-pointer list-none group">
            <span className="flex gap-3 items-center">
              <span className="rounded-full bg-blue-100 text-blue-800 font-bold grid place-items-center w-11 h-11 shrink-0">{t.firstName?.[0]}{t.lastName?.[0]}</span>
              <span className="min-w-0"><strong className="block text-base break-words">{name(t)}</strong><span className="break-all text-xs text-slate-500">{t.email}</span></span>
            </span>
            <span className="block my-4 text-slate-600">{t.department||'Department unassigned'}</span>
            <span className="flex gap-2 items-center justify-between font-semibold text-blue-700">
              {subjects.length} subjects · {new Set(enrolled.map(l=>l.studentId)).size} students
              <span className="group-open:rotate-180">⌄</span>
            </span>
          </summary>
          <div className="mt-3 space-y-2">
            {!subjects.length&&<p>No subjects assigned.</p>}
            {subjects.map(s=><div key={s} className="flex justify-between gap-2 rounded-lg bg-slate-50 p-2">
              <strong>{s}</strong><span>{enrolled.filter(l=>l.subject===s).length} enrolled</span>
            </div>)}
          </div>
        </details>
        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-slate-100">{actions(t)}</div>
      </article>;
    })}
  </div>;
}
export function Mapping({users,links,reload}){
  const [student,pick]=useState(''),[teacher,assign]=useState(''),[subject,choose]=useState('');
  const [query,search]=useState(''),[busy,wait]=useState(false),[message,say]=useState('');
  const [batch,show]=useState(null),[allow,confirmNew]=useState(false);
  const s=users.find(u=>u._id===student),t=users.find(u=>u._id===teacher);
  const options=role=>users.filter(u=>u.role===role).map(u=><option key={u._id} value={u._id}>{name(u)} · {u.rollNumber||u.email}</option>);
  const visible=links.filter(l=>key([l.student,l.email,l.roll,l.teacher,l.subject].join(' ')).includes(key(query)));
  const pending=batch?.preview.filter(r=>!r.error&&!r.skip)||[];
  const accounts=new Set(pending.filter(r=>r.create).map(r=>r.studentEmail)).size;
  async function send(body,method='POST'){
    const res=await fetch('/api/admin/relationships',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await res.json();
    if(!res.ok)throw Error(data.error||'Please retry.');
    return data;
  }
  async function run(task){
    wait(true);say('');
    try{await task()}catch(e){say(e.message)}finally{wait(false)}
  }
  async function saved(result){
    show(null);confirmNew(false);say(result.message);await reload();
  }
  function link(e){
    e.preventDefault();
    run(async()=>{
      const rows=[{studentEmail:s.email,rollNumber:s.rollNumber||'',teacherEmail:t.email,subject}];
      const {preview}=await send({rows});
      if(preview[0].error||preview[0].skip||preview[0].create)return say(preview[0].error||'Already linked or account changed. Refresh your list.');
      await saved(await send({rows,preview,apply:true}));
    });
  }
  function upload(e){
    const file=e.target.files?.[0];e.target.value='';
    if(!file)return;
    show(null);confirmNew(false);
    run(async()=>{
      const rows=await readSheet(file);
      const {preview}=await send({rows});
      show({rows,preview});
    });
  }
  return <div className="space-y-5 text-sm text-slate-900">
    <h2 className="text-xl font-black">Relationship Engine</h2>
    {message&&<p role="status" className="bg-blue-50 rounded-xl p-3">{message}</p>}
    {batch&&<section className={card+' space-y-4'}>
      <h3 className="font-bold">Preview · {pending.length} new links · {accounts} new accounts · {batch.preview.filter(r=>r.skip).length} skipped</h3>
      <div className="max-h-72 overflow-auto">{batch.preview.map(r=><div key={r.row} className="py-2 border-b border-slate-100 break-words">
        Row {r.row} · {r.studentEmail} ({r.rollNumber}) · {r.subject} · {r.teacherEmail} — <strong className={r.error?'text-red-700':'text-blue-700'}>{r.error||(r.skip?'Duplicate, skipped':r.create?'New student':'New link')}</strong>
      </div>)}</div>
      {accounts>0&&<label className="block"><input type="checkbox" checked={allow} onChange={e=>confirmNew(e.target.checked)}/> Create {accounts} new student accounts. Students must use Forgot Password to set their password. No welcome emails will be sent.</label>}
      {batch.preview.some(r=>r.error)&&<p>Correct errors and upload again before importing.</p>}
      <button className={button} disabled={busy||!pending.length||batch.preview.some(r=>r.error)||(accounts>0&&!allow)} onClick={()=>run(async()=>saved(await send({...batch,apply:true,allowCreate:allow})))}>Confirm import</button>
      <button className="ml-4" disabled={busy} onClick={()=>show(null)}>Cancel</button>
    </section>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]">
      <aside className={card}>
      <form className="space-y-3" onSubmit={link}>
        <h3 className="font-bold text-base">Link a student</h3>
        <label className="block">Student<select required className={field} value={student} onChange={e=>pick(e.target.value)}><option value="">Choose student</option>{options('student')}</select></label>
        <label className="block">Teacher<select required className={field} value={teacher} onChange={e=>{assign(e.target.value);choose('')}}><option value="">Choose teacher</option>{options('teacher')}</select></label>
        <label className="block">Subject<select required className={field} value={subject} onChange={e=>choose(e.target.value)}><option value="">Choose subject</option>{t?.subjects?.map(v=><option key={v}>{v}</option>)}</select></label>
        <button className={button+' w-full'} disabled={busy||!s||!t||!subject}>Link student</button>
      </form>
      <label className="relative mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 focus-within:ring-2 focus-within:ring-blue-500">
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>
        Upload sheet
        <input type="file" accept=".xlsx,.csv" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={upload} disabled={busy}/>
      </label>
      {busy&&<p role="status" className="text-xs mt-2">Processing…</p>}
      </aside>
    <section className={card}>
      <h3 className="flex gap-2 items-center font-bold text-base">Current enrollments <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-xs">{visible.length}</span></h3>
      <input className={field+' mt-4 mb-4'} aria-label="Search enrollments" placeholder="Search student, roll number, teacher or subject" value={query} onChange={e=>search(e.target.value)}/>
      {!visible.length?<p className="py-5 text-center text-slate-500">No matching enrollments.</p>:
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs">
            <tr>{['Student','Teacher','Subject','Action'].map(h=><th key={h} scope="col" className={'px-3 py-3 font-semibold '+(h==='Action'?'text-right':'')}>{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map(l=><tr key={l.id} className="hover:bg-slate-50">
              <td className="px-3 py-3"><strong className="block font-semibold">{l.student}</strong>
                {l.roll&&<span className="text-xs text-slate-500">Roll {l.roll}</span>}</td>
              <td className="px-3 py-3">{l.teacher}</td>
              <td className="px-3 py-3"><span className="inline-block rounded-md bg-blue-50 text-blue-800 px-2 py-1 text-xs font-semibold">{l.subject||'—'}</span></td>
              <td className="px-3 py-3 text-right"><button type="button" className="text-red-700 text-xs font-semibold hover:underline" disabled={busy} onClick={()=>{
                if(window.confirm('Unlink '+l.student+' from '+l.subject+' with '+l.teacher+'?'))run(async()=>saved(await send({id:l.id},'DELETE')));
              }}>Unlink</button></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    </section>
    </div>
  </div>;
}
