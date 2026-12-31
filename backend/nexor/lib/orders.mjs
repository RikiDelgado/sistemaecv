import {randomBytes} from 'node:crypto';
import {parseItems,quoteOrder,whatsappUrl} from './core.mjs';
export const orderId=()=> 'NX-'+randomBytes(12).toString('hex').toUpperCase();
export const validOrderId=id=>typeof id==='string'&&/^NX-[A-F0-9]{24}$/.test(id);
const fields='id,status,channel,lines,total,units,created_at,resolved_at';
export async function inTransaction(pool,fn){
 const c=await pool.connect();
 try{await c.query('BEGIN');const data=await fn(c);await c.query('COMMIT');return data;}catch(e){await c.query('ROLLBACK').catch(()=>{});throw e;}finally{c.release();}
}
export async function publicOrder(c,row){
 const {rows:[s]}=await c.query('SELECT whatsapp FROM settings WHERE id=1');
 const {id,status,channel,lines,total,units,created_at,resolved_at}=row;
 return {id,status,channel,lines,total:Number(total),units,created_at,resolved_at,url:status==='pendiente'?whatsappUrl(row,s?.whatsapp):null};
}
export async function createOrder(c,raw,{requestKey=null,channel='whatsapp'}={}){
 const items=parseItems(raw),presencial=channel==='presencial';
 if(requestKey!==null){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestKey))throw Error('Identificador de solicitud inválido.');
  // Serializa reintentos de la misma solicitud sin bloquear otros pedidos.
  await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[requestKey]);
  const {rows:[existing]}=await c.query('SELECT '+fields+' FROM nexor_orders WHERE request_key=$1',[requestKey]);
  if(existing){if(existing.channel!==channel)throw Error("Identificador de solicitud inválido.");return publicOrder(c,existing);}
 }
 const skus=items.filter(i=>i.mode==='unit').map(i=>i.sku),ids=items.filter(i=>i.mode==='curve').map(i=>i.productId);
 const {rows}=await c.query(`SELECT v.*,p.name,p.active,p.collection,p.wholesale_price,COALESCE(p.price,s.price)::int price,
 EXISTS(SELECT 1 FROM images i WHERE i.product_id=p.id AND i.color=v.color) has_image
 FROM variants v JOIN products p ON p.id=v.product_id CROSS JOIN settings s
 WHERE v.sku=ANY($1::text[]) OR v.product_id=ANY($2::text[])
 ORDER BY v.sku ${presencial?'FOR UPDATE OF v':''}`,[skus,ids]);
 const q=quoteOrder(rows,items,{publicOnly:!presencial});
 if(presencial)await deduct(c,q.demand);
 const {rows:[row]}=await c.query(`INSERT INTO nexor_orders(id,request_key,status,channel,lines,demand,total,units,resolved_at)
 VALUES($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8,CASE WHEN $3='confirmado' THEN now() ELSE NULL END) RETURNING ${fields}`,
 [orderId(),requestKey,presencial?'confirmado':'pendiente',channel,JSON.stringify(q.lines),JSON.stringify(q.demand),q.total,q.units]);
 return publicOrder(c,row);
}
async function deduct(c,demand){
 for(const {sku,qty} of [...demand].sort((a,b)=>a.sku.localeCompare(b.sku))){
  const r=await c.query('UPDATE variants SET quantity=quantity-$1 WHERE sku=$2 AND quantity >= $1',[qty,sku]);
  if(r.rowCount!==1)throw Error('Stock insuficiente. No se descontó ninguna unidad; revisá el inventario.');
 }
}
export async function resolveOrder(c,id,status){
 if(!validOrderId(id)||!['confirmado','cancelado'].includes(status))throw Error('Pedido o estado inválido.');
 const {rows:[row]}=await c.query('SELECT status,demand FROM nexor_orders WHERE id=$1 FOR UPDATE',[id]);
 if(!row)throw Error('Pedido inexistente.');
 if(row.status===status)return {ok:true};
 if(row.status!=='pendiente')throw Error('El pedido ya fue resuelto.');
 if(status==='confirmado')await deduct(c,row.demand);
 await c.query('UPDATE nexor_orders SET status=$1,resolved_at=now() WHERE id=$2',[status,id]);return {ok:true};
}
export async function listOrders(c){return (await c.query('SELECT '+fields+' FROM nexor_orders ORDER BY (status=\'pendiente\') DESC,created_at DESC LIMIT 150')).rows;}
