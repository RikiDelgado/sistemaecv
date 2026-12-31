import {cookies} from 'next/headers';
import {db} from '../../../../lib/db.mjs';
import {authorized,sameOrigin,COOKIE,cookieOptions} from '../../../../lib/auth.mjs';
import {hashPassword,verifyPassword,validPassword} from '../../../../lib/password.mjs';
import {inTransaction} from '../../../../lib/orders.mjs';
export async function POST(req){
 if(!sameOrigin(req)||!await authorized())return Response.json({error:'No autorizado.'},{status:403});
 try{const b=await req.json();if(!validPassword(b.next)||b.current===b.next)return Response.json({error:'Elegí una contraseña nueva de 12 a 128 caracteres.'},{status:400});
 const ok=await inTransaction(db(),async c=>{const {rows:[x]}=await c.query('SELECT password_hash FROM nexor_admin_credentials WHERE id=1 FOR UPDATE');if(!verifyPassword(b.current,x?.password_hash))return false;await c.query('UPDATE nexor_admin_credentials SET password_hash=$1,version=version+1 WHERE id=1',[hashPassword(b.next)]);return true});
 if(!ok)return Response.json({error:'Contraseña actual incorrecta.'},{status:400});
 (await cookies()).set(COOKIE,'',{...cookieOptions(),maxAge:0});
 return Response.json({ok:true});
 }catch{return Response.json({error:'No se pudo cambiar la contraseña.'},{status:503})}
}
