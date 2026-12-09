export async function onlineRequest(path, data) {
  const url=new URL('./api/online/'+path,import.meta.url);
  const options={cache:'no-store'};
  if (data!==undefined) Object.assign(options,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  if (path.endsWith('/hover')) options.signal=AbortSignal.timeout(4000);
  else if (path==='history'||path.startsWith('history?')||path.startsWith('session?')||path==='session'&&data===undefined) options.signal=AbortSignal.timeout(12000);
  const response=await fetch(url,options);
  if (response.status===204) return null;
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Online rooms are unavailable on this server.');
  }
  const result=await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}

const hostedGame='https://tanisperez.com/lom/game/';

export function onlineConnection({connection,invite,hosting,button,escape}) {
  if (connection==='checking') return '<p class="sub" role="status">Connecting to Online Co-op…</p>';
  const onHostedGame=location.origin===new URL(hostedGame).origin;
  const hostedLobby=new URL(hostedGame);
  if (hosting) hostedLobby.searchParams.set('host','1');
  else if (invite) hostedLobby.searchParams.set('room',invite);
  else hostedLobby.searchParams.set('online','1');
  return `<p class="sub" role="status">${onHostedGame?'Online Co-op could not connect.':'This game instance has no online connection.'}</p>
    <div class="online-actions">${onHostedGame
      ?button('Try Again','online-retry',{css:'primary'})
      :`<a class="btn primary" href="${escape(hostedLobby.href)}">Open Online Co-op on tanisperez.com</a>`}</div>`;
}

export function signInForm(autofocus=false,mode='both') {
  return `<form data-online-form="session">
    <label>Username <input name="username" autocomplete="username" maxlength="150" required ${autofocus?'autofocus':''}></label>
    <label>Password <input name="password" type="password" ${mode==='register'?'autocomplete="new-password" minlength="4" maxlength="128"':'autocomplete="current-password" maxlength="1024"'} required></label>
    <div class="online-actions">
      ${mode==='register'?'':'<button class="btn primary" name="mode" value="login">Sign In</button>'}
      ${mode==='login'?'':`<button class="btn ${mode==='register'?'primary':''}" name="mode" value="register">Create Account</button>`}
    </div>
  </form>`;
}

export function joinForm(code='',label='Join Adventure') {
  const value=String(code).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  return `<form data-online-form="join">
    <label>Room code <input name="code" value="${value}" autocapitalize="none" spellcheck="false"
      autocomplete="off" minlength="12" maxlength="12" required></label>
    <button class="btn">${label}</button>
  </form>`;
}

export function openLobbiesMarkup({user,lobbies,lobbyStatus,button,escape}) {
  const content=!user?'<p class="sub">Sign in to see open lobbies.</p>':
    lobbyStatus==='loading'?'<p class="sub" role="status">Looking for open lobbies…</p>':
    lobbyStatus==='error'?'<p class="sub" role="alert">Could not load open lobbies.</p>':
    (!lobbies.length?'<p class="sub">No open lobbies.</p>':`<ul class="online-rooms">${lobbies.map(lobby=>
      `<li><span>${escape(lobby.host)} <small>${lobby.players} / ${lobby.capacity} seats</small></span>
        ${button('Join','online-join-listed',{value:lobby.id,label:`Join ${lobby.host}’s lobby`})}</li>`
    ).join('')}</ul>`);
  return `<section class="open-lobbies" data-open-lobbies aria-label="Open Lobbies">
    <header><h2>Open Lobbies</h2>${user?button('Refresh','online-refresh-lobbies',{css:'quiet',label:'Refresh open lobbies'}):
      button('Sign In','online-account',{css:'quiet'})}</header>
    <div data-lobby-results>${content}</div>
  </section>`;
}

export function lobbyMarkup({connection,user,rooms,hostLobby,invite,hosting,resuming,joining,button,escape,heroes,lobbies,lobbyStatus}) {
  const title=hosting?'Start Online Adventure':resuming?'Continue Online':'Join Adventure';
  const header=`<h1 tabindex="-1">${title}</h1>`;
  const back=button('Back','menu',{css:'quiet'});
  const choices=resuming?rooms.filter(room=>!['victory','defeat'].includes(room.phase)):rooms;
  if (connection!=='ready') return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${onlineConnection({connection,invite,hosting,button,escape})}${back}
  </section></main>`;
  if (joining) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub" role="status">Opening the lobby…</p>${back}
  </section></main>`;
  if (!user&&hosting) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub">Sign in to host an online adventure.</p>
    ${signInForm()}${back}
  </section></main>`;
  return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${hosting?`<form data-online-form="rooms">
      <button class="btn primary">${hostLobby?.running?'Resume My Run':'Open My Lobby'}</button>
    </form>`:resuming?'':joinForm(invite)+openLobbiesMarkup({user,lobbies,lobbyStatus,button,escape})}
    ${choices.length?`<h2>Your Rooms</h2><ul class="online-rooms">${choices.map(item=>{
      const act=item.act?`Act ${['I','II','III','IV'][item.act-1]}`:null;
      const details=[item.host,heroes[item.hero]?.name,act,item.phase,item.id].filter(Boolean).map(escape);
      return `<li>${button(details.join(' · '),'online-open',{value:item.id})}</li>`;
    }).join('')}</ul>`:
      resuming?'<p>No online adventures to resume.</p>':''}
    <div class="online-actions">${back}${user?button(escape(user.displayName||user.name),'online-settings',{css:'quiet',nativeTitle:'Account Settings'}):''}</div>
  </section></main>`;
}
