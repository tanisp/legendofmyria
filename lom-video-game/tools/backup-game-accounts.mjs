// Run under a shared request.lock. The recovery private key stays off the web server.
import {sealBackup} from '../online-backup.mjs';
import {readFileSync as read,writeFileSync,readdirSync,renameSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
process.umask(0o077);
const root=process.argv[2];
const files={};
function collect(dir){
  for(const item of readdirSync(join(root,dir),{withFileTypes:true})){
    const path=join(dir,item.name);
    if(item.isDirectory())collect(path);
    else if(item.isFile()&&!path.endsWith('.new')){
      const value=JSON.parse(read(join(root,path)));
      if(path==='data/rooms.json'){value.sessions={};value.guestSessions={};value.attempts={}}
      files[path]=value;
    }
  }
}
collect('data');
if(!files['data/rooms.json']?.users||!files['data/config.json'])throw Error('Incomplete account backup');
const payload=Buffer.from(JSON.stringify({format:'lom-accounts-1',files}));
if(payload.length>48*1024*1024)throw Error('Increase the restore limit before continuing');
const sealed=await sealBackup(payload,read(join(root,'recipient.pem')));
const out=join(root,'snapshots');
mkdirSync(out,{recursive:true});
const path=join(out,'accounts-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json');
writeFileSync(path+'.tmp',sealed,{flag:'wx'});
renameSync(path+'.tmp',path);
console.log(path);
