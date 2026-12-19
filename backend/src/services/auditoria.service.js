import pool from "../config/db.js";

export const MODULOS_AUDITORIA = [
  "sesion",
  "dashboard",
  "profesores",
  "alumnos",
  "clases",
  "asistencias",
  "finanzas",
  "perfil",
  "calendario",
  "inscripciones",
  "administradores",
  "notificaciones",
  "auditoria",
];

const ACCIONES = [
  "inicio_sesion",
  "cierre_sesion",
  "navegacion",
  "consulta",
  "creacion",
  "modificacion",
  "eliminacion",
];

export async function registrarAuditoria({
  usuario,
  modulo,
  accion,
  metodo = null,
  estado = null,
}) {
  try {
    const id = Number(usuario?.id);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !["admin", "superadmin", "docente"].includes(
        usuario?.rol
      ) ||
      !MODULOS_AUDITORIA.includes(modulo) ||
      !ACCIONES.includes(accion)
    ) {
      return false;
    }

    await pool.query(`
      INSERT INTO ecv_auditoria (
        usuario_id,
        rol,
        modulo,
        accion,
        metodo,
        estado_http
      )
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      id,
      usuario.rol,
      modulo,
      accion,
      metodo,
      estado,
    ]);

    return true;

  } catch (error) {
    console.error("ERROR_REGISTRAR_AUDITORIA", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    return false;
  }
}