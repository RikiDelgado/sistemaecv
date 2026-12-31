import 'server-only';
import {createHmac,timingSafeEqual,randomBytes,createHash} from 'node:crypto';
import {cookies} from 'next/headers';
import {db} from './db.mjs';
export const COOKIE='nexor_admin';
export const secure=process.env.NODE_ENV==='production';
export function safeEqual(a,b){return timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest())}
function secret(){const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('SESSION_SECRET no configurada');return s}
export function newToken(version){const body='v2.'+version+'.'+(Date.now()+8*3600000)+'.'+randomBytes(16).toString('hex');return body+'.'+createHmac('sha256',secret()).update(body).digest('hex')}
export async function authorized(){try{const token=(await cookies()).get(COOKIE)?.value;if(!token)return false;const [v,version,time,nonce,sig,...rest]=token.split('.');if(v!=='v2'||rest.length||!sig||!nonce||!/^\d+$/.test(version)||!(Number(time)>Date.now()&&Number(time)<Date.now()+8*3600000+1000)||!safeEqual(sig,createHmac('sha256',secret()).update([v,version,time,nonce].join('.')).digest('hex')))return false;const {rows:[c]}=await db().query('SELECT version FROM nexor_admin_credentials WHERE id=1');return Number(version)===c?.version}catch{return false}}
export function sameOrigin(req){const origin=req.headers.get('origin');if(!origin)return false;try{return new URL(origin).host===(req.headers.get('host')||new URL(req.url).host)}catch{return false}}
export function cookieOptions(){return {httpOnly:true,sameSite:'strict',secure,path:'/nexor',maxAge:8*3600}}
