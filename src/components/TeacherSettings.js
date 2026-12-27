'use client';

import {useState} from 'react';

const card='rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6';
const action='text-blue-700 font-semibold hover:underline disabled:opacity-50';

function PasswordForm({user,close}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState(null);
  const [visible,setVisible]=useState(false);
  async function send(e){
    e.preventDefault();
    const form=e.currentTarget;
    const values=new FormData(form);
    const currentPassword=values.get('currentPassword');
    const password=values.get('password');
    if(password!==values.get('confirm'))return setMessage({error:'New passwords do not match.'});
    if(!password.trim()||password===currentPassword)return setMessage({error:'Choose a different new password.'});
    await request('/api/auth/me','PUT',{currentPassword,password},form);
  }
  async function request(url,method,body,form){
    setBusy(true);
    setMessage(null);
    try{
      const res=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await res.json();
      if(!res.ok||data.success===false){
        setMessage({error:data.error||'Unable to complete this request.'});
        return;
      }
      form?.reset();
      setVisible(false);
      setMessage({success:form?'Password updated.':'Check your email for password reset instructions.'});
    }catch{
      setMessage({error:'Could not reach the server. Try again.'});
    }finally{setBusy(false)}
  }
  return <form className="mt-5 max-w-md space-y-4" onSubmit={send}>
    <input hidden readOnly name="username" autoComplete="username" value={user.email||''}/>
    {['Current password','New password','Confirm new password'].map((label,i)=>
      <label className="block font-medium" key={label}>{label}
        <input required name={['currentPassword','password','confirm'][i]} type={visible?'text':'password'}
          minLength={i?6:undefined} autoComplete={i?'new-password':'current-password'} disabled={busy}
          className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 focus:ring-2 focus:ring-blue-500"/>
      </label>)}
    <div className="flex justify-between flex-wrap gap-2">
      <label className="flex gap-2 items-center"><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/>Show passwords</label>
      <button className={action} type="button" disabled={busy||!user.email}
        onClick={()=>request('/api/auth/forgot-password','POST',{email:user.email})}>Forgot password?</button>
    </div>
    {message && <p role="status" className={message.error?'text-red-700':'text-emerald-700'}>{message.error||message.success}</p>}
    <div className="flex gap-5 items-center">
      <button disabled={busy} type="submit" className="bg-blue-600 rounded-xl px-4 py-2.5 text-white font-semibold disabled:opacity-50">Update password</button>
      <button type="button" disabled={busy} onClick={close}>Close</button>
    </div>
  </form>;
}

export default function TeacherSettings({user,edit,children}){
  const [changing,setChanging]=useState(false);
  return <div className="space-y-5 max-w-4xl text-sm text-slate-900">
    <h2 className="text-2xl font-bold">Settings</h2>
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <span className="rounded-full bg-blue-50 text-blue-700 font-bold text-lg h-12 w-12 shrink-0 grid place-items-center">{user.firstName?.[0]}{user.lastName?.[0]}</span>
          <div className="min-w-0"><h3 className="text-lg font-bold">{user.firstName} {user.lastName}</h3>
            <p className="text-slate-600 break-all">{user.email}</p></div>
        </div>
        <button className={action} onClick={edit}>Edit profile</button>
      </div>
    </section>
    <section className={card}>
      <div className="flex items-center flex-wrap gap-3 justify-between">
        <div><h3 className="font-bold text-lg">Account security</h3>
          <p className="text-slate-600">Enter your current password to change it.</p></div>
        {!changing && <button className={action} onClick={()=>setChanging(true)}>Change password</button>}
      </div>
      {changing && <PasswordForm user={user} close={()=>setChanging(false)}/>}
    </section>
    {children}
  </div>;
}

export function Preferences({values,change,error,student=false}){
  return <section className={card}>
    <h3 className="text-lg font-bold">Notifications</h3>
    <p className="text-slate-600 mb-3">Choose what appears under the bell on this browser.</p>
    {(student?['Live Class','Academic Link']:['Live Classroom','Join Request','Enrollment','Session Concluded']).map((key,i)=>
      <label className="flex items-center justify-between py-3 border-t border-slate-100 gap-4 cursor-pointer" key={key}>
        <span>{(student?['Live classes','Subject enrollments']:['Live classes','Requests to join','Student enrollments','Completed meetings'])[i]}</span>
        <input type="checkbox" className="w-5 h-5 accent-blue-600" checked={values[key]!==false} onChange={e=>change(key,e.target.checked)}/>
      </label>)}
    {error && <p role="alert">Could not save on this browser. Changes apply until refresh.</p>}
  </section>;
}
