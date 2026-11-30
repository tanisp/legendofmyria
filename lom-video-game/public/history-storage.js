let database;

function openHistory() {
  if (!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open('myria-run-history',1);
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

export const storeRun = (owner,run) => transact('readwrite',store=>store.put({...run,owner:owner??''}));
export const removeStoredRun = (owner,id) => transact('readwrite',store=>store.delete([owner??'',id]));
export async function loadStoredRuns(owner) {
  const scope=owner??'';
  const records=await transact('readonly',store=>store.getAll(IDBKeyRange.bound([scope],[scope,[]])));
  return records.map(({owner,...run})=>run);
}
