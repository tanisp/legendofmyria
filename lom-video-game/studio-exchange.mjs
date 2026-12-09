import { createHmac,createPublicKey,randomBytes,timingSafeEqual,verify } from 'node:crypto';
import { digest,playerCookieName } from './online.mjs';
const maxLifetimeMs=60_000;
const proof=/^[A-Za-z0-9_-]+$/;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export function parseStudioTicket(ticket,{key,publicKey,audience,now=Date.now()}={}) {
  if ((!publicKey&&(typeof key!=='string'||key.length<32))||!audience||typeof ticket!=='string'||ticket.length>4096) return null;
  const parts=ticket.split('.');
  if (parts.length!==2||!parts.every(part=>proof.test(part))) return null;
  const [message,signature]=parts;
  const actual=Buffer.from(signature,'base64url');
  try {
    if (publicKey) {
      const verifier=createPublicKey({key:Buffer.from(publicKey,'base64'),format:'der',type:'spki'});
      if (verifier.asymmetricKeyType!=='ed25519'||!verify(null,Buffer.from(message),verifier,actual)) return null;
    } else {
      const expected=createHmac('sha256',key).update(message).digest();
      if (actual.length!==expected.length||!timingSafeEqual(actual,expected)) return null;
    }
    const {aud,exp,jti,identity}=JSON.parse(Buffer.from(message,'base64url').toString('utf8'));
    if (aud!==audience||!Number.isSafeInteger(exp)||exp<=now||exp>now+maxLifetimeMs||
      !uuid.test(jti)||!Number.isSafeInteger(identity?.id)||identity.id<1||
      typeof identity.name!=='string'||!identity.name||identity.name.length>150||
      typeof identity.displayName!=='string'||identity.displayName.length>150) return null;
    return {jti,exp,identity:{id:identity.id,name:identity.name,displayName:identity.displayName,
      developer:identity.developer===true,creator:identity.creator===true}};
  } catch { return null; }
}

export async function redeemStudioTicket(db,ticket,config) {
  const claim=parseStudioTicket(ticket,config);
  if (!claim) return null;
  const registered=await db.query('INSERT INTO myria_studio_claims VALUES($1,$2) ON CONFLICT DO NOTHING',[claim.jti,claim.exp]);
  if (!registered.rowCount) return null;
  const token=randomBytes(32).toString('base64url');
  // A Studio-linked session is shorter lived than an ordinary account session.
  const expires=Date.now()+8*60*60*1000;
  await db.query('INSERT INTO myria_sessions(token_hash,username,expires,guest,studio) VALUES($1,$2,$3,false,$4)',
    [digest(token),'studio:'+claim.identity.id,expires,claim.identity]);
  const secure=config.audience.startsWith('https:')?'; Secure':'';
  return playerCookieName+'='+token+'; Path=/lom/; HttpOnly; SameSite=Strict; Max-Age=28800'+secure;
}
