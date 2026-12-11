const table=Uint32Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
function crc32(bytes){
  let c=-1;
  for(let i=0;i<bytes.length;i++)c=(c>>>8)^table[(c^bytes[i])&255];
  return (~c)>>>0;
}
export function createDecoder(){
  let seq=0,previous;
  const decoder=new TextDecoder('utf-8',{fatal:true});
  return message=>{
    if(!Object.hasOwn(message,'seq'))return message;
    const {base,size,parts,full}=message;
    if(!Number.isSafeInteger(size)||size<1||size>64*1024*1024)throw Error('Invalid room length');
    let next;
    if(typeof full==='string')next=new TextEncoder().encode(full);
    else{
      if(!previous||base!==seq||message.seq!==seq+1)throw Error('Missing room update');
      next=new Uint8Array(size);
      let pos=0;
      for(const part of parts){
        if(typeof part==='string'){
          const raw=atob(part);
          for(let i=0;i<raw.length;i++)next[pos++]=raw.charCodeAt(i);
        }else{
          const [offset,count]=part;
          if(!Number.isInteger(offset)||offset<0||!Number.isInteger(count)||count<1||offset+count>previous.length)throw Error('Invalid room range');
          next.set(previous.subarray(offset,offset+count),pos);
          pos+=count;
        }
      }
      if(pos!==size)throw Error('Incomplete room');
    }
    if(next.length!==size||crc32(next)!==message.crc)throw Error('Room checksum mismatch');
    const snapshot=JSON.parse(decoder.decode(next));
    previous=next;
    seq=message.seq;
    return snapshot;
  };
}
