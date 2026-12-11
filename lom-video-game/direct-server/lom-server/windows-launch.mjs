import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import {execFileSync,spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {join} from 'node:path';

if(process.platform!=='win32') throw Error('Windows only.');
const root=fileURLToPath(new URL('../',import.meta.url));
const system=process.env.SystemRoot;
const dashboard='http://127.0.0.1:8792/';
const host='http://127.0.0.1:8791/lom/game/?host=1';
const arg=process.argv[2];
if(arg==='--register'){
  const key='HKCU\\Software\\Classes\\lomserver';
  const set=(path,name,data)=>execFileSync(join(system,'System32','reg.exe'),
    ['add',key+path,...(name?['/v',name]:['/ve']),'/t','REG_SZ','/d',data,'/f']);
  set('','','URL:LOM Server');
  set('','URL Protocol','');
  set('\\shell\\open\\command','',`"${process.execPath}" "${fileURLToPath(import.meta.url)}" "%1"`);
  console.log('Website hosting enabled for this Windows user. Keep the folder in place.');
} else if(process.argv.length===3&&/^lomserver:\/\/host\/?$/i.test(arg)){
  async function status(){
    try {
      const response=await fetch(dashboard+'status',{redirect:'error',signal:AbortSignal.timeout(1500)});
      const s=await response.json();
      if(s.hostURL!==host||!/^Beta v\d+$/.test(s.version))throw Error('Unexpected dashboard');
      return s.gameURL&&!s.updating?'ready':'starting';
    } catch(error){
      if(error.cause?.code==='ECONNREFUSED')return 'stopped';
      throw error;
    }
  }
  if(await status()==='stopped'){
    const dataDir=process.env.LOM_SERVER_DATA_DIR??join(process.env.LOCALAPPDATA??homedir(),'LOM Server');
    const entry=existsSync(join(dataDir,'direct-host.txt'))
      ?join('lom-server','direct-windows.mjs'):'lom-server.mjs';
    const server=spawn(process.execPath,[entry],{cwd:root,stdio:'ignore',detached:true});
    server.unref();
  }
  let destination=dashboard;
  for(let i=0;i<60;i++){
    if(await status()==='ready'){destination=host;break}
    await delay(500);
  }
  spawn(join(system,'explorer.exe'),[destination],{stdio:'ignore'}).unref();
}
