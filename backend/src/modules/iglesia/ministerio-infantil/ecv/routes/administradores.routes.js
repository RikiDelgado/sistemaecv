//backend/src/modules/iglesia/ministerio-infantil/ecv/routes/administradores.routes.js

import express from "express";
import bcrypt from "bcryptjs";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

// TODAS LAS OPERACIONES SON EXCLUSIVAS DEL SUPERADMIN
router.use(authMiddleware);
router.use(roleMiddleware(["superadmin"]));

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// LISTAR CUENTAS ADMINISTRATIVAS
router.get("/", async (req, res) => {
  try {
    const resultado = await pool.query(`
      SELECT
        id,
        nombre,
        apellido,
        email,
        rol,
        activo,
        cambiar_password,
        ultimo_acceso
      FROM usuarios
      WHERE rol IN ('admin', 'superadmin')
        AND eliminado = FALSE
      ORDER BY rol DESC, nombre, apellido
    `);

    res.json(resultado.rows);

  } catch (error) {
    console.error("ERROR_LISTAR_ADMINISTRADORES", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudieron consultar los administradores",
    });
  }
});

// CREAR ADMINISTRADOR
router.post("/", async (req, res) => {
  try {
    const {
      nombre,
      apellido = "",
      email,
      password,
    } = req.body ?? {};

    if (
      typeof nombre !== "string" ||
      !nombre.trim() ||
      nombre.trim().length > 100 ||
      typeof apellido !== "string" ||
      apellido.trim().length > 100 ||
      typeof email !== "string"
    ) {
      return res.status(400).json({
        error: "Datos personales inválidos",
      });
    }

    const correo = email.trim().toLowerCase();

    if (
      correo.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
    ) {
      return res.status(400).json({
        error: "Correo electrónico inválido",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "La contraseña debe tener al menos 8 caracteres y hasta 72 bytes",
      });
    }

    const hash = await bcrypt.hash(password, 12);

    // El rol se establece en el servidor.
    // No se acepta un rol enviado desde el frontend.
    const resultado = await pool.query(`
      INSERT INTO usuarios (
        nombre,
        apellido,
        email,
        password,
        rol,
        activo,
        eliminado,
        cambiar_password
      )
      SELECT
        $1,
        $2,
        $3,
        $4,
        'admin',
        TRUE,
        FALSE,
        TRUE
      WHERE NOT EXISTS (
        SELECT 1
        FROM usuarios
        WHERE LOWER(email) = $3
      )
      RETURNING
        id,
        nombre,
        apellido,
        email,
        rol,
        activo,
        cambiar_password
    `, [
      nombre.trim(),
      apellido.trim() || null,
      correo,
      hash,
    ]);

    if (!resultado.rowCount) {
      return res.status(409).json({
        error: "El correo ya está registrado",
      });
    }

    res.status(201).json({
      mensaje: "Administrador creado correctamente",
      usuario: resultado.rows[0],
    });

  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "El correo ya está registrado",
      });
    }

    console.error("ERROR_CREAR_ADMINISTRADOR", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudo crear el administrador",
    });
  }
});

// ACTIVAR O DESACTIVAR ADMINISTRADOR
router.patch("/:id/estado", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { activo } = req.body ?? {};

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647 ||
      typeof activo !== "boolean"
    ) {
      return res.status(400).json({
        error: "Datos inválidos",
      });
    }

    if (id === req.user.id) {
      return res.status(403).json({
        error: "No podés modificar tu propia cuenta",
      });
    }

    // No se pueden modificar superadministradores.
    const resultado = await pool.query(`
      UPDATE usuarios
      SET activo = $1,
          sesion_version = sesion_version + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
        AND rol = 'admin'
        AND eliminado = FALSE
      RETURNING id, activo
    `, [activo, id]);

    if (!resultado.rowCount) {
      return res.status(404).json({
        error: "Administrador no encontrado o protegido",
      });
    }

    res.json({
      mensaje: "Estado actualizado correctamente",
      activo: resultado.rows[0].activo,
    });

  } catch (error) {
    console.error("ERROR_ESTADO_ADMINISTRADOR", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudo actualizar el administrador",
    });
  }
});

export default router;