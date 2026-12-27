import { cookies } from 'next/headers';
import { valid } from '@/lib/runSession.mjs';
export async function GET(){
  const jar=await cookies();
  const ok=valid(jar.get('insighted_session')?.value,jar.get('insighted_run')?.value);
  return new Response(null,{status:ok?204:401,headers:{'Cache-Control':'private, no-store'}});
}
