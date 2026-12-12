import { patchNotes } from './patch-notes.js?v=v663';
import { playerNameLimit } from './player-name.js';

export function onlineActionId() {
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;
  bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}

export async function copyOnlineLink(value,label) {
  if (navigator.clipboard) {
    try { await navigator.clipboard.writeText(String(value)); return true; }
    catch { /* The browser may deny clipboard access. */ }
  }
  window.prompt(label,String(value));
  return false;
}

export async function roomInviteURL(room,locationHref,localDirect,request=fetch) {
  if (!/^[\w-]{12}$/.test(room)) throw Error('Open a multiplayer lobby first.');
  let url=new URL(locationHref);
  if (localDirect) {
    const response=await request(new URL('/lom/game/invite-origin',url),{cache:'no-store',signal:AbortSignal.timeout(4000)});
    const {origin}=response.ok?await response.json():{};
    if (!origin) throw Error('The public invite is still connecting. Check the LOM Server dashboard.');
    const publicURL=new URL(origin);
    if (publicURL.protocol!=='https:'||publicURL.origin!==origin) throw Error('The public invite is unavailable.');
    url=new URL('/lom/game/',publicURL);
  } else if (['localhost','127.0.0.1','[::1]'].includes(url.hostname)) {
    throw Error('This server has no public invite. Start LOM Server with direct hosting or a tunnel.');
  }
  url.searchParams.delete('host');
  url.searchParams.delete('listed');
  url.searchParams.delete('online');
  url.searchParams.set('room',room);
  url.hash='';
  return url.href;
}

const transport={samples:[],requests:0,failures:0,unchanged:0,retries:0,duplicateAcks:0,lastAck:null,lastResponse:null};

export function multiplayerDiagnostics() {
  const values=[...transport.samples].sort((a,b)=>a-b);
  const percentile=p=>values.length?Math.round(values[Math.ceil(values.length*p)-1]):null;
  return {...transport,median:percentile(.5),p95:percentile(.95),p99:percentile(.99)};
}

export async function onlineRequest(path,data,{signal}={}) {
  const started=performance.now();
  transport.requests++;
  try {
    const result=await requestOnline(path,data,signal);
    transport.lastResponse=Date.now();
    if (result===null) transport.unchanged++;
    if (result?.ack) {
      transport.lastAck=result.ack.revision;
      if (result.ack.duplicate) transport.duplicateAcks++;
    }
    return result;
  } catch (error) {
    if (!signal?.aborted) transport.failures++;
    throw error;
  } finally {
    if (!signal?.aborted) {
      transport.samples.push(performance.now()-started);
      if (transport.samples.length>120) transport.samples.shift();
    }
  }
}

function onlineURL(path) {
  const configured=document.querySelector('meta[name="myria-online-api"]')?.content;
  const websiteHost=new URLSearchParams(location.search).get('server')==='lom';
  const base=websiteHost&&!document.querySelector('meta[name="lom-local-only"]')?new URL('./lom-host/api/online/',import.meta.url):configured?new URL(configured,location.href):new URL('./api/online/',import.meta.url);
  return new URL(path,base);
}

export function onlineRoomUpdates(room) {
  return new EventSource(onlineURL(`rooms/${room}/updates?snapshot=1`),{withCredentials:true});
}

async function requestOnline(path, data, signal) {
  const url=onlineURL(path);
  const options={cache:'no-store',credentials:'include'};
  if (data!==undefined) Object.assign(options,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)
  });
  const timeout=AbortSignal.timeout(path.endsWith('/hover')?4000:12000);
  options.signal=signal?AbortSignal.any([signal,timeout]):timeout;
  const response=await fetch(url,options);
  const remoteBuild=response.headers.get('X-Myria-Build');
  if (/^Beta v[0-9]+$/.test(remoteBuild??'')&&
      Number(remoteBuild.slice(6))>Number(patchNotes[0].version.slice(6))) {
    const key='lom-host:reload:'+remoteBuild;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key,'1');
      location.reload();
    }
    throw Error('LOM Server updated. Reload to reconnect.');
  }
  if (response.status===204) return null;
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw Object.assign(new Error('Online rooms are unavailable on this server.'),{status:response.status});
  }
  const result=await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}

export async function submitOnlineAction(path,data,request=onlineRequest) {
  for (let attempt=0;attempt<2;attempt++) {
    try {
      const result=await request(path,data);
      if (result?.ack?.id!==data.actionId || result.ack.runId!==data.runId ||
          !Number.isSafeInteger(result.ack.revision) || result.ack.revision>result.room?.revision) {
        throw Object.assign(new Error('Could not confirm this action. Refresh to check the room state.'),{status:502});
      }
      return result;
    } catch (error) {
      if (attempt || error.status && ![408,502,503,504].includes(error.status)) throw error;
      transport.retries++;
    }
  }
}

const hostedGame='https://lom.tanisperez.com/';

export function onlineConnection({connection,invite,hosting,button,escape}) {
  if (connection==='checking') return '<p class="sub" role="status">Connecting to Online Co-op…</p>';
  const onHostedGame=location.origin===new URL(hostedGame).origin||location.origin==='https://tanisperez.com'||
    Boolean(document.querySelector('meta[name="myria-online-api"]'));
  const hostedLobby=new URL(hostedGame);
  if (hosting) hostedLobby.searchParams.set('host','1');
  else if (invite) hostedLobby.searchParams.set('room',invite);
  else hostedLobby.searchParams.set('online','1');
  return `<p class="sub" role="status">${onHostedGame?'Online Co-op could not connect.':'This game instance has no online connection.'}</p>
    <div class="online-actions">${onHostedGame
      ?button('Try Again','online-retry',{css:'primary'})
      :`<a class="btn primary" href="${escape(hostedLobby.href)}">Open Online Co-op</a>`}</div>`;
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

const directory='https://tanisperez.com/lom/game/direct-lobbies.php';
export const onGameWebsite=()=>['https://tanisperez.com','https://lom.tanisperez.com'].includes(globalThis.location?.origin);

export function websiteHosting() {
  if (!onGameWebsite()) return '';
  const windows=navigator.platform.startsWith('Win');
  if (!windows&&(!navigator.platform.startsWith('Mac')||navigator.maxTouchPoints>1)) return '';
  const downloadVersion=globalThis.document?.querySelector('meta[name="lom-windows-download"]')?.content;
  const version=/^v\d+$/.test(downloadVersion)?downloadVersion:/^Beta (v\d+)$/.exec(patchNotes[0]?.version)?.[1];
  const release='https://github.com/tanisp/legendofmyria/releases/';
  const windowsURL=version
    ?release+`download/video-game-${version}/LOM-Server-Windows-x64-${version}.zip`
    :release+'latest';
  const macURL='https://tanisperez.com/lom/game/lom-server/LOM-Server-v619.zip';
  const windowsLabel='Download for Windows'+(version?' · '+version:'');
  const download=windows
    ?`<a class="btn quiet" href="${windowsURL}">${windowsLabel}</a>`
    :`<a class="btn quiet" href="${macURL}">Download for Mac</a>
      <a class="btn quiet" href="${windowsURL}">${windowsLabel}</a>`;
  return `<a class="btn primary" href="lomserver://host">Start Online Adventure</a>
    <details class="sub"><summary>Set up LOM Server on ${windows?'Windows':'Mac'}</summary>
    ${download}
    Extract the ZIP and run Enable Website Hosting.${windows?'cmd once. Windows x64.':'command once on Mac. Requires Node.js 22.13 or later.'}</details>
    ${globalThis.document?.querySelector('meta[name="lom-local-only"]')?'':'<h3>Or host on the website</h3>'}`;
}

export async function readDirectLobbies() {
  for (let attempt=0;attempt<2;attempt++) {
    let response;
    try {
      response=await fetch(directory,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4500)});
    } catch (error) {
      if (!attempt) continue;
      throw error;
    }
    if (response.status>=500&&!attempt) continue;
    if (!response.ok) throw Error('Direct host unavailable');
    const {lobbies}=await response.json();
    return lobbies.filter(room=>typeof room.host==='string'&&/^[\w-]{12}$/.test(room.id)&&
      Number.isInteger(room.players)&&room.players>=1&&room.players<6);
  }
}

export function openLobbiesMarkup({lobbies,lobbyStatus,button,escape,directLobbies=[],directLoading=false}) {
  const direct=directLobbies.length?`<ul class="online-rooms">${directLobbies.map(room=>
    `<li><span>${escape(room.host)} <small>Direct · ${room.players} / 6 seats</small></span>
      <a class="btn primary" href="${directory}?join=${encodeURIComponent(room.id)}" rel="noreferrer">Join</a></li>`).join('')}</ul>`:'';

  const content=lobbyStatus==='loading'?'<p class="sub" role="status">Looking for open lobbies…</p>':
    lobbyStatus==='error'?'<p class="sub" role="alert">Could not load open lobbies. Try Refresh or open the host’s invite link.</p>':
    (!lobbies.length?direct||directLoading?'':'<p class="sub">No open lobbies.</p>':`<ul class="online-rooms">${lobbies.map(lobby=>
      `<li><span>${escape(lobby.host)} <small>${lobby.players} / ${lobby.capacity} seats</small></span>
        ${button('Join','online-join-listed',{value:lobby.id,label:`Join ${lobby.host}’s lobby`})}</li>`
    ).join('')}</ul>`);
  return `<section class="open-lobbies" data-open-lobbies aria-label="Open Lobbies">
    <header><h2>Open Lobbies</h2>${button('Refresh','online-refresh-lobbies',{css:'quiet',label:'Refresh open lobbies'})}</header>
    <div data-lobby-results>${direct}${content}</div>
  </section>`;
}

export const canCloseHostedLobby=lobby=>Boolean(lobby?.open&&!lobby.running);

function nameForm(kind,label) {
  return `<form data-online-form="${kind}">
    <label>Your name <input name="player-name" autocomplete="nickname" maxlength="${playerNameLimit}" required autofocus></label>
    <button class="btn primary">${label}</button>
  </form>`;
}

export function lobbyMarkup({connection,user,privateHost,rooms,hostLobby,invite,hosting,resuming,joining,button,escape,heroes,lobbies,lobbyStatus,directLobbies,directLoading,continueRoom,joinChoice}) {
  const title=hosting?'Start Online Adventure':resuming?'Continue Online':'Join Adventure';
  const header=`<h1 tabindex="-1">${title}</h1>${hosting&&!hostLobby?websiteHosting():''}`;
  const back=button('Back','menu',{css:'quiet'});
  const choices=resuming?rooms.filter(room=>!['victory','defeat'].includes(room.phase)):rooms;
  if (connection!=='ready') return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${onlineConnection({connection,invite,hosting,button,escape})}${back}
  </section></main>`;
  if (joining) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub" role="status">Opening the lobby…</p>${back}
  </section></main>`;
  const existingAccount=()=>`<details class="sub"><summary>Use an existing server account</summary>${signInForm(false,'login')}</details>`;
  if (joinChoice) return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${nameForm('guest','Join Adventure')}
    ${existingAccount()}${back}
  </section></main>`;
  if (!user&&hosting&&privateHost) return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${nameForm('host-session','Host Adventure')}
    ${existingAccount()}${back}
  </section></main>`;
  if (!user&&hosting) return `<main class="shell online-lobby"><section class="online-panel">${header}
    <p class="sub">Sign in to host an online adventure.</p>
    ${signInForm()}${back}
  </section></main>`;
  return `<main class="shell online-lobby"><section class="online-panel">${header}
    ${hosting?`<form data-online-form="rooms">
      <button class="btn primary">${hostLobby?.running?'Resume My Run':'Open My Lobby'}</button>
    </form>${canCloseHostedLobby(hostLobby)?button('Close Lobby','online-confirm-close',{css:'quiet'}):''}`:resuming?'':joinForm(invite)+openLobbiesMarkup({lobbies,lobbyStatus,button,escape,directLobbies,directLoading})}
    ${choices.length?`<h2>Your Rooms</h2><ul class="online-rooms">${choices.map(item=>{
      if (resuming) return `<li>${continueRoom(item)}</li>`;
      const act=item.act?`Act ${['I','II','III','IV'][item.act-1]}`:null;
      const details=[item.host,heroes[item.hero]?.name,act,item.phase,item.id].filter(Boolean).map(escape);
      return `<li>${button(details.join(' · '),'online-open',{value:item.id})}</li>`;
    }).join('')}</ul>`:
      resuming?'<p>No online adventures to resume.</p>':''}
    <div class="online-actions">${back}${user?button(escape(user.displayName||user.name),'online-settings',{css:'quiet',nativeTitle:'Account Settings'}):''}</div>
  </section></main>`;
}
