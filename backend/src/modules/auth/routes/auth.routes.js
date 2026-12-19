// backend/src/modules/auth/routes/auth.routes.js
import express from "express";
import pool from "../../../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import authMiddleware from "../../../middlewares/auth.middleware.js";

import {
  registrarAuditoria,
} from "../../../services/auditoria.service.js";


const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      email.length > 254 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "Correo y contraseña válidos obligatorios",
      });
    }

    const correo = email.trim().toLowerCase();

    const result = await pool.query(`
      SELECT
        id,
        nombre,
        apellido,
        email,
        password,
        rol,
        activo,
        eliminado,
        clase_id,
        cambiar_password
      FROM usuarios
      WHERE LOWER(email) = $1
      LIMIT 2
    `, [correo]);

    if (result.rowCount !== 1) {
      return res.status(401).json({
        error: "Credenciales inválidas",
      });
    }

    const usuario = result.rows[0];

    const passwordOk = await bcrypt.compare(
      password,
      usuario.password
    );

    if (
      !passwordOk ||
      usuario.eliminado ||
      !usuario.activo
    ) {
      return res.status(401).json({
        error: "Credenciales inválidas",
      });
    }

    if (
      !["admin", "superadmin", "docente"].includes(
        usuario.rol
      )
    ) {
      return res.status(403).json({
        error: "Usuario sin permisos de acceso",
      });
    }

    const actualizado = await pool.query(`
      UPDATE usuarios
      SET ultimo_acceso = CURRENT_TIMESTAMP,
          sesion_version = sesion_version + 1
      WHERE id = $1
        AND activo = TRUE
        AND eliminado = FALSE
        AND password = $2
        AND rol = $3
      RETURNING sesion_version::text AS sesion_version
    `, [usuario.id, usuario.password, usuario.rol]);

    if (!actualizado.rowCount) {
      return res.status(401).json({
        error: "La cuenta cambió. Volvé a iniciar sesión",
      });
    }

    // La versión se incrementa de forma atómica en PostgreSQL.
    // El último login aceptado invalida las sesiones anteriores.
    const token = jwt.sign(
      { id: usuario.id, sv: actualizado.rows[0].sesion_version },
      process.env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: "8h" }
    );

    console.info("LOGIN_CORRECTO");
    void registrarAuditoria({
    usuario,
    modulo: "sesion",
    accion: "inicio_sesion",
    metodo: "POST",
    estado: 200,
  });

    res.set("Cache-Control", "no-store");

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        rol: usuario.rol,
        cambiar_password: usuario.cambiar_password,
        clase_id: usuario.clase_id ?? null,
      },
    });

  } catch {
    console.error("ERROR_INICIAR_SESION");

    res.status(500).json({
      error: "Error al iniciar sesión",
    });
  }
});

// Comprobación liviana para detectar sesiones revocadas desde el navegador.
router.get("/session", authMiddleware, (req, res) => {
  const { id, nombre, apellido, rol, cambiar_password, clase_id } = req.user;
  res.set("Cache-Control", "no-store");
  res.json({ usuario: { id, nombre, apellido, rol, cambiar_password, clase_id } });
});

// Un cierre tardío de un dispositivo anterior nunca revoca una sesión nueva.
router.post("/logout", authMiddleware, async (req, res) => {
  try {
    const resultado = await pool.query(
      `UPDATE usuarios SET sesion_version = sesion_version + 1
        WHERE id = $1 AND sesion_version = $2`,
      [req.user.id, req.user.sesion_version]
    );
    if (resultado.rowCount) {
      await registrarAuditoria({
        usuario: req.user, modulo: "sesion",
        accion: "cierre_sesion", metodo: "POST", estado: 204,
      });
    }
    res.set("Cache-Control", "no-store");
    res.status(204).end();
  } catch {
    res.status(500).json({ error: "No se pudo cerrar la sesión en el servidor" });
  }
});

export default router;