// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/perfil.routes.js

import express from "express";
import bcrypt from "bcryptjs";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";
import avisosCalendarioRoutes from "./avisosCalendario.routes.js";

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware(["admin", "superadmin", "docente"]));

router.use("/avisos", avisosCalendarioRoutes);

const camposPerfil = `
  id, nombre, apellido, email, telefono,
  rol, cambiar_password, ultimo_acceso
`;

// CONSULTAR PERFIL PERSONAL
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT ${camposPerfil}
      FROM usuarios
      WHERE id = $1
        AND activo = TRUE
        AND eliminado = FALSE
    `, [req.user.id]);

    if (!result.rowCount) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    const clases = await pool.query(`
      SELECT c.id, c.nombre
      FROM profesores_clases pc
      JOIN clases c ON c.id = pc.clase_id
      WHERE pc.profesor_id = $1
        AND c.activo = TRUE
        AND c.eliminado = FALSE
      ORDER BY c.nombre
    `, [req.user.id]);

    res.set("Cache-Control", "no-store");

    res.json({
      ...result.rows[0],
      clases: clases.rows,
    });
  } catch {
    console.error("ERROR_CONSULTAR_PERFIL");

    res.status(500).json({
      error: "No se pudo consultar el perfil",
    });
  }
});

// ACTUALIZAR DATOS PERSONALES
router.put("/", async (req, res) => {
  try {
    const { nombre, apellido, telefono } = req.body ?? {};

    if (
      typeof nombre !== "string" ||
      !nombre.trim() ||
      nombre.length > 100 ||
      typeof apellido !== "string" ||
      apellido.length > 100 ||
      typeof telefono !== "string" ||
      telefono.length > 30
    ) {
      return res.status(400).json({
        error: "Datos personales inválidos",
      });
    }

    const result = await pool.query(`
      UPDATE usuarios
      SET nombre = $1,
          apellido = $2,
          telefono = $3,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
        AND activo = TRUE
        AND eliminado = FALSE
      RETURNING ${camposPerfil}
    `, [
      nombre.trim(),
      apellido.trim() || null,
      telefono.trim() || null,
      req.user.id,
    ]);

    if (!result.rowCount) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    res.json(result.rows[0]);
  } catch {
    console.error("ERROR_ACTUALIZAR_PERFIL");

    res.status(500).json({
      error: "No se pudo actualizar el perfil",
    });
  }
});

// CAMBIAR CONTRASEÑA PERSONAL
router.put("/password", async (req, res) => {
  try {
    const { actual, nueva } = req.body ?? {};

    if (
      typeof actual !== "string" ||
      !actual ||
      Buffer.byteLength(actual, "utf8") > 72 ||
      typeof nueva !== "string" ||
      nueva.length < 8 ||
      Buffer.byteLength(nueva, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "La nueva contraseña debe tener al menos 8 caracteres y hasta 72 bytes",
      });
    }

    if (actual === nueva) {
      return res.status(400).json({
        error: "La nueva contraseña debe ser diferente",
      });
    }

    const result = await pool.query(`
      SELECT password
      FROM usuarios
      WHERE id = $1
        AND activo = TRUE
        AND eliminado = FALSE
    `, [req.user.id]);

    if (!result.rowCount) {
      return res.status(404).json({
        error: "Usuario no encontrado",
      });
    }

    const anterior = result.rows[0].password;
    const coincide = await bcrypt.compare(actual, anterior);

    if (!coincide) {
      return res.status(400).json({
        error: "La contraseña actual es incorrecta",
      });
    }

    const hash = await bcrypt.hash(nueva, 12);

    const actualizado = await pool.query(`
      UPDATE usuarios
      SET password = $1,
          sesion_version = sesion_version + 1,
          cambiar_password = FALSE,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
        AND password = $3
        AND activo = TRUE
        AND eliminado = FALSE
      RETURNING id
    `, [hash, req.user.id, anterior]);

    if (!actualizado.rowCount) {
      return res.status(409).json({
        error: "La cuenta cambió. Volvé a intentarlo",
      });
    }

    res.json({
      mensaje: "Contraseña actualizada correctamente",
    });
  } catch {
    console.error("ERROR_CAMBIAR_PASSWORD");

    res.status(500).json({
      error: "No se pudo cambiar la contraseña",
    });
  }
});

// CALENDARIO DE LA EDICIÓN ACTIVA
router.get("/calendario", async (req, res) => {
  try {
    const edicion = await pool.query(`
      SELECT id, anio, nombre, tematica,
             fecha_inicio, fecha_fin, lugar,
             inscripciones_abiertas
      FROM ediciones
      WHERE activa = TRUE
      ORDER BY anio DESC, id DESC
      LIMIT 1
    `);

    const dias = await pool.query(`
      SELECT d.id, d.titulo, d.fecha,
             c.nombre AS clase_nombre
      FROM dias_asistencia d
      JOIN clases c ON c.id = d.clase_id
      WHERE c.eliminado = FALSE
        AND (
          $1::boolean = TRUE
          OR EXISTS (
            SELECT 1
            FROM profesores_clases pc
            WHERE pc.clase_id = d.clase_id
              AND pc.profesor_id = $2
          )
        )
      ORDER BY d.fecha DESC, d.id DESC
      LIMIT 100
    `, [
      ["admin", "superadmin"].includes(req.user.rol),
      req.user.id,
    ]);

    res.set("Cache-Control", "no-store");

    res.json({
      edicion: edicion.rows[0] ?? null,
      actividades: dias.rows,
    });
  } catch {
    console.error("ERROR_CONSULTAR_CALENDARIO");

    res.status(500).json({
      error: "No se pudo consultar el calendario",
    });
  }
});

export default router;