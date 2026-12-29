// API ES: esquema, credenciales y sesión totalmente independientes de ECV y NEXOR.
import express from "express";
import {withDb} from "./lib/db.mjs";
import {authenticate,login,read,write} from "./lib/api.mjs";
import {AppError} from "./lib/domain.mjs";

const router=express.Router();
const cookie="es_session";
const configuredOrigin=()=> (process.env.ES_APP_ORIGIN || (process.env.NODE_ENV==="production"?"https://sistemaecv.vercel.app":"http://localhost:3000")).replace(/\/$/,"");
const opts=(maxAge)=>({httpOnly:true,secure:configuredOrigin().startsWith("https:"),sameSite:"strict",path:"/escuela-sabatica",maxAge});
function tokenFrom(req){
 const m=(req.headers.cookie||"").match(/(?:^|;\s*)es_session=([-_A-Za-z0-9]{43})(?:;|$)/);
 return m?.[1];
}
function sendError(res,e){
 if(e instanceof AppError)return res.status(e.status).json({error:e.message});
 if(e.code==="23505")return res.status(409).json({error:"El registro ya existe; revisá los valores."});
 if(e.code==="23503")return res.status(409).json({error:"El registro relacionado no existe."});
 if(e.type==="entity.too.large")return res.status(413).json({error:"Solicitud demasiado extensa."});
 if(e.type==="entity.parse.failed")return res.status(400).json({error:"Cuerpo inválido."});
 console.error("Escuela Sabática API:",e.code||e.name||"Error");
 return res.status(500).json({error:"No se pudo completar la operación de Escuela Sabática."});
}
router.use((req,res,next)=>{
 res.set("Cache-Control","no-store");
 if(!process.env.ES_DATABASE_URL||!process.env.ES_DATABASE_NAME){
  return res.status(503).json({error:"Escuela Sabática todavía no está configurada."});
 }
 next();
});
router.use(express.json({limit:"512kb"}));
router.use(async(req,res)=>{
 try{
  const route=req.path.replace(/^\//,"").replace(/\/$/,"");
  const token=tokenFrom(req);
  if(req.method==="GET"){
   if(!token)throw new AppError("Iniciá sesión nuevamente.",401);
   const query=new URL(req.originalUrl,"http://localhost").searchParams;
   const data=await withDb(async c=>read(c,await authenticate(c,token),route,query));
   if(data?.csv){
    res.set("Content-Type","text/csv; charset=utf-8");
    res.set("Content-Disposition",'attachment; filename="'+data.filename+'"');
    return res.send(data.csv);
   }
   return res.json(data);
  }
  if(req.method!=="POST")throw new AppError("Método no permitido.",405);
  if(req.headers.origin!==configuredOrigin())throw new AppError("Origen no autorizado.",403);
  const body=req.body;
  if(!body||Array.isArray(body)||typeof body!=="object")throw new AppError("Cuerpo inválido.",400);
  if(route!=="login"&&!token)throw new AppError("Iniciá sesión nuevamente.",401);
  const data=await withDb(async c=>route==="login"?login(c,body):write(c,await authenticate(c,token,true),route,body),{transaction:true});
  if(data.error)return res.status(data.status||400).json({error:data.error});
  const {token:newSession,clear,...publicData}=data;
  if(newSession)res.cookie(cookie,newSession,opts(43200000));
  if(clear)res.cookie(cookie,"",opts(0));
  return res.json(publicData);
 }catch(e){return sendError(res,e);}
});
router.use((e,req,res,next)=>sendError(res,e));
export default router;
