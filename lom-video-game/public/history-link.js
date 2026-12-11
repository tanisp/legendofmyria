const get=id=>document.getElementById(id);
const site=location.origin==='https://tanisperez.com';
const local=location.hostname==='127.0.0.1';
const path=site?'/lom/game/game-accounts.cgi/history-sync':'/lom/game/api/online/history-link';
const status=get('status');
let busy=false;

async function request(action,key) {
  const response=await fetch(path,{
    method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({action,key})
  });
  const reply=await response.json().catch(()=>null);
  if (!response.ok||!reply) throw Error(reply?.error??'Run history sync is unavailable here.');
  return reply;
}
async function perform(action) {
  if (busy) return;
  busy=true;
  try { await action(); }
  catch (error) { status.textContent=error.message; }
  finally { busy=false; }
}

if (site) {
  get('website').hidden=false;
  get('create').onclick=()=>perform(async()=>{
    const {key}=await request('issue');
    get('generated').value=key;
    get('key-output').hidden=false;
    get('generated').select();
    status.textContent='Copy this key to your host PC.';
  });
  get('copy').onclick=()=>perform(async()=>{
    await navigator.clipboard.writeText(get('generated').value);
    status.textContent='Link key copied.';
  });
  get('revoke').onclick=()=>perform(async()=>{
    await request('revoke');
    get('generated').value='';
    get('key-output').hidden=true;
    status.textContent='Link key revoked.';
  });
} else if (local) {
  get('local').hidden=false;
  function show(result) {
    get('unlink').hidden=!result.linked;
    if (!result.linked) {status.textContent='This account has no website link.';return;}
    const message={
      retrying:'The next sync will retry.',
      revoked:'The website link was revoked. Paste a new key to reconnect.',
      invalid:'Some older recaps could not be synced.'
    }[result.status]??'New completed runs sync automatically.';
    status.textContent='Linked to '+result.websiteAccount+'. '+result.synced+' recaps synced. '+message;
  }
  get('link-form').onsubmit=event=>{
    event.preventDefault();
    void perform(async()=>{
      const input=get('key');
      show(await request('connect',input.value.trim()));
      input.value='';
    });
  };
  get('unlink').onclick=()=>perform(async()=>show(await request('disconnect')));
  const refresh=()=>perform(async()=>show(await request('status')));
  void refresh();
  setInterval(refresh,30_000);
} else {
  status.textContent='Open this page on the game website or on the host PC.';
}
