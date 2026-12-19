//backend/src/middlewares/auditoria.middleware.js

import {
  registrarAuditoria,
} from "../services/auditoria.service.js";

const BASE = "/ministerio-infantil/ecv";

const modulos = [
  ["/admin/asistencias", "asistencias"],
  ["/perfil/calendario", "calendario"],
  ["/perfil/avisos", "calendario"],
  ["/administradores", "administradores"],
  ["/notificaciones", "notificaciones"],
  ["/ediciones", "inscripciones"],
  ["/usuarios", "profesores"],
  ["/alumnos", "alumnos"],
  ["/clases", "clases"],
  ["/finanzas", "finanzas"],
  ["/perfil", "perfil"],
  ["/auditoria", "auditoria"],
];

const acciones = {
  GET: "consulta",
  POST: "creacion",
  PUT: "modificacion",
  PATCH: "modificacion",
  DELETE: "eliminacion",
};

export default function auditoriaMiddleware(
  req,
  res,
  next
) {
  const ruta = req.originalUrl.split("?")[0];

  if (!ruta.startsWith(`${BASE}/`)) {
    return next();
  }

  const segmento = ruta.slice(BASE.length);

  // Evitar registrar consultas automáticas repetitivas.
  if (
    (
      req.method === "GET" &&
      segmento === "/notificaciones"
    ) ||
    segmento === "/auditoria/navegacion" ||
    segmento === "/auditoria/archivar" ||
    (req.method === "GET" && segmento === "/auditoria")
  ) {
    return next();
  }

  const coincidencia = modulos.find(
    ([prefijo]) =>
      segmento === prefijo ||
      segmento.startsWith(`${prefijo}/`)
  );

  const accion = acciones[req.method];

  if (!coincidencia || !accion) {
    return next();
  }

  const modulo = coincidencia[1];

  res.once("finish", () => {
    // El middleware de autenticación debe haber
    // identificado previamente al usuario.
    if (!req.user) return;

    void registrarAuditoria({
      usuario: req.user,
      modulo,
      accion,
      metodo: req.method,
      estado: res.statusCode,
    });
  });

  next();
}