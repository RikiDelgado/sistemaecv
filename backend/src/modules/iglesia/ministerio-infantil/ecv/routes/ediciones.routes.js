// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/ediciones.routes.js

import express from "express";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

const administradores = roleMiddleware([
  "admin",
  "superadmin",
]);

// CONSULTA PUBLICA DE LA EDICION ACTIVA
router.get("/activa", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        anio,
        nombre,
        tematica,
        TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
        TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
        lugar,
        costo_inscripcion,
        portada_url,
        inscripciones_abiertas
      FROM ediciones
      WHERE activa = TRUE
      ORDER BY anio DESC, id DESC
      LIMIT 1
    `);

    res.set("Cache-Control", "no-store");

    if (!result.rowCount) {
      return res.status(404).json({
        error: "No hay una edición activa",
      });
    }

    res.json(result.rows[0]);
  } catch {
    console.error("ERROR_CONSULTAR_EDICION");

    res.status(500).json({
      error: "No se pudo consultar la edición",
    });
  }
});

function fechaValida(fecha) {
  if (fecha === null) return true;
  if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha.startsWith("0000")) return false;
  const d = new Date(fecha + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
}

// Modificar datos de la edición activa sin alterar el año ni el estado de la matrícula.
router.patch("/:id/configuracion", authMiddleware, administradores, async (req, res) => {
  const id = Number(req.params.id);
  const { nombre, tematica, fecha_inicio, fecha_fin, lugar, costo_inscripcion } = req.body ?? {};
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647 ||
      typeof nombre !== "string" || !nombre.trim() || nombre.trim().length > 150 ||
      typeof tematica !== "string" || tematica.trim().length > 150 ||
      typeof lugar !== "string" || lugar.trim().length > 200 ||
      !fechaValida(fecha_inicio) || !fechaValida(fecha_fin) ||
      (fecha_inicio && fecha_fin && fecha_fin < fecha_inicio) ||
      (costo_inscripcion !== null && (typeof costo_inscripcion !== "string" ||
       !/^\d{1,10}(\.\d{1,2})?$/.test(costo_inscripcion)))) {
    return res.status(400).json({ error: "Datos inválidos. Verificá las fechas y el costo (hasta dos decimales)." });
  }
  try {
    const result = await pool.query(`
      UPDATE ediciones
      SET nombre = $1, tematica = $2, fecha_inicio = $3::date,
          fecha_fin = $4::date, lugar = $5, costo_inscripcion = $6::numeric
      WHERE id = $7 AND activa = TRUE AND inscripciones_abiertas = FALSE
      RETURNING id, anio, nombre, tematica,
        TO_CHAR(fecha_inicio, 'YYYY-MM-DD') AS fecha_inicio,
        TO_CHAR(fecha_fin, 'YYYY-MM-DD') AS fecha_fin,
        lugar, costo_inscripcion, portada_url, inscripciones_abiertas
    `, [nombre.trim(), tematica.trim() || null, fecha_inicio, fecha_fin,
      lugar.trim() || null, costo_inscripcion, id]);
    if (!result.rowCount) {
      return res.status(409).json({ error: "La edición no está activa o tiene inscripciones abiertas. Cerrá las inscripciones antes de editarla." });
    }
    res.set("Cache-Control", "no-store");
    res.json(result.rows[0]);
  } catch (error) {
    console.error("ERROR_CONFIGURACION_EDICION", error?.code || "ERROR_INTERNO");
    res.status(500).json({ error: "No se pudo actualizar la edición" });
  }
});

// ABRIR O CERRAR INSCRIPCIONES
router.patch(
  "/:id/inscripciones",
  authMiddleware,
  administradores,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { abiertas } = req.body ?? {};

      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        typeof abiertas !== "boolean"
      ) {
        return res.status(400).json({
          error: "Datos inválidos",
        });
      }

      const result = await pool.query(`
        UPDATE ediciones
        SET inscripciones_abiertas = $1
        WHERE id = $2
          AND activa = TRUE
          AND (
            NOT $1::boolean OR (
              fecha_inicio IS NOT NULL AND fecha_fin IS NOT NULL AND fecha_fin >= fecha_inicio
              AND NULLIF(TRIM(lugar), '') IS NOT NULL
              AND costo_inscripcion IS NOT NULL
              AND NULLIF(TRIM(tematica), '') IS NOT NULL
            )
          )
        RETURNING id, inscripciones_abiertas
      `, [abiertas, id]);

      if (!result.rowCount) {
        return res.status(409).json({
          error: "No se pudo cambiar el estado. Para abrir, completá temática, fechas, lugar y costo en Configuración ECV.",
        });
      }

      res.json(result.rows[0]);
    } catch {
      console.error("ERROR_ESTADO_INSCRIPCIONES");

      res.status(500).json({
        error: "No se pudo actualizar la inscripción",
      });
    }
  }
);

export default router;