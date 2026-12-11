import { Readable } from 'node:stream';
import { createOnlineService } from './online.mjs';

const chunks=[];
for await (const chunk of process.stdin) chunks.push(chunk);
const {method,path,query,headers,address,body,studio}=JSON.parse(Buffer.concat(chunks).toString());
const request=Object.assign(Readable.from([body]),{method,headers,studio,socket:{remoteAddress:address}});
const origin=process.env.MYRIA_ORIGIN;
const handle=createOnlineService({pcHistory:true,directory:process.env.MYRIA_DATA_DIR,origin,
  developers:process.env.MYRIA_DEVELOPERS,creators:process.env.MYRIA_CREATORS});
const response={
  headers:{},
  setHeader(name,value) { this.headers[name]=value; },
  writeHead(status) { this.status=status; return this; },
  end(body='') { process.stdout.write(JSON.stringify({status:this.status,headers:this.headers,body})); }
};
await handle(request,response,new URL('?'+query,origin),path);
