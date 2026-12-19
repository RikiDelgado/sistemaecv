// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/notificaciones.routes.js

import express from "express";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

const BASE = "/ministerio-infantil/ecv/dashboard";

router.use(authMiddleware);
router.use(roleMiddleware(["admin", "superadmin", "docente"]));

// GENERAR NOTIFICACIONES SEGÚN USUARIO Y ROL
async function generarNotificaciones(usuario) {
  const notificaciones = [];

  const esAdmin = ["admin", "superadmin"].includes(
    usuario.rol
  );

  const edicion = await pool.query(`
    SELECT id, nombre, inscripciones_abiertas
    FROM ediciones
    WHERE activa = TRUE
    ORDER BY anio DESC, id DESC
    LIMIT 1
  `);

  if (edicion.rowCount > 0) {
    const actual = edicion.rows[0];

    notificaciones.push({
      clave: "edicion",
      id: `edicion:${actual.id}`,
      titulo: "Edición activa",
      mensaje: actual.nombre,
      tipo: "info",
      ruta: `${BASE}/perfil`,
    });

    if (esAdmin) {
      notificaciones.push({
        clave: "inscripciones",
        id: `inscripciones:${actual.id}:${actual.inscripciones_abiertas}`,
        titulo: actual.inscripciones_abiertas
          ? "Inscripciones abiertas"
          : "Inscripciones cerradas",
        mensaje: actual.inscripciones_abiertas
          ? "El formulario público está habilitado."
          : "El formulario público está deshabilitado.",
        tipo: actual.inscripciones_abiertas
          ? "success"
          : "warning",
        ruta: `${BASE}/perfil`,
      });
    }
  } else if (esAdmin) {
    notificaciones.push({
      clave: "edicion",
      id: "sin-edicion",
      titulo: "No hay una edición activa",
      mensaje: "Revisá la configuración de la ECV.",
      tipo: "warning",
      ruta: `${BASE}/perfil`,
    });
  }

  if (esAdmin) {
    const alumnos = await pool.query(`
      SELECT COUNT(*)::integer AS cantidad
      FROM alumnos
      WHERE clase_id IS NULL
    `);

    const cantidad = alumnos.rows[0].cantidad;

    if (cantidad > 0) {
      notificaciones.push({
        clave: "alumnos-sin-clase",
        id: `alumnos-sin-clase:${cantidad}`,
        titulo: "Estudiantes sin asignar",
        mensaje: `Hay ${cantidad} estudiantes sin clase asignada.`,
        tipo: "warning",
        ruta: `${BASE}/alumnos`,
      });
    }
  }

  if (usuario.rol === "docente") {
    const clases = await pool.query(`
      SELECT COUNT(*)::integer AS cantidad
      FROM profesores_clases pc
      JOIN clases c ON c.id = pc.clase_id
      WHERE pc.profesor_id = $1
        AND c.activo = TRUE
        AND c.eliminado = FALSE
    `, [usuario.id]);

    const cantidad = clases.rows[0].cantidad;

    notificaciones.push({
      clave: "mis-clases",
      id: `mis-clases:${cantidad}`,
      titulo: "Mis clases",
      mensaje: cantidad > 0
        ? `Tenés ${cantidad} clases asignadas.`
        : "Todavía no tenés clases asignadas.",
      tipo: cantidad > 0 ? "info" : "warning",
      ruta: `${BASE}/alumnos`,
    });
  }

  // AVISOS DEL CALENDARIO INSTITUCIONAL
  const avisosCalendario = await pool.query(`
    SELECT
      id,
      titulo,
      descripcion,
      TO_CHAR(fecha, 'DD/MM/YYYY') AS fecha,
      TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha_iso,
      TO_CHAR(hora, 'HH24:MI') AS hora
    FROM ecv_calendario_avisos
    WHERE edicion_id = (
      SELECT id
      FROM ediciones
      WHERE activa = TRUE
      ORDER BY anio DESC, id DESC
      LIMIT 1
    )
    AND creado_por IS DISTINCT FROM $2::integer
    AND (
      audiencia = 'todos'
      OR (
        $1::boolean = TRUE
        AND audiencia = 'administradores'
      )
      OR (
        $1::boolean = FALSE
        AND audiencia = 'docentes'
      )
    )
    ORDER BY created_at DESC, id DESC
  `, [esAdmin, usuario.id]);

  for (const aviso of avisosCalendario.rows) {
    notificaciones.push({
      clave: `calendario:${aviso.id}`,
      id: `calendario:${aviso.id}`,
      titulo: aviso.titulo,
      mensaje: [
        aviso.fecha,
        aviso.hora,
        aviso.descripcion,
      ].filter(Boolean).join(" · "),
      tipo: "info",
      ruta: `${BASE}/perfil?tab=calendario&fecha=${aviso.fecha_iso}&aviso=${aviso.id}`,
    });
  }

  return notificaciones;
}

// CONSULTAR NOTIFICACIONES NO LEÍDAS
router.get("/", async (req, res) => {
  try {
    const notificaciones = await generarNotificaciones(
      req.user
    );

    const resultado = await pool.query(`
      SELECT clave, notificacion_id
      FROM ecv_notificaciones_lecturas
      WHERE usuario_id = $1
    `, [req.user.id]);

    const lecturas = new Map(
      resultado.rows.map((fila) => [
        fila.clave,
        fila.notificacion_id,
      ])
    );

    const pendientes = notificaciones
      .filter(
        (aviso) => lecturas.get(aviso.clave) !== aviso.id
      )
      .map(({ clave, ...aviso }) => aviso);

    res.set("Cache-Control", "no-store");
    res.json(pendientes);

  } catch (error) {
    console.error("ERROR_CONSULTAR_NOTIFICACIONES", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudieron consultar las notificaciones",
    });
  }
});

// MARCAR NOTIFICACIONES COMO LEÍDAS
router.patch("/leer", async (req, res) => {
  try {
    const { ids, origen = "confirmacion" } = req.body ?? {};
    if (!["apertura", "confirmacion", "masiva"].includes(origen)) {
      return res.status(400).json({ error: "Origen de lectura inválido" });
    }

    if (
      !Array.isArray(ids) ||
      ids.length === 0 ||
      ids.length > 100 ||
      ids.some(
        (id) =>
          typeof id !== "string" ||
          id.length === 0 ||
          id.length > 200
      )
    ) {
      return res.status(400).json({
        error: "Identificadores de notificaciones inválidos",
      });
    }

    // Solo se pueden marcar avisos disponibles para
    // el usuario autenticado.
    const disponibles = await generarNotificaciones(
      req.user
    );

    const solicitados = new Set(ids);

    const validas = disponibles.filter(
      (aviso) => solicitados.has(aviso.id)
    );

    if (validas.length > 0) {
      await pool.query(`
        WITH nuevas AS (
        INSERT INTO ecv_notificaciones_lecturas (
          usuario_id,
          clave,
          notificacion_id,
          leida_en,
          origen_lectura
        )
        SELECT
          $1,
          datos.clave,
          datos.notificacion_id,
          CURRENT_TIMESTAMP,
          $4::text
        FROM unnest(
          $2::text[],
          $3::text[]
        ) AS datos(clave, notificacion_id)
        WHERE TRUE
        ON CONFLICT (usuario_id, clave)
        DO UPDATE SET
          notificacion_id = EXCLUDED.notificacion_id,
          leida_en = CURRENT_TIMESTAMP,
          origen_lectura = EXCLUDED.origen_lectura
        WHERE ecv_notificaciones_lecturas.notificacion_id
          IS DISTINCT FROM EXCLUDED.notificacion_id
        RETURNING notificacion_id
        )
        INSERT INTO ecv_auditoria
          (usuario_id, rol, modulo, accion, metodo, estado_http, aviso_id)
        SELECT $1, $5, 'notificaciones', 'lectura_aviso', 'PATCH', 200,
               split_part(notificacion_id, ':', 2)::integer
        FROM nuevas
        WHERE notificacion_id ~ '^calendario:[0-9]+$'
      `, [
        req.user.id,
        validas.map((aviso) => aviso.clave),
        validas.map((aviso) => aviso.id),
        origen,
        req.user.rol,
      ]);
    }

    res.set("Cache-Control", "no-store");

    res.json({
      mensaje: "Notificaciones actualizadas",
      cantidad: validas.length,
    });

  } catch (error) {
    console.error("ERROR_LEER_NOTIFICACIONES", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudieron actualizar las notificaciones",
    });
  }
});

export default router;