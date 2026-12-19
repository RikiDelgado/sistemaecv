// backend/src/modules/auth/routes/auth.routes.js
import express from "express";
import pool from "../../../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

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

    const token = jwt.sign(
      {
        id: usuario.id,
        rol: usuario.rol,
        nombre: usuario.nombre,
        clase_id: usuario.clase_id ?? null,
      },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: "8h",
      }
    );

    const actualizado = await pool.query(`
      UPDATE usuarios
      SET ultimo_acceso = CURRENT_TIMESTAMP
      WHERE id = $1
        AND activo = TRUE
        AND eliminado = FALSE
        AND password = $2
      RETURNING id
    `, [usuario.id, usuario.password]);

    if (!actualizado.rowCount) {
      return res.status(401).json({
        error: "La cuenta cambió. Volvé a iniciar sesión",
      });
    }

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
      },
    });

  } catch {
    console.error("ERROR_INICIAR_SESION");

    res.status(500).json({
      error: "Error al iniciar sesión",
    });
  }
});

export default router;