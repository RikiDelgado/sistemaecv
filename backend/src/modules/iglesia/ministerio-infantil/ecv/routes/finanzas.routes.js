
 // backend/src/modules/iglesia/ministerio-infantil/ecv/routes/finanzas.routes.js

import express from "express";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

router.use(
  authMiddleware,
  roleMiddleware(["admin", "superadmin"])
);

/* =====================================================
   LISTAR MOVIMIENTOS DE LA EDICIÓN ACTIVA
===================================================== */

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        m.id,
        m.tipo,
        m.concepto,
        m.monto,
        m.fecha,
        m.alumno_id,
        a.nombre,
        a.apellido
      FROM movimientos_financieros m
      JOIN ediciones e ON e.id = m.edicion_id
      LEFT JOIN alumnos a ON a.id = m.alumno_id
      WHERE e.activa = true
      ORDER BY m.fecha DESC, m.id DESC
    `);

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

/* =====================================================
   REGISTRAR MOVIMIENTO FINANCIERO
===================================================== */

router.post("/", async (req, res, next) => {
  try {
    const {
      tipo,
      concepto,
      monto,
      alumno_id,
    } = req.body ?? {};

    const importe = String(monto ?? "");

    const alumno =
      tipo === "inscripcion"
        ? Number(alumno_id)
        : null;

    if (
      !["inscripcion", "donacion", "egreso"].includes(tipo) ||
      typeof concepto !== "string" ||
      !concepto.trim() ||
      concepto.trim().length > 200 ||
      !/^\d{1,10}(\.\d{1,2})?$/.test(importe) ||
      Number(importe) <= 0 ||
      (
        tipo === "inscripcion" &&
        (!Number.isSafeInteger(alumno) || alumno < 1)
      )
    ) {
      return res.status(400).json({
        error: "Datos del movimiento inválidos",
      });
    }

    const result = await pool.query(
      `
      INSERT INTO movimientos_financieros (
        edicion_id,
        alumno_id,
        usuario_id,
        tipo,
        concepto,
        monto
      )
      SELECT id, $1, $2, $3, $4, $5
      FROM ediciones
      WHERE activa = true
        AND (
          SELECT COUNT(*)
          FROM ediciones
          WHERE activa = true
        ) = 1
      RETURNING id
      `,
      [
        alumno,
        req.user.id,
        tipo,
        concepto.trim(),
        importe,
      ]
    );

    if (!result.rowCount) {
      return res.status(409).json({
        error: "Debe existir exactamente una edición activa",
      });
    }

    res.status(201).json(result.rows[0]);

  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        error: "Referencia inexistente",
      });
    }

    next(error);
  }
});

export default router;
