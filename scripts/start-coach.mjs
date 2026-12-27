import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {createServer} from 'node:net';
import {resolve} from 'node:path';
const python=resolve(process.platform==='win32'?'.venv-assistant/Scripts/python.exe':'.venv-assistant/bin/python');
const portFree=await new Promise(done=>{
  const s=createServer();
  s.once('error',()=>done(false));
  s.listen(8766,'127.0.0.1',()=>s.close(()=>done(true)));
});
let coach,stopping=false;
if(portFree && existsSync(python)){
  coach=spawn(python,['-u','scripts/insighted-coach.py'],{stdio:'inherit'});
  coach.on('error',e=>console.warn('[Coach] Python unavailable:',e.code));
  coach.on('exit',code=>{if(!stopping)console.warn('[Coach] Python stopped',code,'- local prompts remain available.');});
}else console.warn(portFree?'[Coach] Python environment missing. Using local prompts.':'[Coach] Port 8766 busy. No second coach launched.');
const web=spawn(process.execPath,['--import','./scripts/insighted-boot.mjs','./node_modules/next/dist/bin/next','start',...process.argv.slice(2)],{stdio:'inherit'});
function stop(){
  if(stopping)return;
  stopping=true;
  for(const child of [web,coach]){
    if(child?.pid && child.exitCode===null && !child.signalCode)child.kill('SIGTERM');
  }
}
process.on('SIGINT',stop);
process.on('SIGTERM',stop);
web.on('error',e=>{console.error(e.message);process.exitCode=1;stop();});
web.on('exit',code=>{process.exitCode=code??0;stop();});
