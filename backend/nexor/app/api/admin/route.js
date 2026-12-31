import {randomBytes} from 'node:crypto';
import {db,imageUrl} from '../../../lib/db.mjs';
import {authorized,sameOrigin} from '../../../lib/auth.mjs';
import {COLLECTIONS,CATEGORIES,sizesFor,validProduct,validSku,validColor,colorKey} from '../../../lib/core.mjs';
import {inTransaction} from '../../../lib/orders.mjs';
export const dynamic='force-dynamic';
const deny=()=>Response.json({error:'No autorizado'},{status:401});
const bounded=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const price=(n,min=0)=>n===null||bounded(n,min,100000000);
const id=()=> 'NX-'+randomBytes(10).toString('hex');
const productValid=x=>typeof x.name==='string'&&x.name.trim().length>0&&x.name.trim().length<=100&&typeof x.notes==='string'&&x.notes.length<=500&&COLLECTIONS.includes(x.collection)&&CATEGORIES.includes(x.category)&&price(x.price)&&price(x.wholesale_price,1);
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
 if(x.type==='stock'&&validSku(x.sku)&&bounded(x.quantity,0,100000)&&bounded(x.expectedQuantity,0,100000)){
  const r=await pool.query('UPDATE variants SET quantity=$1 WHERE sku=$2 AND quantity=$3',[x.quantity,x.sku,x.expectedQuantity]);
  if(!r.rowCount)return Response.json({error:'El stock cambió desde la última consulta. Actualizá el inventario y volvé a intentar.'},{status:409});
 }else if(x.type==='settings'&&bounded(x.price,0,100000000)&&typeof x.whatsapp==='string'&&/^\d{10,15}$/.test(x.whatsapp)){await pool.query('UPDATE settings SET price=$1,whatsapp=$2 WHERE id=1',[x.price,x.whatsapp]);}
 else if(x.type==='create-product'&&productValid(x)){
  await pool.query('INSERT INTO products(id,name,notes,collection,category,price,wholesale_price,active) VALUES($1,$2,$3,$4,$5,$6,$7,false)',[id(),x.name.trim(),x.notes.trim(),x.collection,x.category,x.price,x.wholesale_price]);
 }else if(x.type==='product'&&validProduct(x.id)&&productValid(x)&&typeof x.active==='boolean'){
  await inTransaction(pool,async c=>{const r=await c.query('SELECT id FROM products WHERE id=$1 FOR UPDATE',[x.id]);if(!r.rowCount)throw Error('Producto inexistente.');const v=await c.query('SELECT size FROM variants WHERE product_id=$1',[x.id]);if(v.rows.some(v=>!sizesFor(x.collection).includes(v.size)))throw Error('No se puede cambiar la colección si existen talles incompatibles. Creá otro producto.');await c.query('UPDATE products SET name=$1,notes=$2,collection=$3,category=$4,price=$5,wholesale_price=$6,active=$7 WHERE id=$8',[x.name.trim(),x.notes.trim(),x.collection,x.category,x.price,x.wholesale_price,x.active,x.id])});
 }else if(x.type==='variant'&&validProduct(x.id)&&typeof x.color==='string'&&validColor(colorKey(x.color))&&bounded(x.quantity,0,100000)){
  await inTransaction(pool,async c=>{const {rows:[p]}=await c.query('SELECT collection FROM products WHERE id=$1 FOR UPDATE',[x.id]);if(!p||!sizesFor(p.collection).includes(x.size))throw Error('Talle incompatible con la colección.');const {rows}=await c.query('SELECT DISTINCT color FROM variants WHERE product_id=$1',[x.id]);const color=rows.find(v=>v.color.toLocaleLowerCase('es')===colorKey(x.color).toLocaleLowerCase('es'))?.color||colorKey(x.color);const r=await c.query('INSERT INTO variants(sku,product_id,size,color,quantity) VALUES($1,$2,$3,$4,$5) ON CONFLICT(product_id,size,color) DO NOTHING',[id(),x.id,x.size,color,x.quantity]);if(!r.rowCount)throw Error('La variante ya existe. Editá su cantidad en el inventario.')});
 }else return Response.json({error:'Datos inválidos'},{status:400});
 return Response.json({ok:true})
 }catch(e){return Response.json({error:e.code?'No se guardaron los cambios.':e.message},{status:e.code?503:400})}
}
