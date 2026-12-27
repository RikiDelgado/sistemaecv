import {db} from '../../../../lib/db.mjs';
import {authorized,sameOrigin} from '../../../../lib/auth.mjs';
function validMime(b,m){return m==='image/jpeg'&&b[0]===255&&b[1]===216&&b[2]===255||m==='image/png'&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||m==='image/webp'&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'}
export async function POST(req){
 if(!await authorized()||!sameOrigin(req))return Response.json({error:'No autorizado'},{status:403});
 try{const f=await req.formData();const id=f.get('id'),color=f.get('color'),file=f.get('image');
 if(typeof id!=='string'||typeof color!=='string'||!file||typeof file==='string'||file.size>3*1024*1024||file.size<32)return Response.json({error:'Usá una foto JPG, PNG o WebP de hasta 3 MB.'},{status:400});
 const bytes=Buffer.from(await file.arrayBuffer());if(!validMime(bytes,file.type))return Response.json({error:'Formato de imagen inválido.'},{status:400});
 const pool=db();const v=await pool.query('SELECT 1 FROM variants WHERE product_id=$1 AND color=$2 LIMIT 1',[id,color]);if(!v.rowCount)return Response.json({error:'Color no registrado.'},{status:400});
 await pool.query(`INSERT INTO images(product_id,color,mime,content) VALUES($1,$2,$3,$4)
 ON CONFLICT(product_id,color) DO UPDATE SET mime=EXCLUDED.mime,content=EXCLUDED.content,path=NULL`,[id,color,file.type,bytes]);return Response.json({ok:true});
 }catch{return Response.json({error:'No se pudo guardar la imagen.'},{status:500})}
}
