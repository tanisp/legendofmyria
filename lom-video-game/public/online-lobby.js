export async function onlineRequest(path, data) {
  const url=new URL('./api/online/'+path,import.meta.url);
  const response=await fetch(url,data===undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
  });
  if (response.status===204) return null;
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Online rooms are unavailable on this server.');
  }
  const result=await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}

export function lobbyMarkup({user,room,rooms,invite,button,escape,heroes,heroPortrait}) {
  const title=room?'Online Room':'Online Co-op';
  const header=`<h1 tabindex="-1">${title}</h1>`;
  if (!user) return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${invite?'<p>Sign in to join the invited room.</p>':''}
    <form data-online-form="session">
      <label>Username <input name="username" autocomplete="username" maxlength="150" required></label>
      <label>Password <input name="password" type="password" autocomplete="current-password" maxlength="1024" required></label>
      <div class="online-actions"><button class="btn primary" name="mode" value="login">Sign In</button>
      <button class="btn" name="mode" value="register">Create Account</button></div>
    </form>
    ${button('Back','menu',{css:'quiet'})}
  </section></main>`;
  if (!room) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub">Signed in as ${escape(user.name)}</p>
    <form data-online-form="rooms">
      <label>Players <select name="capacity">${[2,3,4,5,6].map(count=>`<option>${count}</option>`).join('')}</select></label>
      <button class="btn primary">Create Room</button>
    </form>
    <form data-online-form="join">
      <label>Invite code <input name="code" value="${escape(invite)}" required></label>
      <button class="btn">Join Room</button>
    </form>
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
      ${button('All Rooms','online-rooms',{css:'quiet'})}</div>
  </section></main>`;
}
