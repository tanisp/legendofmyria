import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const host='http://127.0.0.1:8791/lom/game/?host=1';
async function running(){
  try {
    const res=await fetch('http://127.0.0.1:8792/status',{redirect:'error',signal:AbortSignal.timeout(1200)});
    const s=await res.json();
    if(s.hostURL!==host||!/^Beta v\d+$/.test(s.version))throw Error('Unexpected dashboard');
    return !s.updating&&Boolean(s.gameURL);
  } catch(error) {
    if(error.cause?.code==='ECONNREFUSED')return null;
    throw error;
  }
}
const service='gui/'+process.getuid()+'/com.tanisperez.lom-direct';
if(await running()===null){
  let installed=false;
  try {execFileSync('/bin/launchctl',['print',service],{stdio:'ignore'});installed=true} catch {}
  if(installed)execFileSync('/bin/launchctl',['kickstart',service]);
  else {
    const child=spawn(process.execPath,['lom-server.mjs','--data-dir',join(homedir(),'Library/Application Support/LOM Server Direct')],{cwd:root,detached:true,stdio:'ignore'});
    child.unref();
  }
}
for(let i=0;i<90;i++){
  if(await running()){execFileSync('/usr/bin/open',[host]);process.exit(0)}
  await delay(500);
}
execFileSync('/usr/bin/open',['http://127.0.0.1:8792/']);
