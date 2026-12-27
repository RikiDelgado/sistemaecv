import {db} from '../../../../lib/db.mjs';
export const dynamic='force-dynamic';
export async function GET(req,{params}){
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return new Response(null,{status:404});
 const {rows}=await db().query('SELECT mime,content FROM images WHERE id=$1 AND content IS NOT NULL',[id]);if(!rows.length)return new Response(null,{status:404});
 return new Response(new Uint8Array(rows[0].content),{headers:{'Content-Type':rows[0].mime,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}});
}
