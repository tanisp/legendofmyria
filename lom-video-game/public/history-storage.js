import { retainRecordedReplay } from './run-replay.js?v=v698';

let database;

function openHistory() {
  if (!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open(new URLSearchParams(location.search).get('server')==='lom'?'lom-host:myria-run-history':'myria-run-history',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('runs',{keyPath:['owner','id']});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return database;
}

async function transact(mode,operation) {
  const db=await openHistory();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction('runs',mode);
    const request=operation(transaction.objectStore('runs'));
    transaction.oncomplete=()=>resolve(request.result);
    transaction.onabort=()=>reject(transaction.error);
  });
}

export async function storeRun(owner,run) {
  const scope=owner??'';
  let saved;
  await transact('readwrite',store=>{
    const request=store.get([scope,run.id]);
    request.onsuccess=()=>{
      const {owner:storedOwner,...previous}=request.result??{};
      saved=retainRecordedReplay(run,previous);
      if (!run.replay?.frames?.length&&saved.replay?.frames?.length) {
        saved=previous;
        return;
      }
      store.put({...saved,owner:scope});
    };
    return request;
  });
  return saved;
}
export const removeStoredRun = (owner,id) => transact('readwrite',store=>store.delete([owner??'',id]));
export async function loadStoredRuns(owner) {
  const scope=owner??'';
  const records=await transact('readonly',store=>store.getAll(IDBKeyRange.bound([scope],[scope,[]])));
  return records.map(({owner,...run})=>run);
}

const importScope = owner => 'imported:'+(owner??'');

export async function loadImportedRuns(owner) {
  const records=await loadStoredRuns(importScope(owner));
  return records.map(({run})=>({...run,imported:true}));
}

export async function storeImportedRuns(owner,runs) {
  const db=await openHistory();
  return new Promise((resolve,reject)=>{
    const transaction=db.transaction('runs','readwrite');
    const store=transaction.objectStore('runs');
    let added=0;
    for (const run of runs) {
      const request=store.add({owner:importScope(owner),id:run.mode+':'+run.id,run});
      request.onsuccess=()=>added++;
      request.onerror=event=>{
        if (request.error.name==='ConstraintError') {
          event.preventDefault();
          event.stopPropagation();
        }
      };
    }
    transaction.oncomplete=()=>resolve(added);
    transaction.onabort=()=>reject(transaction.error);
  });
}
