// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/asistenciasAdmin.routes.js

import express from "express";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware(["admin", "superadmin", "docente"]));

const administradores = roleMiddleware(["admin", "superadmin"]);

const estadosValidos = new Set([
  "presente",
  "tarde",
  "ausente",
]);

function errorPeticion(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

function validarId(valor) {
  const id = Number(valor);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw errorPeticion("Identificador inválido");
  }

  return id;
}

function validarFecha(valor) {
  if (typeof valor !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    throw errorPeticion("Fecha inválida");
  }

  const fecha = new Date(`${valor}T00:00:00Z`);

  if (
    Number.isNaN(fecha.getTime()) ||
    fecha.toISOString().slice(0, 10) !== valor
  ) {
    throw errorPeticion("Fecha inválida");
  }

  return valor;
}

function esDocente(req) {
  return req.user.rol === "docente";
}

function responderError(res, error) {
  if (error.status) {
    return res.status(error.status).json({
      error: error.message,
    });
  }

  if (error.code === "23505") {
    return res.status(409).json({
      error: "El registro ya existe",
    });
  }

  if (error.code === "23503") {
    return res.status(409).json({
      error: "Existen registros relacionados",
    });
  }

  console.error(JSON.stringify({
    operacion: "GESTION_ASISTENCIAS",
    evento: "ERROR_INTERNO",
    codigo: error.code || "DESCONOCIDO",
  }));

  return res.status(500).json({
    error: "Error al gestionar asistencias",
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

// VERIFICAR ACCESO A UNA CLASE
async function verificarClase(client, req, claseId) {
  const result = await client.query(`
    SELECT c.id
    FROM clases c
    WHERE c.id = $1
      AND c.activo = TRUE
      AND c.eliminado = FALSE
      AND (
        $2::boolean = FALSE
        OR EXISTS (
          SELECT 1
          FROM profesores_clases pc
          WHERE pc.clase_id = c.id
            AND pc.profesor_id = $3
        )
      )
    FOR UPDATE OF c
  `, [claseId, esDocente(req), req.user.id]);

  if (!result.rowCount) {
    throw errorPeticion(
      "Clase no disponible o sin permisos",
      403
    );
  }
}

// VERIFICAR ACCESO A UN DIA
async function verificarDia(client, req, diaId, bloquear = false) {
  const result = await client.query(`
    SELECT d.*
    FROM dias_asistencia d
    JOIN clases c ON c.id = d.clase_id
    WHERE d.id = $1
      AND (
        $2::boolean = FALSE
        OR (
          c.activo = TRUE
          AND c.eliminado = FALSE
          AND EXISTS (
            SELECT 1
            FROM profesores_clases pc
            WHERE pc.clase_id = d.clase_id
              AND pc.profesor_id = $3
          )
        )
      )
    ${bloquear ? "FOR UPDATE OF d" : ""}
  `, [diaId, esDocente(req), req.user.id]);

  if (!result.rowCount) {
    throw errorPeticion(
      "Asistencia no encontrada o sin permisos",
      404
    );
  }

  return result.rows[0];
}

// CREAR DIA DE ASISTENCIA
router.post("/dias", async (req, res) => {
  try {
    const claseId = validarId(req.body.clase_id);
    const fecha = validarFecha(req.body.fecha);

    const titulo =
      String(req.body.titulo || "Día de asistencia")
        .trim() || "Día de asistencia";

    const resultado = await transaccion(async (client) => {
      await verificarClase(client, req, claseId);

      const existente = await client.query(`
        SELECT *
        FROM dias_asistencia
        WHERE clase_id = $1
          AND fecha = $2
        ORDER BY id
        LIMIT 1
      `, [claseId, fecha]);

      // Evitar duplicados al abrir nuevamente el modal.
      if (existente.rowCount) {
        return {
          dia: existente.rows[0],
          creado: false,
        };
      }

      const result = await client.query(`
        INSERT INTO dias_asistencia (
          titulo,
          fecha,
          clase_id,
          profesor_id
        )
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `, [titulo, fecha, claseId, req.user.id]);

      const dia = result.rows[0];

      await client.query(`
        INSERT INTO asistencias_detalle (
          dia_id,
          alumno_id,
          estado
        )
        SELECT $1, id, 'ausente'
        FROM alumnos
        WHERE clase_id = $2
        ON CONFLICT (dia_id, alumno_id) DO NOTHING
      `, [dia.id, claseId]);

      return { dia, creado: true };
    });

    res.status(resultado.creado ? 201 : 200)
      .json(resultado.dia);

  } catch (error) {
    responderError(res, error);
  }
});

// LISTAR DIAS Y METRICAS SEGUN PERMISOS
router.get("/dias", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        d.*,
        c.nombre AS clase_nombre,
        COUNT(ad.id) FILTER (
          WHERE ad.estado = 'presente'
        )::integer AS presentes,
        COUNT(ad.id) FILTER (
          WHERE ad.estado = 'tarde'
        )::integer AS tardes,
        COUNT(ad.id) FILTER (
          WHERE ad.estado = 'ausente'
        )::integer AS ausentes
      FROM dias_asistencia d
      JOIN clases c ON c.id = d.clase_id
      LEFT JOIN asistencias_detalle ad
        ON ad.dia_id = d.id
      WHERE (
        $1::boolean = FALSE
        OR (
          c.activo = TRUE
          AND c.eliminado = FALSE
          AND EXISTS (
            SELECT 1
            FROM profesores_clases pc
            WHERE pc.clase_id = d.clase_id
              AND pc.profesor_id = $2
          )
        )
      )
      GROUP BY d.id, c.nombre
      ORDER BY d.fecha DESC, d.id DESC
    `, [esDocente(req), req.user.id]);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
});

// OBTENER DETALLE DE UN DIA
router.get("/dias/:id", async (req, res) => {
  try {
    const id = validarId(req.params.id);

    const detalle = await transaccion(async (client) => {
      await verificarDia(client, req, id);

      const result = await client.query(`
        SELECT
          ad.id,
          ad.estado,
          a.id AS alumno_id,
          a.nombre,
          a.apellido
        FROM asistencias_detalle ad
        JOIN alumnos a ON a.id = ad.alumno_id
        WHERE ad.dia_id = $1
        ORDER BY a.apellido, a.nombre
      `, [id]);

      return result.rows;
    });

    res.json(detalle);
  } catch (error) {
    responderError(res, error);
  }
});

// GUARDAR ASISTENCIA COMPLETA
router.post("/tomar", async (req, res) => {
  try {
    const diaId = validarId(req.body.dia_id);
    const { asistencias } = req.body;

    if (!Array.isArray(asistencias)) {
      throw errorPeticion("Asistencias inválidas");
    }

    const registros = asistencias.map((item) => {
      if (!item || !estadosValidos.has(item.estado)) {
        throw errorPeticion("Estado de asistencia inválido");
      }

      return {
        id: validarId(item.id),
        estado: item.estado,
      };
    });

    const ids = registros.map((item) => item.id);

    if (new Set(ids).size !== ids.length) {
      throw errorPeticion("Existen registros duplicados");
    }

    await transaccion(async (client) => {
      await verificarDia(client, req, diaId, true);

      for (const item of registros) {
        const result = await client.query(`
          UPDATE asistencias_detalle
          SET estado = $1
          WHERE id = $2
            AND dia_id = $3
          RETURNING id
        `, [item.estado, item.id, diaId]);

        if (!result.rowCount) {
          throw errorPeticion(
            "El registro no pertenece a esta asistencia",
            400
          );
        }
      }
    });

    res.json({
      mensaje: "Asistencia guardada correctamente",
    });

  } catch (error) {
    responderError(res, error);
  }
});

// ELIMINAR DIA: SOLO ADMINISTRADORES
router.delete("/dias/:id", administradores, async (req, res) => {
  try {
    const id = validarId(req.params.id);

    const result = await pool.query(`
      DELETE FROM dias_asistencia
      WHERE id = $1
      RETURNING id
    `, [id]);

    if (!result.rowCount) {
      throw errorPeticion("Asistencia no encontrada", 404);
    }

    res.json({
      mensaje: "Día eliminado correctamente",
    });
  } catch (error) {
    responderError(res, error);
  }
});

// BUSCAR ESTUDIANTES SEGUN PERMISOS
router.get("/buscar-alumno", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();

    if (q.length < 2) {
      return res.json([]);
    }

    const result = await pool.query(`
      SELECT
        a.id,
        a.nombre,
        a.apellido,
        COUNT(ad.id) FILTER (
          WHERE ad.estado = 'presente'
        )::integer AS presentes,
        COUNT(ad.id) FILTER (
          WHERE ad.estado = 'tarde'
        )::integer AS tardes,
        COUNT(ad.id) FILTER (
          WHERE ad.estado = 'ausente'
        )::integer AS ausentes
      FROM alumnos a
      LEFT JOIN asistencias_detalle ad
        ON ad.alumno_id = a.id
        AND (
          $2::boolean = FALSE
          OR EXISTS (
            SELECT 1
            FROM dias_asistencia d
            JOIN profesores_clases pc
              ON pc.clase_id = d.clase_id
            JOIN clases c ON c.id = d.clase_id
            WHERE d.id = ad.dia_id
              AND pc.profesor_id = $3
              AND c.activo = TRUE
              AND c.eliminado = FALSE
          )
        )
      WHERE CONCAT_WS(' ', a.nombre, a.apellido)
        ILIKE $1
        AND (
          $2::boolean = FALSE
          OR EXISTS (
            SELECT 1
            FROM profesores_clases pc
            JOIN clases c ON c.id = pc.clase_id
            WHERE pc.clase_id = a.clase_id
              AND pc.profesor_id = $3
              AND c.activo = TRUE
              AND c.eliminado = FALSE
          )
        )
      GROUP BY a.id
      ORDER BY a.apellido, a.nombre
      LIMIT 10
    `, [`%${q}%`, esDocente(req), req.user.id]);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
});

// HISTORIAL DE ASISTENCIA DE UN ESTUDIANTE
router.get("/alumno/:id", async (req, res) => {
  try {
    const id = validarId(req.params.id);

    const result = await pool.query(`
      SELECT
        d.fecha,
        c.nombre AS clase,
        ad.estado
      FROM asistencias_detalle ad
      JOIN dias_asistencia d ON d.id = ad.dia_id
      JOIN clases c ON c.id = d.clase_id
      WHERE ad.alumno_id = $1
        AND (
          $2::boolean = FALSE
          OR (
            c.activo = TRUE
            AND c.eliminado = FALSE
            AND EXISTS (
              SELECT 1
              FROM profesores_clases pc
              WHERE pc.clase_id = d.clase_id
                AND pc.profesor_id = $3
            )
          )
        )
      ORDER BY d.fecha DESC
    `, [id, esDocente(req), req.user.id]);

    res.json(result.rows);
  } catch (error) {
    responderError(res, error);
  }
});

export default router;