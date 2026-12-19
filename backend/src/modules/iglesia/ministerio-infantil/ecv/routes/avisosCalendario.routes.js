import express from "express";
import pool from "../../../../../config/db.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

const administradores = roleMiddleware([
  "admin",
  "superadmin",
]);

function esFechaValida(fecha) {
  if (
    typeof fecha !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
  ) {
    return false;
  }

  const fechaUTC = new Date(`${fecha}T00:00:00Z`);

  return (
    !Number.isNaN(fechaUTC.getTime()) &&
    fechaUTC.toISOString().slice(0, 10) === fecha
  );
}

// LISTAR AVISOS DE LA EDICIÓN ACTIVA
router.get("/", async (req, res) => {
  try {
    const esAdmin = ["admin", "superadmin"].includes(
      req.user.rol
    );

    const resultado = await pool.query(`
      SELECT
        id,
        titulo,
        descripcion,
        TO_CHAR(fecha, 'YYYY-MM-DD') AS fecha,
        TO_CHAR(hora, 'HH24:MI') AS hora,
        audiencia,
        created_at,
        (creado_por = $2::integer) IS TRUE AS es_autor,
        (
          creado_por IS DISTINCT FROM $2::integer
          AND (audiencia = 'todos' OR
            ($1::boolean AND audiencia = 'administradores') OR
            (NOT $1::boolean AND audiencia = 'docentes'))
        ) AS es_destinatario,
        (SELECT leida_en FROM ecv_notificaciones_lecturas l
          WHERE l.usuario_id = $2::integer
            AND l.clave = 'calendario:' || ecv_calendario_avisos.id::text
            AND l.notificacion_id = l.clave) AS leida_en
      FROM ecv_calendario_avisos
      WHERE edicion_id = (
        SELECT id
        FROM ediciones
        WHERE activa = TRUE
        ORDER BY anio DESC, id DESC
        LIMIT 1
      )
      AND (
        $1::boolean = TRUE
        OR audiencia IN ('todos', 'docentes')
      )
      ORDER BY fecha, hora NULLS FIRST, id
    `, [esAdmin, req.user.id]);

    res.set("Cache-Control", "no-store");
    res.json(resultado.rows);

  } catch (error) {
    console.error("ERROR_LISTAR_AVISOS", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudieron consultar los avisos",
    });
  }
});

// Lecturas verificadas por cuenta: no registra pulsaciones ni contenido privado.
router.get("/:id/lecturas", roleMiddleware(["superadmin"]), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
      return res.status(400).json({ error: "Identificador inválido" });
    }
    const aviso = await pool.query(
      `SELECT id, titulo, audiencia, creado_por
       FROM ecv_calendario_avisos WHERE id = $1 AND edicion_id = (
         SELECT id FROM ediciones WHERE activa = TRUE ORDER BY anio DESC, id DESC LIMIT 1
       )`, [id]
    );
    if (!aviso.rowCount) return res.status(404).json({ error: "Aviso no encontrado" });
    const resultado = await pool.query(`
      WITH personas AS (
        SELECT u.id, u.nombre, u.apellido, u.rol,
          (u.activo IS TRUE AND u.eliminado IS FALSE AND (
            $2 = 'todos' OR ($2 = 'administradores' AND u.rol IN ('admin','superadmin'))
            OR ($2 = 'docentes' AND u.rol = 'docente')
          ) AND u.rol IN ('admin','superadmin','docente')) AS destinatario_actual,
          l.leida_en, l.origen_lectura
        FROM usuarios u
        LEFT JOIN ecv_notificaciones_lecturas l
          ON l.usuario_id = u.id AND l.clave = 'calendario:' || $1::integer::text
             AND l.notificacion_id = l.clave
        WHERE u.id IS DISTINCT FROM $3::integer
      )
      SELECT * FROM personas
      WHERE destinatario_actual OR leida_en IS NOT NULL
      ORDER BY leida_en DESC NULLS LAST, nombre, apellido, id
    `, [id, aviso.rows[0].audiencia, aviso.rows[0].creado_por]);
    res.set("Cache-Control", "no-store");
    res.json({ titulo: aviso.rows[0].titulo, personas: resultado.rows });
  } catch (error) {
    console.error("ERROR_CONSULTAR_LECTURAS", error?.code || "ERROR_INTERNO");
    res.status(500).json({ error: "No se pudieron consultar las lecturas" });
  }
});

// CREAR AVISO ADMINISTRATIVO
router.post("/", administradores, async (req, res) => {
  try {
    const {
      titulo,
      descripcion = "",
      fecha,
      hora = null,
      audiencia = "todos",
    } = req.body ?? {};

    if (
      typeof titulo !== "string" ||
      !titulo.trim() ||
      titulo.trim().length > 150 ||
      typeof descripcion !== "string" ||
      descripcion.length > 1000
    ) {
      return res.status(400).json({
        error: "Título o descripción inválidos",
      });
    }

    if (!esFechaValida(fecha)) {
      return res.status(400).json({
        error: "Fecha inválida",
      });
    }

    if (
      hora !== null &&
      hora !== "" &&
      (
        typeof hora !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(hora)
      )
    ) {
      return res.status(400).json({
        error: "Horario inválido",
      });
    }

    if (
      !["todos", "administradores", "docentes"]
        .includes(audiencia)
    ) {
      return res.status(400).json({
        error: "Destinatarios inválidos",
      });
    }

    const resultado = await pool.query(`
      INSERT INTO ecv_calendario_avisos (
        edicion_id,
        titulo,
        descripcion,
        fecha,
        hora,
        audiencia,
        creado_por
      )
      SELECT
        id,
        $1,
        $2,
        $3::date,
        $4::time,
        $5,
        $6
      FROM ediciones
      WHERE activa = TRUE
      ORDER BY anio DESC, id DESC
      LIMIT 1
      RETURNING id
    `, [
      titulo.trim(),
      descripcion.trim(),
      fecha,
      hora || null,
      audiencia,
      req.user.id,
    ]);

    if (!resultado.rowCount) {
      return res.status(409).json({
        error: "No hay una edición activa",
      });
    }

    res.status(201).json({
      mensaje: "Aviso publicado correctamente",
      id: resultado.rows[0].id,
    });

  } catch (error) {
    console.error("ERROR_CREAR_AVISO", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudo publicar el aviso",
    });
  }
});

// ELIMINAR AVISO ADMINISTRATIVO
router.delete("/:id", administradores, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      id > 2147483647
    ) {
      return res.status(400).json({
        error: "Identificador inválido",
      });
    }

    const resultado = await pool.query(`
      DELETE FROM ecv_calendario_avisos
      WHERE id = $1
        AND edicion_id = (
          SELECT id
          FROM ediciones
          WHERE activa = TRUE
          ORDER BY anio DESC, id DESC
          LIMIT 1
        )
      RETURNING id
    `, [id]);

    if (!resultado.rowCount) {
      return res.status(404).json({
        error: "Aviso no encontrado",
      });
    }

    res.json({
      mensaje: "Aviso eliminado correctamente",
    });

  } catch (error) {
    console.error("ERROR_ELIMINAR_AVISO", {
      codigo: error?.code || "ERROR_INTERNO",
    });

    res.status(500).json({
      error: "No se pudo eliminar el aviso",
    });
  }
});

export default router;