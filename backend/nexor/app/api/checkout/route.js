import {db} from '../../../lib/db.mjs';
import {createOrder,inTransaction} from '../../../lib/orders.mjs';
import {createHash} from 'node:crypto';
export const dynamic='force-dynamic';
export async function POST(req){
 try{
  const {items,requestKey}=await req.json();
  if(typeof requestKey!=='string')throw Error('Falta el identificador de solicitud.');
  const pool=db(),fingerprint=createHash('sha256').update(req.headers.get('x-real-ip')||'unknown').digest('hex');
  await pool.query("DELETE FROM nexor_checkout_attempts WHERE since < now()-interval '1 day'");
  const {rows:[rate]}=await pool.query(`INSERT INTO nexor_checkout_attempts(fingerprint,attempts) VALUES($1,1)
 ON CONFLICT(fingerprint) DO UPDATE SET attempts=CASE WHEN nexor_checkout_attempts.since<now()-interval '1 hour' THEN 1 ELSE nexor_checkout_attempts.attempts+1 END,
 since=CASE WHEN nexor_checkout_attempts.since<now()-interval '1 hour' THEN now() ELSE nexor_checkout_attempts.since END RETURNING attempts`,[fingerprint]);
  if(rate.attempts>40)return Response.json({error:'Demasiadas solicitudes. Intentá más tarde.'},{status:429});
  return Response.json(await inTransaction(pool,c=>createOrder(c,items,{requestKey})));
 }catch(e){return Response.json({error:e.code?'No se pudo guardar el pedido.':e.message},{status:400})}
}
