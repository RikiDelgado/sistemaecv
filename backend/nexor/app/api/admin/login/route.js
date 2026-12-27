import {cookies} from 'next/headers';
import {createHash} from 'node:crypto';
import {db} from '../../../../lib/db.mjs';
import {safeEqual,newToken,COOKIE,cookieOptions,sameOrigin} from '../../../../lib/auth.mjs';
export async function POST(req){
 if(!sameOrigin(req))return Response.json({error:'Origen no permitido'},{status:403});
 try{
 const password=process.env.ADMIN_PASSWORD;
 if(!password||password.length<12)return Response.json({error:'El administrador aún no está configurado.'},{status:503});
 const body=await req.json();if(typeof body.password!=='string'||body.password.length>512)return Response.json({error:'Contraseña inválida'},{status:400});
 const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]?.trim()||'unknown';
 const fingerprint=createHash('sha256').update(ip).digest('hex');
 const {rows}=await db().query(`INSERT INTO admin_attempts(fingerprint,attempts) VALUES($1,1)
 ON CONFLICT(fingerprint) DO UPDATE SET attempts=CASE WHEN admin_attempts.since<now()-interval '15 minutes' THEN 1 ELSE admin_attempts.attempts+1 END,since=CASE WHEN admin_attempts.since<now()-interval '15 minutes' THEN now() ELSE admin_attempts.since END RETURNING attempts`,[fingerprint]);
 if(rows[0].attempts>8)return Response.json({error:'Demasiados intentos. Esperá 15 minutos.'},{status:429});
 if(!safeEqual(body.password,password))return Response.json({error:'Contraseña incorrecta'},{status:401});
 await db().query('DELETE FROM admin_attempts WHERE fingerprint=$1',[fingerprint]);
 (await cookies()).set(COOKIE,newToken(),cookieOptions());return Response.json({ok:true});
 }catch(e){return Response.json({error:'No se pudo iniciar sesión. Verificá la configuración.'},{status:503})}
}
