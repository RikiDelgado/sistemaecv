import {db,imageUrl} from '../../../lib/db.mjs';
import {authorized,sameOrigin} from '../../../lib/auth.mjs';
export const dynamic='force-dynamic';
const deny=()=>Response.json({error:'No autorizado'},{status:401});
export async function GET(){
 if(!await authorized())return deny();
 try{const pool=db();const [p,v,i,s]=await Promise.all([pool.query('SELECT * FROM products ORDER BY id'),pool.query('SELECT * FROM variants ORDER BY product_id,color,size'),pool.query('SELECT id,product_id,color,path FROM images'),pool.query('SELECT price,whatsapp FROM settings WHERE id=1')]);
 return Response.json({products:p.rows.map(p=>({...p,variants:v.rows.filter(v=>v.product_id===p.id),images:Object.fromEntries(i.rows.filter(i=>i.product_id===p.id).map(i=>[i.color,imageUrl(i)]))})),settings:s.rows[0]},{headers:{'Cache-Control':'no-store'}})
 }catch{return Response.json({error:'No se pudo acceder a la base de datos.'},{status:503})}
}
export async function PATCH(req){
 if(!await authorized())return deny();if(!sameOrigin(req))return Response.json({error:'Origen no permitido'},{status:403});
 try{
 const x=await req.json();const pool=db();
 if(x.type==='stock'&&typeof x.sku==='string'&&Number.isInteger(x.quantity)&&x.quantity>=0&&x.quantity<=100000){await pool.query('UPDATE variants SET quantity=$1 WHERE sku=$2',[x.quantity,x.sku]);}
 else if(x.type==='settings'&&Number.isInteger(x.price)&&x.price>=0&&x.price<=100000000&&typeof x.whatsapp==='string'&&/^\d{10,15}$/.test(x.whatsapp)){await pool.query('UPDATE settings SET price=$1,whatsapp=$2 WHERE id=1',[x.price,x.whatsapp]);}
 else if(x.type==='product'&&typeof x.id==='string'&&typeof x.active==='boolean'&&(x.price===null||Number.isInteger(x.price)&&x.price>=0&&x.price<=100000000)){await pool.query('UPDATE products SET active=$1,price=$2 WHERE id=$3',[x.active,x.price,x.id]);}
 else return Response.json({error:'Datos inválidos'},{status:400});
 return Response.json({ok:true})
 }catch{return Response.json({error:'No se guardaron los cambios.'},{status:503})}
}
