import {db} from '../../../lib/db.mjs';
import {publicOrder,validOrderId} from '../../../lib/orders.mjs';
export const dynamic='force-dynamic';
export async function POST(req){
 try{
  const {ids}=await req.json();
  if(!Array.isArray(ids)||ids.length>30||!ids.every(validOrderId))return Response.json({error:'Referencias inválidas.'},{status:400});
  const pool=db();const {rows}=await pool.query('SELECT id,status,channel,lines,total,units,created_at,resolved_at FROM nexor_orders WHERE id=ANY($1::text[]) AND channel=\'whatsapp\' ORDER BY created_at DESC',[ids]);
  return Response.json(await Promise.all(rows.map(o=>publicOrder(pool,o))),{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({error:'No se pudieron consultar tus pedidos.'},{status:503})}
}
