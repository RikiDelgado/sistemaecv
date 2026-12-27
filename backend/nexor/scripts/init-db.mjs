import pg from 'pg';
import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {slugColor} from '../lib/core.mjs';
if (!process.env.DATABASE_URL) throw Error('Falta DATABASE_URL');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:2});
const dir=new URL('../',import.meta.url);
const data=JSON.parse(await readFile(new URL('data/inventario.json',dir),'utf8'));
const assets=new Set(await readdir(new URL('public/products/',dir)));
const client=await pool.connect();
try{
 await client.query('BEGIN');
 await client.query(await readFile(new URL('scripts/schema.sql',dir),'utf8'));
 await client.query('INSERT INTO settings(id,price,whatsapp) VALUES(1,4500,$1) ON CONFLICT DO NOTHING',[process.env.SHOP_WHATSAPP || '5491163504992']);
 for (const p of data.products){
  const colors=[...new Set(p.variants.map(v=>v.color))];
  const productsWithPhotos=colors.some(c=>assets.has(p.id.toLowerCase()+'-'+slugColor(c)+'.webp'));
  await client.query('INSERT INTO products(id,name,notes,active) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[p.id,p.name==='Brookling'?'Brooklyn':p.name,p.notes||'',productsWithPhotos]);
  for(const v of p.variants) await client.query('INSERT INTO variants(sku,product_id,size,color,quantity) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[v.sku,p.id,v.size,v.color,v.quantity]);
  for(const color of colors){
   const path=p.id.toLowerCase()+'-'+slugColor(color)+'.webp';
   if(assets.has(path))await client.query('INSERT INTO images(product_id,color,path) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[p.id,color,'/products/'+path]);
  }
 }
 await client.query('COMMIT'); console.log('NEXOR: esquema e inventario inicial instalados; no se modificó el stock existente.');
}catch(e){await client.query('ROLLBACK');throw e}finally{client.release();await pool.end()}
