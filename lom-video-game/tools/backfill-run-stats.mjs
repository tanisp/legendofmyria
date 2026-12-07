import {access, readFile, readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {auditReplayStats} from './replay-stats-backfill.mjs';

const readJson=async path=>JSON.parse(await readFile(path,'utf8'));
const exists=path=>access(path).then(()=>true,error=>{
  if (error.code!=='ENOENT') throw error;
  return false;
});

async function offlineHistory(root) {
  const runs=[];
  for (const account of await readdir(root,{withFileTypes:true})) {
    if (!account.isDirectory()||!/^[a-f0-9]{64}$/.test(account.name)) continue;
    const folder=join(root,account.name);
    for (const entry of await readdir(folder,{withFileTypes:true})) {
      const id=/^((?:\d{1,10}|s(?:[a-f0-9]{4}){1,24}):\d{1,16})\.json$/.exec(entry.name)?.[1];
      if (!entry.isFile()||!id||await exists(join(folder,id+'.erased'))) continue;
      const run=await readJson(join(folder,entry.name));
      const path=join(folder,id+'.replay');
      const replay=await readJson(path).catch(error=>{
        if (error.code!=='ENOENT'&&!(error instanceof SyntaxError)) throw error;
        return undefined;
      });
      runs.push({...run,...(replay?{replay}:{})});
    }
  }
  return runs;
}

const {values,positionals}=parseArgs({
  options:{output:{type:'string'},'offline-history':{type:'string'},help:{type:'boolean'}},allowPositionals:true
});
if (values.help||(!positionals.length&&!values['offline-history'])) {
  console.log('Usage: node tools/backfill-run-stats.mjs [--output new-file.json] export.json [more-exports.json …]');
  console.log('       node tools/backfill-run-stats.mjs --offline-history /path/to/offline-history');
  if (!values.help) process.exitCode=1;
} else {
  const runs=new Map();
  const collect=(entries,source)=>{
    for (const run of entries) {
      if (!run||typeof run.id!=='string'||!Array.isArray(run.party)) throw Error('Invalid run in '+source);
      const key=JSON.stringify([run.mode,run.id,run.accountSeat]);
      const prior=runs.get(key);
      if (!prior||(!prior.replay?.frames?.length&&run.replay?.frames?.length)) runs.set(key,run);
    }
  };
  if (values['offline-history']) {
    if (values.output) throw Error('The hosted history directory is audit-only. Use a Run Recap export to write a corrected copy.');
    collect(await offlineHistory(values['offline-history']),values['offline-history']);
  }
  for (const path of positionals) {
    const {schema,runs:entries}=await readJson(path);
    if (schema!==1||!Array.isArray(entries)) throw Error('Expected a Stats or Run Recap export: '+path);
    collect(entries,path);
  }
  const originals=[...runs.values()];
  const audited=originals.map(auditReplayStats);
  if (values.output) await writeFile(values.output,JSON.stringify({
    schema:1,exportedAt:new Date().toISOString(),runs:audited.map(result=>result.run)
  },null,2)+'\n',{flag:'wx',mode:0o600});
  const report=audited.map(({run,results,skipped})=>({
    id:run.id,mode:run.mode,build:run.detail?.build,hasReplay:Boolean(run.replay?.frames?.length),
    ...(skipped?{skipped}:{stats:results.filter(result=>result.eligible)})
  }));
  console.log(JSON.stringify({
    scanned:report.length,corrected:audited.filter(({run},i)=>run!==originals[i]).length,report
  },null,2));
}
