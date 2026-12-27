import {cookies} from 'next/headers';
import {sameOrigin,COOKIE,cookieOptions} from '../../../../lib/auth.mjs';
export async function POST(req){if(!sameOrigin(req))return Response.json({error:'Origen no permitido'},{status:403});(await cookies()).set(COOKIE,'',{...cookieOptions(),maxAge:0});return Response.json({ok:true})}
