import {db} from '../../../../lib/db.mjs';
import {authorized,sameOrigin} from '../../../../lib/auth.mjs';
import {inTransaction,createOrder,resolveOrder,listOrders} from '../../../../lib/orders.mjs';
export const dynamic='force-dynamic';
export async function GET(){
 if(!await authorized())return Response.json({error:'No autorizado.'},{status:401});
 try{return Response.json(await listOrders(db()),{headers:{'Cache-Control':'no-store'}})}catch{return Response.json({error:'No se pudieron listar ventas.'},{status:503})}
}
export async function POST(req){
 if(!sameOrigin(req)||!await authorized())return Response.json({error:'No autorizado.'},{status:403});
 try{const b=await req.json();if(b.type==='manual'&&typeof b.requestKey!=='string')throw Error('Falta el identificador de solicitud.');return Response.json(await inTransaction(db(),c=>b.type==='manual'?createOrder(c,b.items,{channel:'presencial',requestKey:b.requestKey}):resolveOrder(c,b.id,b.status)));}
 catch(e){return Response.json({error:e.code?'No se pudo guardar la operación.':e.message},{status:400})}
}
