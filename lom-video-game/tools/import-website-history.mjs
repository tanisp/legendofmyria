// One-time import into an empty, private directory. No live rooms or session cookies.
import {mkdirSync,readFileSync as read,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {openBackup} from '../online-backup.mjs';
import {eraseOfflineRecap,offlineHistoryId,storeOfflineRecap} from '../history-sync.mjs';
const [archive,key,dest]=process.argv.slice(2);
const {tables:t,counts,roles}=JSON.parse(await openBackup(read(archive),read(key)));
for(const [name,n] of Object.entries(counts)) if(t[name]?.length!==n) throw Error(name);
process.umask(0o077);
mkdirSync(dest);
const save=(path,obj)=>writeFileSync(join(dest,path),JSON.stringify(obj),{flag:'wx'});
const users=Object.fromEntries(t.myria_accounts.map(a=>[a.username,a.data]));
save('rooms.json',{users,rooms:{},sessions:{}});
save('config.json',roles);
for(const {username,id,display,summary,replay,erased} of t.myria_offline){
  if(!offlineHistoryId(id)||(!erased&&summary.id!==id))throw Error('Invalid offline record');
  if(erased)eraseOfflineRecap(dest,username,id);
  else storeOfflineRecap(dest,username,display,{...summary,replay});
}
mkdirSync(join(dest,'completed'));
function record(name,{run,players}){
  if(!/^[\w-]{12}-\d+\.json$/.test(name))throw Error('Invalid archive name');
  save('completed/'+name,{players,run});
}
for(const row of t.myria_completed)record(row.archive_id,row.record);
for(const {state,id,revision} of t.myria_rooms){
  const {run,seats}=state;
  if(!run||(!run.abandoned&&!['victory','defeat'].includes(run.phase)))continue;
  if(run.replay)run.replay.frames=t.myria_replay_frames.filter(f=>f.room_id===id&&String(f.run_id)===String(run.startedAt)).sort((a,b)=>a.ordinal-b.ordinal).map(f=>f.frame);
  record(id+'-'+revision+'.json',{run,players:seats});
}
console.log('Imported accounts:',Object.keys(users).length,'Offline rows including deletion markers:',t.myria_offline.length);
