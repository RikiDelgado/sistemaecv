import {db,imageUrl} from '../../../lib/db.mjs';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  const {rows}=await db().query(`SELECT p.id,p.name,p.notes,COALESCE(p.price,s.price)::int price,
    v.sku,v.color,v.size,(v.quantity>0) available,i.id image_id,i.path
    FROM products p JOIN variants v ON v.product_id=p.id
    JOIN images i ON i.product_id=p.id AND i.color=v.color CROSS JOIN settings s
    WHERE p.active=true ORDER BY p.id,v.color,v.size`);
  const map=new Map();
  for(const r of rows){if(!map.has(r.id))map.set(r.id,{id:r.id,name:r.name,notes:r.notes,price:r.price,images:{},variants:[]});const p=map.get(r.id);p.images[r.color]=imageUrl({id:r.image_id,path:r.path});p.variants.push({sku:r.sku,color:r.color,size:r.size,available:r.available});}
  return Response.json([...map.values()],{headers:{'Cache-Control':'no-store'}});
 }catch(e){console.error('catalog:',e.code||e.name);return Response.json({error:'No se pudo cargar el catálogo. Intentá de nuevo.'},{status:503})}
}
