import test from 'node:test';
import assert from 'node:assert/strict';
import {patchNotes} from '../public/patch-notes.js';
import {readDirectLobbies,openLobbiesMarkup,websiteHosting,roomInviteURL} from '../public/online-lobby.js';

test('Direct joins stay usable while the cloud loads and omit account credentials',async t=>{
  const table={id:'ab-123456_XY',host:'A&B',players:2};
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(options.credentials,'omit');
    assert.equal(url,'https://tanisperez.com/lom/game/direct-lobbies.php');
    return Response.json({lobbies:[table,{...table,players:6},{...table,id:'bad'}]});
  });
  const directLobbies=await readDirectLobbies();
  assert.deepEqual(directLobbies,[table]);
  for(const lobbyStatus of ['loading','error','']){
    const html=openLobbiesMarkup({directLobbies,lobbies:[],lobbyStatus,button:()=>'',escape:s=>s.replace('&','&amp;')});
    assert.match(html,/A&amp;B/);
    assert.match(html,/direct-lobbies.php\?join=ab-123456_XY/);
    assert.doesNotMatch(html,/No open lobbies/);
  }
});
test('Launch links are scoped to Mac and Windows browsers on the website',()=>{
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{platform:'MacIntel',maxTouchPoints:0}});
  globalThis.location={origin:'https://tanisperez.com'};
  assert.match(websiteHosting(),/href="lomserver:\/\/host"/);
  assert.ok(websiteHosting().includes('Download for Windows'));
  navigator.maxTouchPoints=5;
  assert.equal(websiteHosting(),'');
  navigator.maxTouchPoints=0;
  navigator.platform='Win32';
  const version=patchNotes[0].version.replace('Beta ','');
  const markup=websiteHosting();
  assert.ok(markup.includes(`/download/video-game-${version}/LOM-Server-Windows-x64-${version}.zip`));
  assert.doesNotMatch(markup,/v619/);
  location.origin='http://localhost';
  assert.equal(websiteHosting(),'');
});

test('A temporary directory failure is retried before showing an error',async t=>{
  let requests=0;
  t.mock.method(globalThis,'fetch',async()=>++requests===1?new Response(null,{status:503}):Response.json({lobbies:[]}));
  assert.deepEqual(await readDirectLobbies(),[]);
  assert.equal(requests,2);
});

test('A local host copies the current public invite, and never copies a loopback invite',async()=>{
  const room='aa-123456_XY';
  const local='http://127.0.0.1:8791/lom/game/?host=1';
  const url=await roomInviteURL(room,local,true,async endpoint=>{
    assert.equal(endpoint.href,'http://127.0.0.1:8791/lom/game/invite-origin');
    return Response.json({origin:'https://play.example.com'});
  });
  assert.equal(url,'https://play.example.com/lom/game/?room=aa-123456_XY');
  await assert.rejects(roomInviteURL(room,local,true,async()=>Response.json({origin:''})),/still connecting/);
  await assert.rejects(roomInviteURL(room,local,false),/no public invite/);
  assert.equal(await roomInviteURL(room,'https://play.example.com/lom/game/?listed=1',false),url);
});
