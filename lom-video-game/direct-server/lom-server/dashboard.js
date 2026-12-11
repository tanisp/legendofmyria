const get=id=>document.getElementById(id);
const address=get('game-address');
async function refresh() {
  try {
    const response=await fetch('/status',{cache:'no-store',signal:AbortSignal.timeout(2500)});
    if (!response.ok) throw Error('Server status unavailable.');
    const info=await response.json();
    get('status').textContent=info.updating?'Updating LOM Server…':'Running · '+info.access+' · WebSockets';
    address.value=info.gameURL;
    address.placeholder='Restoring internet link… Local play is available.';
    get('copy').disabled=!info.gameURL;
    get('host').href=info.hostURL;
    get('version').textContent=info.version;
    get('automatic-updates').textContent=info.automaticUpdates?'On':'Off';
    get('automatic-status').textContent=info.updateStatus;
    get('protocol').textContent=info.protocol;
    get('data-dir').textContent=info.dataDir;
    const rows=info.rooms.map(room=>{
      const row=document.createElement('p');
      row.textContent=`${room.id} · ${room.phase} · ${room.players} ${room.players===1?'player':'players'}`;
      if(info.gameURL){
        const copy=document.createElement('button');
        copy.textContent='Copy Invite Link';
        copy.onclick=async()=>{
          const current=await fetch('/status',{cache:'no-store'}).then(r=>r.json());
          if(!current.gameURL){copy.textContent='Reconnecting…';return}
          const url=new URL(current.gameURL);
          url.searchParams.set('room',room.id);
          try{await navigator.clipboard.writeText(url.href);copy.textContent='Copied'}
          catch{window.prompt('Copy invite link',url.href)}
        };
        row.append(' ',copy);
      }
      return row;
    });
    get('rooms').replaceChildren(...(rows.length?rows:['No open rooms yet.']));
  } catch { get('status').textContent='Server status unavailable.'; }
}
get('copy').addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText(address.value);
    get('copy').textContent='Copied';
  } catch { address.select(); }
});
get('updates').addEventListener('click',async()=>{
  const button=get('updates'),status=get('update-status');
  button.disabled=true;
  status.textContent='Checking…';
  try {
    const response=await fetch('/updates');
    const update=await response.json();
    if (!response.ok) throw Error(update.error);
    if (update.available) {
      const link=document.createElement('a');
      link.href=update.url;
      link.target='_blank';
      link.rel='noopener';
      link.textContent='Download '+update.latest;
      if (update.live) {
        const apply=document.createElement('button');
        apply.textContent='Install Update';
        apply.addEventListener('click',async()=>{
          apply.disabled=true;
          status.textContent='Downloading and checking the update…';
          try {
            const response=await fetch('/apply-update',{method:'POST'});
            const result=await response.json();
            if (!response.ok) throw Error(result.error);
            status.textContent='Installed '+result.version;
            void refresh();
          } catch (problem) { status.textContent=problem.message; }
        });
        status.replaceChildren(apply);
      } else status.replaceChildren(link);
    } else {
      status.textContent=update.latest?'You have the latest server build.':'No published LOM Server updates yet.';
    }
  } catch (error) { status.textContent=error.message; }
  finally { button.disabled=false; }
});
void refresh();
setInterval(refresh,3000);
