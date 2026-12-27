import {db} from '../../../lib/db.mjs';
import {parseCart,prepareOrder} from '../../../lib/core.mjs';
export const dynamic='force-dynamic';
export async function POST(req){
 try{const {items}=await req.json();const quantities=parseCart(items);
 const {rows}=await db().query(`SELECT v.*,p.name,p.active,COALESCE(p.price,s.price)::int price,s.whatsapp,
 EXISTS(SELECT 1 FROM images i WHERE i.product_id=p.id AND i.color=v.color) has_image
 FROM variants v JOIN products p ON p.id=v.product_id CROSS JOIN settings s WHERE v.sku=ANY($1::text[])`,[[...quantities.keys()]]);
 return Response.json(prepareOrder(rows,quantities,rows[0]?.whatsapp||''));
 }catch(e){return Response.json({error:e.code?'No se pudo verificar el pedido.':e.message},{status:400})}
}
