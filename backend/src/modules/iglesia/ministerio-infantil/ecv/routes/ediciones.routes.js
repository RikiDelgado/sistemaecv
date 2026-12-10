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
        fecha_inicio,
        fecha_fin,
        lugar,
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

// ABRIR O CERRAR INSCRIPCIONES
router.patch(
  "/:id/inscripciones",
  authMiddleware,
  administradores,
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { abiertas } = req.body;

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
        RETURNING id, inscripciones_abiertas
      `, [abiertas, id]);

      if (!result.rowCount) {
        return res.status(404).json({
          error: "Edición activa no encontrada",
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