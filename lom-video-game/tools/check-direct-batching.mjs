import {createServer} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {attachRoomSockets} from '../direct-server/room-sockets.mjs';
import {WebSocket} from '../direct-server/vendor/ws/wrapper.mjs';
const server=createServer(),rev={},service={view(req,id,mode){
 if(mode==='auth')return true;
 if(mode==='hover')return {hover:true};
 return {room:{id,seat:req.headers.cookie,revision:rev[id]??0}};
}};
attachRoomSockets(server,service,()=>true);
server.listen(0,'127.0.0.1');await once(server,'listening');
const a='aaaaaaaaaaaa',b='bbbbbbbbbbbb';
const clients=await Promise.all([a,a,b].map(async (id,i)=>{
 const socket=new WebSocket('ws://127.0.0.1:'+server.address().port+'/lom/game/api/online/rooms/'+id+'/live',{headers:{cookie:String(i)}});
 const log=[];socket.on('message',v=>{const val=JSON.parse(v);if(val.room)assert.equal(val.room.seat,String(i));log.push(val.room?.revision??'hover')});
 await once(socket,'message');return log;
}));
for(let i=1;i<=6;i++){rev[a]=i;service.changed(a,'action')}
rev[b]=1;service.changed(b,'action');service.changed(a,'hover');
await wait(40);
assert.deepEqual(clients,[[0,'hover',6],[0,'hover',6],[0,1]]);
rev[a]=7;service.changed(a,'action');rev[a]=8;service.changed(a,'join');
await wait(40);assert.deepEqual(clients[0],[0,'hover',6,8]);
rev[b]=2;service.changed(b,'action');await wait(40);assert.deepEqual(clients[2],[0,1,2]);
service.changed(a,'action');server.emit('shutdown-live');server.close();await once(server,'close');
console.log('PASS: room isolation, seat identity, six-way batching, hover bypass, join supersession, lone action and shutdown');
