import {createHmac, timingSafeEqual} from 'node:crypto';

function mac(id,end) {
  const key=process.env.INSIGHTED_RUN_KEY;
  if(!key) throw new Error('Start InsightEd using npm start or npm run dev.');
  return createHmac('sha256',key).update('insighted-session:'+id+':'+end).digest('hex');
}
export function issue(id,seconds) {
  const end=Date.now()+seconds*1000;
  return end+'.'+mac(id,end);
}
export function valid(id,proof) {
  if(!process.env.INSIGHTED_RUN_KEY || !/^[a-f0-9]{24}$/i.test(id||'') ||
     !/^\d{13}\.[a-f0-9]{64}$/.test(proof||'')) return false;
  const [end,tag]=proof.split('.');
  return Number(end)>Date.now() && timingSafeEqual(Buffer.from(tag,'hex'),Buffer.from(mac(id,end),'hex'));
}
