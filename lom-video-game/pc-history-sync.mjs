import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { readFile, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

export const websiteHistorySync='https://tanisperez.com/lom/game/game-accounts.cgi/history-sync';
export const validHistoryKey=key=>typeof key==='string'&&/^lom1\.[A-Za-z0-9_-]{1,160}\.[A-Za-z0-9_-]{43}$/.test(key);
const digest=value=>createHash('sha256').update(value).digest();
const playerKey=(directory,user)=>join(directory,'history-keys',digest(user).toString('hex'));
export function issueHistoryKey(directory,user,enabled=true) {
  const path=playerKey(directory,user);
  const key='lom1.'+Buffer.from(user).toString('base64url')+'.'+randomBytes(32).toString('base64url');
  mkdirSync(join(directory,'history-keys'),{recursive:true,mode:0o700});
  writeFileSync(path+'.new',enabled?digest(key):Buffer.alloc(0),{mode:0o600});
  renameSync(path+'.new',path);
  return enabled?key:null;
}

export function linkedHistoryAccount(directory,key) {
  if (!validHistoryKey(key)) return null;
  const encoded=key.split('.')[1];
  const user=Buffer.from(encoded,'base64url').toString();
  if (Buffer.from(user).toString('base64url')!==encoded||/^guest:/.test(user)) return null;
  try {
    const expected=readFileSync(playerKey(directory,user));
    return expected.length===32&&timingSafeEqual(expected,digest(key))?user:null;
  } catch (error) {
    if (error.code==='ENOENT') return null;
    throw error;
  }
}

export function createPcHistorySync(directory,recaps,{request=fetch}={}) {
  const path=join(directory,'website-history-link.json');
  let link=null,busy=false,changed=0,controller=null;
  let status='idle';
  const read=async()=>JSON.parse(await readFile(path,'utf8').catch(error=>{
    if (error.code==='ENOENT') return 'null';
    throw error;
  }));
  const persist=async value=>{
    await writeFile(path+'.new',JSON.stringify(value),{mode:0o600});
    await rename(path+'.new',path);
  };
  const shared=read().then(saved=>{link=saved;}).catch(error=>{
    status='unavailable';
    console.warn('Could not read the PC history sync configuration:',error.code??error.name);
  });
  // Serialize config writes with receipt writes and revocation.
  let work=Promise.resolve();
  const serial=task=>{
    const result=work.then(task);
    work=result.catch(()=>{});
    return result;
  };
  async function send(key,run,signal) {
    const reply=await request(websiteHistorySync,{
      method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-LOM-History-Key':key},
      signal:AbortSignal.any([signal,AbortSignal.timeout(15000)]),body:JSON.stringify(run?{run}:{})
    });
    if (!reply.ok) {
      const error=new Error(reply.status===401?'Website link expired or was revoked.':'The website could not accept the recap.');
      error.status=reply.status;
      throw error;
    }
    return reply.json();
  }
  async function tick() {
    await shared;
    if (busy||!link||status==='revoked') return;
    busy=true;
    const version=changed;
    controller=new AbortController();
    const signal=controller.signal;
    try {
      const {user,key}=link;
      const sent=new Set(link.sent??[]);
      // Chunk backfill across checks to keep the first sync light.
      for (const run of recaps(user,sent,20)) {
        if (signal.aborted) break;
        let result;
        try { result=await send(key,run,signal); }
        catch (error) {
          if (error.status===410) result={saved:true};
          else if ([400,413].includes(error.status)&&run.replay) {
            const {replay,...summary}=run;
            try { result=await send(key,summary,signal); }
            catch (reply) {
              if (reply.status===410) result={saved:true};
              else if ([400,413].includes(reply.status)) {status='invalid';continue;}
              else throw reply;
            }
          } else if (error.status===400) {
            status='invalid';
            continue;
          } else throw error;
        }
        if (result?.saved!==true) throw Error('The website did not confirm the recap.');
        sent.add(run.id);
        await serial(async()=>{
          if (version!==changed) return;
          const updated={...link,sent:[...sent]};
          await persist(updated);
          link=updated;
        });
      }
      if (version===changed&&status!=='invalid') status='ready';
    } catch (error) {
      if (version===changed&&!signal.aborted) status=error.status===401?'revoked':'retrying';
    } finally {
      busy=false;
      controller=null;
    }
  }
  return {
    tick,
    stop(){controller?.abort();},
    async info(user) {
      await shared;
      return link?.user===user?{linked:true,status,synced:link.sent?.length??0,websiteAccount:link.websiteAccount}:{linked:false};
    },
    async connect(user,key) {
      await shared;
      if (!validHistoryKey(key)) throw Object.assign(Error('Enter a website link key.'),{status:400});
      const account=await send(key,null,new AbortController().signal);
      if (typeof account?.name!=='string') throw Error('The website did not confirm the account.');
      await serial(async()=>{
        if (link&&link.user!==user) throw Object.assign(Error('Another local account already owns the website link.'),{status:409});
        changed++;
        controller?.abort();
        const config={user,key,websiteAccount:account.name,sent:link?.key===key?link.sent:[]};
        await persist(config);
        link=config;
        status='ready';
      });
      void tick();
      return this.info(user);
    },
    async disconnect(user) {
      await shared;
      await serial(async()=>{
        if (link?.user!==user) return;
        changed++;
        controller?.abort();
        await rm(path,{force:true});
        link=null;
        status='idle';
      });
      return {linked:false};
    }
  };
}
