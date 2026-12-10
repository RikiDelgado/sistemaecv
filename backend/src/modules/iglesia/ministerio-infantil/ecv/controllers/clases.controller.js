// backend/src/modules/iglesia/ministerio-infantil/ecv/controllers/clases.controller.js

import pool from "../../../../../config/db.js";

function errorPeticion(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function responderError(res, error) {
  if (error.status) {
    return res.status(error.status).json({
      error: error.message,
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      error: "Ya existe una clase con ese nombre",
    });
  }

  console.error(error);

  return res.status(500).json({
    error: "Error al gestionar la clase",
  });
}

async function transaccion(operacion) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const resultado = await operacion(client);

    await client.query("COMMIT");

    return resultado;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function validarDatos(body) {
  const {
    nombre,
    capacidad_maxima = 30,
    profesor_ids = [],
  } = body;

  if (typeof nombre !== "string" || !nombre.trim()) {
    throw errorPeticion("El nombre es obligatorio");
  }

  if (
    !Number.isSafeInteger(capacidad_maxima) ||
    capacidad_maxima < 1
  ) {
    throw errorPeticion("La capacidad debe ser un número positivo");
  }

  if (
    !Array.isArray(profesor_ids) ||
    profesor_ids.some(
      (id) => !Number.isSafeInteger(id) || id <= 0
    )
  ) {
    throw errorPeticion("Profesores inválidos");
  }

  return {
    nombre: nombre.trim(),
    capacidad: capacidad_maxima,
    profesores: [...new Set(profesor_ids)].sort((a, b) => a - b),
  };
}

async function sincronizarProfesores(client, claseId, profesores) {
  const anteriores = await client.query(`
    SELECT profesor_id
    FROM profesores_clases
    WHERE clase_id = $1
  `, [claseId]);

  const afectados = [...new Set([
    ...anteriores.rows.map((p) => p.profesor_id),
    ...profesores,
  ])].sort((a, b) => a - b);

  if (afectados.length) {
    await client.query(`
      SELECT id
      FROM usuarios
      WHERE id = ANY($1::integer[])
      ORDER BY id
      FOR UPDATE
    `, [afectados]);
  }

  if (profesores.length) {
    const result = await client.query(`
      SELECT id
      FROM usuarios
      WHERE id = ANY($1::integer[])
        AND rol = 'docente'
        AND eliminado = FALSE
    `, [profesores]);

    if (result.rowCount !== profesores.length) {
      throw errorPeticion("Uno o más profesores no están disponibles");
    }
  }

  await client.query(`
    DELETE FROM profesores_clases
    WHERE clase_id = $1
  `, [claseId]);

  if (profesores.length) {
    await client.query(`
      INSERT INTO profesores_clases (profesor_id, clase_id)
      SELECT unnest($1::integer[]), $2
    `, [profesores, claseId]);
  }

  // Compatibilidad temporal con los módulos anteriores.
  if (afectados.length) {
    await client.query(`
      UPDATE usuarios u
      SET clase_id = (
        SELECT MIN(pc.clase_id)
        FROM profesores_clases pc
        JOIN clases c ON c.id = pc.clase_id
        WHERE pc.profesor_id = u.id
          AND c.eliminado = FALSE
          AND c.activo = TRUE
      )
      WHERE u.id = ANY($1::integer[])
    `, [afectados]);
  }
}

// LISTAR CLASES
export async function listarClases(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.nombre,
        c.capacidad_maxima,
        c.activo,
        c.created_at,

        (
          SELECT COUNT(*)::integer
          FROM alumnos a
          WHERE a.clase_id = c.id
        ) AS cantidad_alumnos,

        COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', u.id,
              'nombre', u.nombre,
              'apellido', u.apellido,
              'activo', u.activo
            )
            ORDER BY u.nombre
          ) FILTER (WHERE u.id IS NOT NULL),
          '[]'::jsonb
        ) AS profesores

      FROM clases c

      LEFT JOIN profesores_clases pc
        ON pc.clase_id = c.id

      LEFT JOIN usuarios u
        ON u.id = pc.profesor_id
        AND u.rol = 'docente'
        AND u.eliminado = FALSE

      WHERE c.eliminado = FALSE

      GROUP BY c.id
      ORDER BY c.nombre
    `);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
}

// CREAR CLASE
export async function crearClase(req, res) {
  try {
    const datos = validarDatos(req.body);

    const clase = await transaccion(async (client) => {
      const result = await client.query(`
        INSERT INTO clases (
          nombre,
          capacidad_maxima,
          activo,
          eliminado
        )
        VALUES ($1, $2, TRUE, FALSE)
        RETURNING *
      `, [datos.nombre, datos.capacidad]);

      const nueva = result.rows[0];

      await sincronizarProfesores(
        client,
        nueva.id,
        datos.profesores
      );

      return nueva;
    });

    res.status(201).json(clase);
  } catch (error) {
    responderError(res, error);
  }
}

// EDITAR CLASE
export async function editarClase(req, res) {
  try {
    const { id } = req.params;
    const datos = validarDatos(req.body);

    const clase = await transaccion(async (client) => {
      const actual = await client.query(`
        SELECT id
        FROM clases
        WHERE id = $1
          AND eliminado = FALSE
        FOR UPDATE
      `, [id]);

      if (!actual.rowCount) {
        throw errorPeticion("Clase no encontrada", 404);
      }

      const ocupacion = await client.query(`
        SELECT COUNT(*)::integer AS cantidad
        FROM alumnos
        WHERE clase_id = $1
      `, [id]);

      const cantidad = ocupacion.rows[0].cantidad;

      if (datos.capacidad < cantidad) {
        throw errorPeticion(
          `La capacidad no puede ser inferior a los ${cantidad} estudiantes asignados`,
          409
        );
      }

      const result = await client.query(`
        UPDATE clases
        SET nombre = $1,
            capacidad_maxima = $2
        WHERE id = $3
          AND eliminado = FALSE
        RETURNING *
      `, [datos.nombre, datos.capacidad, id]);

      if (req.body.profesor_ids !== undefined) {
        await sincronizarProfesores(
          client,
          id,
          datos.profesores
        );
      }

      return result.rows[0];
    });

    res.json(clase);
  } catch (error) {
    responderError(res, error);
  }
}

// ELIMINAR CLASE LOGICAMENTE
export async function eliminarClase(req, res) {
  try {
    const { id } = req.params;

    await transaccion(async (client) => {
      const result = await client.query(`
        UPDATE clases
        SET eliminado = TRUE,
            activo = FALSE,
            docente_id = NULL
        WHERE id = $1
          AND eliminado = FALSE
        RETURNING id
      `, [id]);

      if (!result.rowCount) {
        throw errorPeticion("Clase no encontrada", 404);
      }

      await sincronizarProfesores(client, id, []);

      // Los estudiantes no se eliminan.
      await client.query(`
        UPDATE alumnos
        SET clase_id = NULL
        WHERE clase_id = $1
      `, [id]);

      await client.query(`
        UPDATE usuarios
        SET clase_id = NULL
        WHERE clase_id = $1
      `, [id]);
    });

    res.json({
      message: "Clase eliminada correctamente",
    });
  } catch (error) {
    responderError(res, error);
  }
}

// ACTIVAR O DESACTIVAR CLASE
export async function toggleClase(req, res) {
  try {
    const clase = await transaccion(async (client) => {
      const result = await client.query(`
        UPDATE clases
        SET activo = NOT activo
        WHERE id = $1
          AND eliminado = FALSE
        RETURNING id, activo
      `, [req.params.id]);

      if (!result.rowCount) {
        throw errorPeticion("Clase no encontrada", 404);
      }

      await client.query(`
        UPDATE usuarios u
        SET clase_id = (
          SELECT MIN(pc.clase_id)
          FROM profesores_clases pc
          JOIN clases c ON c.id = pc.clase_id
          WHERE pc.profesor_id = u.id
            AND c.activo = TRUE
            AND c.eliminado = FALSE
        )
        WHERE u.id IN (
          SELECT profesor_id
          FROM profesores_clases
          WHERE clase_id = $1
        )
      `, [req.params.id]);

      return result.rows[0];
    });

    res.json({
      message: "Estado actualizado",
      activo: clase.activo,
    });
  } catch (error) {
    responderError(res, error);
  }
}

// DOCENTE: CONSULTAR TODAS SUS CLASES
export async function verMisClases(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.nombre,
        c.capacidad_maxima
      FROM profesores_clases pc
      JOIN clases c ON c.id = pc.clase_id
      WHERE pc.profesor_id = $1
        AND c.activo = TRUE
        AND c.eliminado = FALSE
      ORDER BY c.nombre
    `, [req.user.id]);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
}

// COMPATIBILIDAD CON EL ENDPOINT ANTERIOR
export async function verMiClase(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        c.id,
        c.nombre,
        c.capacidad_maxima
      FROM profesores_clases pc
      JOIN clases c ON c.id = pc.clase_id
      WHERE pc.profesor_id = $1
        AND c.activo = TRUE
        AND c.eliminado = FALSE
      ORDER BY c.id
      LIMIT 1
    `, [req.user.id]);

    if (!result.rowCount) {
      return res.status(404).json({
        error: "Docente sin clase asignada",
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    responderError(res, error);
  }
}
