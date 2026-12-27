'use client';

import {useEffect,useRef,useState} from 'react';

export default function LiveCoach({stream,muted,code,report,alertOpen,setReply}) {
  const trigger=useRef(null);
  const seen=useRef(null);
  const track=stream?.getAudioTracks()[0];
  const active= !muted && !!track;
  useEffect(()=>{
    const local=['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
    if(!local || !active){
      trigger.current=id=>queueMicrotask(()=>setReply({id,reason:!local?'Open on localhost':muted?'Host mic muted':'No mic track'}));
      return ()=>{trigger.current=null;};
    }
    let closed=false,rec,timer,waiting=false;
    let queue=Promise.resolve(),pending=0,issue='';
    const tab=crypto.randomUUID();
    const signal=new AbortController();
    const send=async(action,body,event='')=>{
      const response=await fetch('/api/teacher/coach',{method:'POST',body,
        signal:signal.signal,headers:{'x-code':code,'x-action':action,'x-tab':tab,'x-event':event}});
      if(!response.ok)throw Error(String(response.status));
      return response.json();
    };
    function enqueue(blob){
      if(pending>=2)return;
      pending++;
      queue=queue.then(async()=>{
        if(closed)return;
        try{
          const result=await send('clip',blob);
          if(result.heard)issue='';
        }catch(e){issue='Audio request '+e.message;if(!closed)console.warn('[Coach]',issue);}
      }).finally(()=>{pending--;});
    }
    function start(){
      if(closed || track.readyState!=='live')return;
      if(!track.enabled){timer=setTimeout(start,500);return;}
      try{
        const r=new MediaRecorder(new MediaStream([track]),{audioBitsPerSecond:96000});
        const chunks=[];
        r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
        r.onstop=()=>{
          if(closed)return;
          if(track.readyState==='live' && track.enabled && chunks.length){
            enqueue(new Blob(chunks,{type:r.mimeType||'audio/webm'}));
          }
          start();
        };
        r.start();
        rec=r;
        timer=setTimeout(()=>{if(r.state==='recording')r.stop();},22000);
      }catch{issue='Recorder unavailable';console.warn('[Coach]',issue);}
    }
    trigger.current=async id=>{
      if(waiting || closed)return;
      waiting=true;
      try{
        // Finish the clip that contains the last words before the alert.
        if(rec?.state==='recording'){
          clearTimeout(timer);
          const r=rec;
          await new Promise(resolve=>{r.addEventListener('stop',resolve,{once:true});r.stop();});
        }
        await queue;
        if(closed)return;
        const data=await send('alert',undefined,id);
        if(!closed)setReply({...data,id,reason:data.reason==='No clear recent speech' && issue ? issue : data.reason});
        if(!closed)console.info('[Coach] Tip source',data.source);
      }catch(e){
        if(!closed)setReply({id,reason:'Coach request '+e.message});
      }finally{waiting=false;}
    };
    timer=setTimeout(start,0);
    return ()=>{
      closed=true;
      trigger.current=null;
      clearTimeout(timer);
      if(rec?.state==='recording')rec.stop();
      signal.abort();
      fetch('/api/teacher/coach',{method:'POST',headers:{'x-code':code,'x-action':'clear','x-tab':tab},keepalive:true}).catch(()=>{});
    };
  },[active,track,code,setReply,muted]);

  useEffect(()=>{
    const id=report?._id;
    if(!id || !alertOpen || report.belowThreshold!==true || seen.current===id)return;
    seen.current=id;
    if(trigger.current)trigger.current(id);
    else console.info('[Coach] Local prompt only. Use localhost and an unmuted host mic for speech context.');
  },[alertOpen,report]);

  return null;
}

const activities=[
 'Chat mein ek intentionally wrong answer likhwayein. Class ko uski galti pakarne ke liye 20 seconds dein.',
 'Ek example halfway solve karein. Sab next step predict karke ek saath chat mein bhejein.',
 'Students ko 15 seconds dein. Concept sirf 5 words mein explain karna hai.',
 'Ek true aur ek false statement dein. Students A ya B vote karein, phir reason poochhein.',
 'Ek rule change karein. Students predict karein ke result kaise badlega.',
 'Students se poochhein, is method ko fail karne wala sabse chhota example kya hoga?'
];
export function CoachIdeas({reply,eventId}){
  const [index,setIndex]=useState(0);
  const offset=Array.from(String(eventId)).reduce((n,c)=>(n*31+c.charCodeAt(0))%activities.length,0);
  const specific=reply?.ideas || [];
  const local=[...activities.slice(offset),...activities.slice(0,offset)];
  const list=specific.length>=3?specific:[...specific,...local];
  const pos=index%list.length;
  const label=pos<specific.length && reply?.source==='Gemini'?'AI teaching tip':'Quick activity';
  return <div className="mt-1 text-xs leading-5 text-[#c8e0ff]">
    <span role="status" aria-live="polite"><strong>{label}</strong> · {list[pos]}</span>
    <button type="button" className="ml-2 font-semibold text-[#a8c7fa] underline underline-offset-2" onClick={()=>setIndex(n=>n+1)}>Another suggestion ↻</button>
    {reply?.reason && <span className="ml-2 text-[11px] text-white/65">{reply.reason}</span>}
  </div>;
}
