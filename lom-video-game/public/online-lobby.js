export async function onlineRequest(path, data) {
  const url=new URL('./api/online/'+path,import.meta.url);
  const options={cache:'no-store'};
  if (data!==undefined) Object.assign(options,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  if (path==='session'&&data===undefined) options.signal=AbortSignal.timeout(12000);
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

export function onlineConnection({connection,invite,hostingCapacity,button,escape}) {
  if (connection==='checking') return '<p class="sub" role="status">Connecting to Online Co-op…</p>';
  const onHostedGame=location.origin===new URL(hostedGame).origin;
  const hostedLobby=new URL(hostedGame);
  if (hostingCapacity) hostedLobby.searchParams.set('host',hostingCapacity);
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
    <label>Password <input name="password" type="password" autocomplete="current-password" maxlength="1024" required></label>
    <div class="online-actions">
      ${mode==='register'?'':'<button class="btn primary" name="mode" value="login">Sign In</button>'}
      ${mode==='login'?'':`<button class="btn ${mode==='register'?'primary':''}" name="mode" value="register">Create Account</button>`}
    </div>
  </form>`;
}

export function lobbyMarkup({connection,user,room,rooms,hostLobby,invite,hostingCapacity,button,escape,heroes,heroPortrait}) {
  const title=room?'Online Lobby':hostingCapacity?'Start Online Adventure':'Join Adventure';
  const header=`<h1 tabindex="-1">${title}</h1>`;
  if (connection!=='ready') return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${onlineConnection({connection,invite,hostingCapacity,button,escape})}
    ${button('Back','menu',{css:'quiet'})}
  </section></main>`;
  if (!user) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub">${hostingCapacity?'Sign in to open your lobby.':'Sign in to join an online adventure.'}</p>
    ${signInForm()}
    ${button('Back','menu',{css:'quiet'})}
  </section></main>`;
  if (!room) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub">Signed in as ${escape(user.name)}</p>
    ${hostingCapacity?`<form data-online-form="rooms">
      <input type="hidden" name="capacity" value="${hostingCapacity}">
      <button class="btn primary">${hostLobby?.running?'Resume My Run':'Open My Lobby'}</button>
    </form>`:`    <form data-online-form="join">
      <label>Invite code <input name="code" value="${escape(invite)}" required></label>
      <button class="btn">Join Adventure</button>
    </form>`}
    ${rooms.length?`<h2>Your Rooms</h2><ul class="online-rooms">${rooms.map(item=>`<li>${button(
      `${escape(item.host)} · ${escape(item.phase)} · ${escape(item.id)}`,'online-open',{value:item.id})}</li>`).join('')}</ul>`:''}
    <div class="online-actions">${button('Back','menu',{css:'quiet'})}${button('Sign Out','online-logout',{css:'quiet'})}</div>
  </section></main>`;
  const chosen=room.players[room.seat].id;
  const full=room.players.length===room.capacity;
  const ready=full&&room.players.every(player=>player.id);
  return `<main class="shell online-lobby"><section class="online-panel">${header}
    <div class="online-actions"><span>Invite code <code>${escape(room.id)}</code></span>${button('Copy Invite Link','online-invite')}</div>
    <ol class="online-players">${Array.from({length:room.capacity},(_,index)=>{
      const player=room.players[index];
      return `<li>${player?.id?heroPortrait(player.id):''}<div><strong>${escape(player?.user??'Open Seat')}${index===0?' · Host':''}</strong>
        <span>${player?.id?escape(heroes[player.id].name):player?'Choosing Hero':'Waiting for Player'}</span></div></li>`;
    }).join('')}</ol>
    <div class="online-actions">${button(chosen?'Change Hero':'Choose Hero','online-hero',{css:'primary'})}
      ${room.seat===0?button('Start Run','online-start',{disabled:!ready,proceed:ready}):''}
      ${button('All Rooms','online-rooms',{css:'quiet'})}
      ${room.seat===0?button('Close Lobby','online-confirm-close',{css:'quiet'}):''}</div>
  </section></main>`;
}
