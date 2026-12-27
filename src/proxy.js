import { NextResponse } from 'next/server';
import { valid } from './lib/runSession.mjs';

export function proxy(request) {
  const path=request.nextUrl.pathname;
  const page=path==='/dashboard'||path.startsWith('/dashboard/');
  const id=request.cookies.get('insighted_session')?.value;
  const proof=request.cookies.get('insighted_run')?.value;
  if (valid(id,proof)) return NextResponse.next();
  if (page) {
    const response=NextResponse.redirect(new URL('/login',request.url));
    for(const key of ['insighted_session','insighted_run','insighted_user'])response.cookies.delete(key);
    return response;
  }
  if(/^\/api\/auth\/(login|google|logout|signup|forgot-password|reset-password)\/?$/.test(path))return NextResponse.next();
  if(!id && !proof && !/^\/api\/(admin|teacher|auth)(\/|$)/.test(path))return NextResponse.next();
  return NextResponse.json({authenticated:false,error:'Please sign in again.'},
    {status:401,headers:{'Cache-Control':'private, no-store'}});
}
export const config={matcher:['/dashboard/:path*','/api/:path*']};
