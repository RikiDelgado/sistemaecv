import 'server-only';
import pg from 'pg';
let pool;
export function db(){
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL no configurada');
 if(!pool)pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:5000});
 return pool;
}
import {nexorPath} from './paths.mjs';
export const imageUrl=i=>nexorPath(i.path||'/api/images/'+i.id);
