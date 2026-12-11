import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { parseArgs } from 'node:util';
import { onlineProtocol } from '../public/online-protocol.js';
import { patchNotes } from '../public/patch-notes.js';

const {positionals,values}=parseArgs({allowPositionals:true,options:{'resume-from':{type:'string',multiple:true},windows:{type:'boolean'}}});
const [archive]=positionals;
if (!archive||positionals.length!==1) throw Error('Pass the release ZIP. Add --resume-from only for versions proven to survive an in-session update.');
const version=Number(patchNotes[0].version.replace('Beta v',''));
const resumeFrom=(values['resume-from']??[]).map(Number);
if (resumeFrom.some(number=>!Number.isSafeInteger(number)||number<1||number>=version)) throw Error('Invalid resume-from version.');
const hash=createHash('sha256');
for await (const bytes of createReadStream(archive)) hash.update(bytes);
const platform=values.windows?{format:1,platform:'win32-x64'}:{};
console.log(JSON.stringify({...platform,version,sha256:hash.digest('hex'),protocol:onlineProtocol,resumeFrom}));
