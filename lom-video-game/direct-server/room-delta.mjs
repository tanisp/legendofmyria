import {crc32} from 'node:zlib';

// Match blocks in the previous seat-specific JSON. Copy ranges can move
// (for example, a new log entry pushes all older entries down by one).
const block=32;
const slot=(b,i)=>((Math.imul(b.readUInt32LE(i),0x9e3779b1)^Math.imul(b.readUInt32LE(i+12),0x85ebca77)^b.readUInt32LE(i+28))>>>16);
function changes(old,next,table){
  table.fill(0);
  for(let i=0;i+block<=old.length;i+=block)table[slot(old,i)]=i+1;
  const parts=[];
  let start=0,i=0;
  while(i+block<=next.length){
    let from=table[slot(next,i)]-1;
    if(from<0||next.compare(old,from,from+block,i,i+block)!==0){i++;continue}
    while(i>start&&from>0&&next[i-1]===old[from-1]){i--;from--}
    if(i>start)parts.push(next.toString('base64',start,i));
    let count=block;
    while(i+count<next.length&&from+count<old.length&&next[i+count]===old[from+count])count++;
    parts.push([from,count]);
    i+=count;
    start=i;
  }
  if(start<next.length)parts.push(next.toString('base64',start));
  return parts;
}

// Encoding is synchronous. Share only scratch offsets, never a seat's bytes.
const table=new Uint32Array(65536);
export function createEncoder(){
  let previous,seq=0;
  return json=>{
    const next=Buffer.from(json);
    const info={seq:++seq,size:next.length,crc:crc32(next)};
    let message;
    if(previous){
      const parts=changes(previous,next,table);
      message=JSON.stringify({...info,base:seq-1,parts});
    }
    if(!message||message.length>=next.length)message=JSON.stringify({...info,full:json});
    previous=next;
    return message;
  };
}
