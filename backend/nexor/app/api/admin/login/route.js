import {cookies} from 'next/headers';
import {createHash} from 'node:crypto';
import {db} from '../../../../lib/db.mjs';
import {safeEqual,newToken,COOKIE,cookieOptions,sameOrigin} from '../../../../lib/auth.mjs';
import {hashPassword,verifyPassword} from '../../../../lib/password.mjs';
import {inTransaction} from '../../../../lib/orders.mjs';
export async function POST(req){
 if(!sameOrigin(req))return Response.json({error:'Origen no permitido'},{status:403});
 try{
 const body=await req.json();if(typeof body.password!=='string'||body.password.length>512)return Response.json({error:'Contraseña inválida'},{status:400});
 const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
 const fingerprint=createHash('sha256').update(ip).digest('hex');
 const {rows}=await db().query(`INSERT INTO admin_attempts(fingerprint,attempts) VALUES($1,1)
 ON CONFLICT(fingerprint) DO UPDATE SET attempts=CASE WHEN admin_attempts.since<now()-interval '15 minutes' THEN 1 ELSE admin_attempts.attempts+1 END,since=CASE WHEN admin_attempts.since<now()-interval '15 minutes' THEN now() ELSE admin_attempts.since END RETURNING attempts`,[fingerprint]);
 if(rows[0].attempts>8)return Response.json({error:'Demasiados intentos. Esperá 15 minutos.'},{status:429});
 const version=await inTransaction(db(),async c=>{
   const {rows:[cred]}=await c.query('SELECT password_hash,version FROM nexor_admin_credentials WHERE id=1 FOR UPDATE');
   if(!cred)throw Error('Migración pendiente');
   if(cred.password_hash)return verifyPassword(body.password,cred.password_hash)?cred.version:null;
   const initial=process.env.ADMIN_PASSWORD;
   if(!initial||initial.length<12)throw Error('No configurado');
   if(!safeEqual(body.password,initial))return null;
   await c.query('UPDATE nexor_admin_credentials SET password_hash=$1 WHERE id=1',[hashPassword(body.password)]);
   return cred.version;
 });
 if(version===null)return Response.json({error:'Contraseña incorrecta'},{status:401});
 await db().query('DELETE FROM admin_attempts WHERE fingerprint=$1',[fingerprint]);
 (await cookies()).set(COOKIE,newToken(version),cookieOptions());return Response.json({ok:true});
 }catch{return Response.json({error:'No se pudo iniciar sesión. Verificá la configuración y migración.'},{status:503})}
}
