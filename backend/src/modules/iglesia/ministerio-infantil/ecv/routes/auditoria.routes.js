//backend/src/modules/iglesia/ministerio-infantil/ecv/routes/auditoria.routes.js

import express from "express";
import pool from "../../../../../config/db.js";

import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

import {
  registrarAuditoria,
  MODULOS_AUDITORIA,
} from "../../../../../services/auditoria.service.js";

const router = express.Router();

router.use(authMiddleware);

router.use(
  roleMiddleware(["admin", "superadmin", "docente"])
);

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// REGISTRAR VISITA A UN MÓDULO DEL PANEL
router.post("/navegacion", async (req, res) => {
  const { modulo } = req.body ?? {};

  if (
    typeof modulo !== "string" ||
    !MODULOS_AUDITORIA.includes(modulo) ||
    modulo === "sesion"
  ) {
    return res.status(400).json({
      error: "Módulo inválido",
    });
  }

  const registrado = await registrarAuditoria({
    usuario: req.user,
    modulo,
    accion: "navegacion",
  });

  if (!registrado) {
    return res.status(503).json({
      error: "No se pudo registrar la navegación",
    });
  }

  res.status(204).end();
});

// CONSULTAR AUDITORÍA: EXCLUSIVO DEL SUPERADMIN
router.get(
  "/",
  roleMiddleware(["superadmin"]),
  async (req, res) => {
    try {
      const antes = req.query.antes ?? null;
      const archivo = req.query.archivo === "1";

      if (
        antes !== null &&
        (
          typeof antes !== "string" ||
          !/^[1-9]\d{0,17}$/.test(antes)
        )
      ) {
        return res.status(400).json({
          error: "Paginación inválida",
        });
      }

      const resultado = await pool.query(`
        SELECT
          a.id,
          a.usuario_id,
          a.rol,
          a.modulo,
          a.accion,
          a.metodo,
          a.estado_http,
          a.fecha,
          a.aviso_id,
          a.archivada_en,
          a.cantidad,
          u.nombre,
          u.apellido
        FROM ecv_auditoria a
        LEFT JOIN usuarios u
          ON u.id = a.usuario_id
        WHERE (a.archivada_en IS NOT NULL) = $2::boolean
          AND (
          $1::bigint IS NULL
          OR a.id < $1::bigint
        )
        ORDER BY a.id DESC
        LIMIT 101
      `, [antes, archivo]);

      const eventos = resultado.rows.slice(0, 100);

      res.json({
        eventos,
        siguiente:
          resultado.rows.length > 100
            ? eventos[eventos.length - 1].id
            : null,
      });

    } catch (error) {
      console.error("ERROR_CONSULTAR_AUDITORIA", {
        codigo: error?.code || "ERROR_INTERNO",
      });

      res.status(500).json({
        error: "No se pudo consultar la auditoría",
      });
    }
  }
);

// Archivo lógico y reversible en consulta. No se borran evidencias.
router.post("/archivar", roleMiddleware(["superadmin"]), async (req, res) => {
  if (req.body?.confirmacion !== "ARCHIVAR") {
    return res.status(400).json({ error: "Confirmación requerida" });
  }
  try {
    const resultado = await pool.query(`
      WITH movidos AS (
        UPDATE ecv_auditoria SET archivada_en = CURRENT_TIMESTAMP
        WHERE archivada_en IS NULL
        RETURNING id
      ), total AS (SELECT count(*)::integer AS cantidad FROM movidos)
      INSERT INTO ecv_auditoria
        (usuario_id, rol, modulo, accion, metodo, estado_http, cantidad)
      SELECT $1, $2, 'auditoria', 'archivo', 'POST', 200, cantidad FROM total
      RETURNING cantidad
    `, [req.user.id, req.user.rol]);
    res.json({ cantidad: resultado.rows[0].cantidad });
  } catch (error) {
    console.error("ERROR_ARCHIVAR_AUDITORIA", error?.code || "ERROR_INTERNO");
    res.status(500).json({ error: "No se pudo archivar la auditoría" });
  }
});

export default router;