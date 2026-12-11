import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isRunDevice, keepRunHistory } from './public/run-history.js';
import { backfillRedDraws, needsRedDrawBackfill } from './public/red-draw-history.js';

import { offlineHistoryId } from './public/history-validation.js';
export { offlineHistoryId, validOfflineRecap } from './public/history-validation.js';

const ownerKey = user => createHash('sha256').update(user).digest('hex');
const accountFolder = (directory,user,mode='offline') => resolve(directory,mode==='online'?'synced-online-history':'offline-history',ownerKey(user));
const json = path => JSON.parse(readFileSync(path,'utf8'));
const atomic = (path,value) => {
  writeFileSync(path+'.new',JSON.stringify(value),{mode:0o600});
  renameSync(path+'.new',path);
};

export function storeOfflineRecap(directory,user,name,run,mode='offline') {
  const folder=accountFolder(directory,user,mode);
  if (existsSync(resolve(folder,run.id+'.erased'))) return false;
  if (!keepRunHistory(run)) return true;
  mkdirSync(folder,{recursive:true,mode:0o700});
  const path=resolve(folder,run.id+'.json');
  const {replay,replayAvailable,...summary}=run;
  if (!isRunDevice(summary.device)&&existsSync(path)) {
    const {device}=json(path);
    if (isRunDevice(device)) summary.device=device;
  }
  atomic(resolve(folder,'account.json'),{user,name});
  if (replay) atomic(resolve(folder,run.id+'.replay'),replay);
  atomic(path,{...summary,...(replay?{replayAvailable:true}:{})});
  return true;
}

export function removeOfflineRecap(directory,user,id,mode='offline') {
  for (const suffix of ['.json','.replay']) {
    try { unlinkSync(resolve(accountFolder(directory,user,mode),id+suffix)); }
    catch (error) { if (error.code!=='ENOENT') throw error; }
  }
}

export function eraseOfflineRecap(directory,user,id,mode='offline') {
  const folder=accountFolder(directory,user,mode);
  mkdirSync(folder,{recursive:true,mode:0o700});
  atomic(resolve(folder,id+'.erased'),true);
  removeOfflineRecap(directory,user,id,mode);
}

export function erasedOfflineRecaps(directory,user) {
  const folder=accountFolder(directory,user);
  return (existsSync(folder)?readdirSync(folder):[])
    .filter(file=>file.endsWith('.erased')).map(file=>file.slice(0,-7)).filter(offlineHistoryId);
}

export function offlineHistory(directory,user,id,mode='offline') {
  const folder=accountFolder(directory,user,mode);
  if (!existsSync(folder)) return [];
  const files=id?[id+'.json']:readdirSync(folder).filter(file=>offlineHistoryId(file.slice(0,-5))&&file.endsWith('.json'));
  return files.flatMap(file=>{
    const path=resolve(folder,file);
    if (!existsSync(path)||existsSync(resolve(folder,file.slice(0,-5)+'.erased'))) return [];
    const summary=json(path);
    if (!keepRunHistory(summary)) return [];
    const needsBackfill=needsRedDrawBackfill(summary);
    if (!needsBackfill&&(!id||!summary.replayAvailable)) return [summary];
    const pathToReplay=resolve(folder,file.slice(0,-5)+'.replay');
    try {
      const replay=json(pathToReplay);
      const corrected=needsBackfill?backfillRedDraws(summary,replay).run:summary;
      return [id?{...corrected,replay}:corrected];
    } catch (error) {
      if (error.code!=='ENOENT'&&!(error instanceof SyntaxError)) throw error;
      return [summary];
    }
  });
}

export function offlineHistoryAccounts(directory) {
  const root=resolve(directory,'offline-history');
  return (existsSync(root)?readdirSync(root):[]).flatMap(folder=>{
    if (!/^[a-f0-9]{64}$/.test(folder)) return [];
    const path=resolve(root,folder,'account.json');
    return existsSync(path)?[json(path)]:[];
  });
}

export function storeHostedRecap(directory,user,name,run) {
  const folder=accountFolder(directory,user,'online');
  if (existsSync(resolve(folder,run.id+'.erased'))) return false;
  const path=resolve(folder,run.id+'.json');
  if (existsSync(path)&&(!run.replay||json(path).replayAvailable)) return true;
  return storeOfflineRecap(directory,user,name,run,'online');
}
export const hostedHistory=(directory,user,id)=>offlineHistory(directory,user,id,'online');
export const eraseHostedRecap=(directory,user,id)=>eraseOfflineRecap(directory,user,id,'online');
