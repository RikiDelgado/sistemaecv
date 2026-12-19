// backend/src/modules/iglesia/ministerio-infantil/ecv/controllers/usuario.controller.js

import pool from "../../../../../config/db.js";
import bcrypt from "bcryptjs";

function errorPeticion(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function responderError(res, error, mensaje) {
  if (error.status) {
    return res.status(error.status).json({
      error: error.message,
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      error: "El correo ya está registrado",
    });
  }

  console.error("ERROR_GESTION_USUARIOS", {
  codigo: error?.code || "ERROR_INTERNO",
  });
  return res.status(500).json({ error: mensaje });
}

function validarPassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function validarDatos(body) {
  const { nombre, apellido, email, telefono } = body;

  if (
    typeof nombre !== "string" ||
    !nombre.trim() ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw errorPeticion("Nombre y correo válido obligatorios");
  }

  if (
    (apellido != null && typeof apellido !== "string") ||
    (telefono != null && typeof telefono !== "string")
  ) {
    throw errorPeticion("Datos personales inválidos");
  }

  return {
    nombre: nombre.trim(),
    apellido: apellido?.trim() || null,
    email: email.trim().toLowerCase(),
    telefono: telefono?.trim() || null,
  };
}

async function validarClases(client, claseIds) {
  if (!Array.isArray(claseIds)) {
    throw errorPeticion("Las clases deben enviarse como una lista");
  }

  if (
    claseIds.some(
      (id) => !Number.isSafeInteger(id) || id <= 0
    )
  ) {
    throw errorPeticion("Identificadores de clases inválidos");
  }

  const ids = [...new Set(claseIds)].sort((a, b) => a - b);

  if (ids.length === 0) return [];

  const result = await client.query(`
    SELECT id
    FROM clases
    WHERE id = ANY($1::integer[])
      AND activo = TRUE
      AND eliminado = FALSE
    ORDER BY id
    FOR UPDATE
  `, [ids]);

  if (result.rowCount !== ids.length) {
    throw errorPeticion(
      "Una o más clases no están disponibles"
    );
  }

  return ids;
}

async function guardarAsignaciones(client, profesorId, claseIds) {
  await client.query(`
    DELETE FROM profesores_clases
    WHERE profesor_id = $1
  `, [profesorId]);

  if (claseIds.length > 0) {
    await client.query(`
      INSERT INTO profesores_clases (profesor_id, clase_id)
      SELECT $1, unnest($2::integer[])
    `, [profesorId, claseIds]);
  }

  // Compatibilidad temporal con los módulos antiguos.
  await client.query(`
    UPDATE usuarios
    SET clase_id = $2
    WHERE id = $1
  `, [profesorId, claseIds[0] ?? null]);
}

// LISTAR DOCENTES
export const getDocentes = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        u.id,
        u.nombre,
        u.apellido,
        u.email,
        u.telefono,
        u.activo,
        u.ultimo_acceso,
        u.clase_id,
        COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', c.id,
              'nombre', c.nombre
            )
            ORDER BY c.nombre
          ) FILTER (WHERE c.id IS NOT NULL),
          '[]'::jsonb
        ) AS clases,
        string_agg(
          c.nombre, ', ' ORDER BY c.nombre
        ) AS clase_nombre
      FROM usuarios u
      LEFT JOIN profesores_clases pc
        ON pc.profesor_id = u.id
      LEFT JOIN clases c
        ON c.id = pc.clase_id
        AND c.eliminado = FALSE
      WHERE u.rol = 'docente'
        AND u.eliminado = FALSE
      GROUP BY u.id
      ORDER BY u.nombre, u.apellido
    `);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error, "Error obteniendo docentes");
  }
};

// CREAR DOCENTE
export const createUsuario = async (req, res) => {
  let client;

  try {
    const datos = validarDatos(req.body);
    const { password, clase_ids = [] } = req.body;

    if (!validarPassword(password)) {
      throw errorPeticion(
        "La contraseña debe tener al menos 8 caracteres y hasta 72 bytes"
      );
    }

    const hash = await bcrypt.hash(password, 12);

    client = await pool.connect();
    await client.query("BEGIN");

    const ids = await validarClases(client, clase_ids);

    const result = await client.query(`
      INSERT INTO usuarios (
        nombre,
        apellido,
        email,
        telefono,
        password,
        rol,
        activo,
        eliminado,
        cambiar_password
      )
      VALUES ($1,$2,$3,$4,$5,'docente',TRUE,FALSE,TRUE)
      RETURNING id, nombre, email, rol, activo
    `, [
      datos.nombre,
      datos.apellido,
      datos.email,
      datos.telefono,
      hash,
    ]);

    const usuario = result.rows[0];

    await guardarAsignaciones(client, usuario.id, ids);
    await client.query("COMMIT");

    res.status(201).json({
      message: "Docente creado correctamente",
      usuario,
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    responderError(res, error, "Error creando docente");
  } finally {
    client?.release();
  }
};

// EDITAR DOCENTE
export const updateUsuario = async (req, res) => {
  let client;

  try {
    const { id } = req.params;
    const datos = validarDatos(req.body);
    const { clase_ids } = req.body;

    client = await pool.connect();
    await client.query("BEGIN");

    const ids = clase_ids === undefined
      ? undefined
      : await validarClases(client, clase_ids);

    const result = await client.query(`
      UPDATE usuarios
      SET nombre = $1,
          apellido = $2,
          email = $3,
          telefono = $4,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
        AND rol = 'docente'
        AND eliminado = FALSE
      RETURNING id
    `, [
      datos.nombre,
      datos.apellido,
      datos.email,
      datos.telefono,
      id,
    ]);

    if (!result.rowCount) {
      throw errorPeticion("Docente no encontrado", 404);
    }

    if (ids !== undefined) {
      await guardarAsignaciones(client, id, ids);
    }

    await client.query("COMMIT");

    res.json({
      message: "Docente actualizado correctamente",
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    responderError(res, error, "Error actualizando docente");
  } finally {
    client?.release();
  }
};

// ELIMINAR DOCENTE LOGICAMENTE
export const deleteUsuario = async (req, res) => {
  let client;

  try {
    const { id } = req.params;

    client = await pool.connect();
    await client.query("BEGIN");

    const result = await client.query(`
      UPDATE usuarios
      SET eliminado = TRUE,
          sesion_version = sesion_version + 1,
          activo = FALSE,
          clase_id = NULL,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
        AND rol = 'docente'
        AND eliminado = FALSE
      RETURNING id
    `, [id]);

    if (!result.rowCount) {
      throw errorPeticion("Docente no encontrado", 404);
    }

    await client.query(`
      DELETE FROM profesores_clases
      WHERE profesor_id = $1
    `, [id]);

    await client.query(`
      UPDATE clases
      SET docente_id = NULL
      WHERE docente_id = $1
    `, [id]);

    await client.query("COMMIT");

    res.json({
      message: "Docente eliminado correctamente",
    });
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    responderError(res, error, "Error eliminando docente");
  } finally {
    client?.release();
  }
};

// ACTIVAR O DESACTIVAR
export const toggleActivo = async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE usuarios
      SET activo = NOT activo,
          sesion_version = sesion_version + 1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
        AND rol = 'docente'
        AND eliminado = FALSE
      RETURNING activo
    `, [req.params.id]);

    if (!result.rowCount) {
      throw errorPeticion("Docente no encontrado", 404);
    }

    res.json({
      message: "Estado actualizado correctamente",
      activo: result.rows[0].activo,
    });
  } catch (error) {
    responderError(res, error, "Error cambiando estado");
  }
};

// RESTABLECER CONTRASEÑA
export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (!validarPassword(password)) {
      throw errorPeticion("Contraseña inválida");
    }

    const hash = await bcrypt.hash(password, 12);

    const result = await pool.query(`
      UPDATE usuarios
      SET password = $1,
          sesion_version = sesion_version + 1,
          cambiar_password = TRUE,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
        AND rol = 'docente'
        AND eliminado = FALSE
      RETURNING id
    `, [hash, req.params.id]);

    if (!result.rowCount) {
      throw errorPeticion("Docente no encontrado", 404);
    }

    res.json({
      message: "Contraseña restablecida correctamente",
    });
  } catch (error) {
    responderError(res, error, "Error cambiando contraseña");
  }
};