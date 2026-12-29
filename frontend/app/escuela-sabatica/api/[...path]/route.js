// Proxy de origen único: no expone credenciales PostgreSQL ni mezcla sesiones ECV.
import {NextResponse} from "next/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const error=(message,status)=>NextResponse.json({error:message},{status,headers:{"Cache-Control":"no-store"}});
const validToken=/^[-_A-Za-z0-9]{43}$/;
const allowedRoutes=new Set(["me","overview","meetings","meeting","history","finance","report","report.csv","audit","reads","events","login","logout","password","visit","student/create","student/edit","student/transfer","student/deactivate","class/edit","user/create","user/edit","meeting/create","meeting/sync","meeting/save","period/year","period/price","period/days","finance/add","finance/void","event/create","event/read"]);
async function forward(req,params,method){
 try{
  const route=(await params).path.join("/");
  if(!allowedRoutes.has(route))return error("Ruta no encontrada.",404);
  const rawBase=process.env.NEXT_PUBLIC_API_URL;
  if(!rawBase)return error("Falta configurar la URL existente del backend.",503);
  const base=new URL(rawBase);
  if(base.username||base.password||base.search||base.hash||!(base.protocol==="https:"||(base.protocol==="http:"&&["localhost","127.0.0.1"].includes(base.hostname))))return error("URL del backend inválida.",503);
  const url=new URL(base.href.replace(/\/$/,"")+"/escuela-sabatica/api/"+route);
  url.search=req.nextUrl.search;
  const headers=new Headers();
  const token=req.cookies.get("es_session")?.value;
  if(token&&validToken.test(token))headers.set("Cookie","es_session="+token);
  let body;
  if(method==="POST"){
   const origin=req.headers.get("origin");
   if(!origin)return error("Origen no autorizado.",403);
   headers.set("Origin",origin);
   headers.set("Content-Type","application/json");
   const raw=await req.text();
   if(Buffer.byteLength(raw)>512000)return error("Solicitud demasiado extensa.",413);
   body=raw;
  }
  const result=await fetch(url,{method,headers,body,redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(25000)});
  if(result.status>=300&&result.status<400)return error("Respuesta inesperada del backend.",502);
  const responseHeaders=new Headers({"Cache-Control":"no-store","Content-Type":result.headers.get("content-type")||"application/json"});
  const disposition=result.headers.get("content-disposition");
  if(disposition)responseHeaders.set("Content-Disposition",disposition);
  for(const value of result.headers.getSetCookie())if(value.startsWith("es_session="))responseHeaders.append("Set-Cookie",value);
  return new NextResponse(result.body,{status:result.status,headers:responseHeaders});
 }catch(e){console.error("Proxy Escuela Sabática:",e.code||e.name||"Error");return error("No se pudo consultar el backend de Escuela Sabática.",502);}
}
export async function GET(req,{params}){return forward(req,params,"GET");}
export async function POST(req,{params}){return forward(req,params,"POST");}
