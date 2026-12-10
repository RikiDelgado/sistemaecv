// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/notificaciones.routes.js

import express from "express";
import pool from "../../../../../config/db.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware(["admin", "superadmin", "docente"]));

router.get("/", async (req, res) => {
  try {
    const notificaciones = [];

    const esAdmin = ["admin", "superadmin"].includes(
      req.user.rol
    );

    const edicion = await pool.query(`
      SELECT id, nombre, inscripciones_abiertas
      FROM ediciones
      WHERE activa = TRUE
      ORDER BY anio DESC, id DESC
      LIMIT 1
    `);

    if (edicion.rowCount > 0) {
      const actual = edicion.rows[0];

      notificaciones.push({
        id: "edicion",
        titulo: "Edición activa",
        mensaje: actual.nombre,
        tipo: "info",
        ruta: "/ministerio-infantil/ecv/dashboard/perfil",
      });

      if (esAdmin) {
        notificaciones.push({
          id: "inscripciones",
          titulo: actual.inscripciones_abiertas
            ? "Inscripciones abiertas"
            : "Inscripciones cerradas",
          mensaje: actual.inscripciones_abiertas
            ? "El formulario público está habilitado."
            : "El formulario público está deshabilitado.",
          tipo: actual.inscripciones_abiertas
            ? "success"
            : "warning",
          ruta: "/ministerio-infantil/ecv/dashboard/perfil",
        });
      }
    } else if (esAdmin) {
      notificaciones.push({
        id: "sin-edicion",
        titulo: "No hay una edición activa",
        mensaje: "Revisá la configuración de la ECV.",
        tipo: "warning",
        ruta: "/ministerio-infantil/ecv/dashboard/perfil",
      });
    }

    if (esAdmin) {
      const alumnos = await pool.query(`
        SELECT COUNT(*)::integer AS cantidad
        FROM alumnos
        WHERE clase_id IS NULL
      `);

      const cantidad = alumnos.rows[0].cantidad;

      if (cantidad > 0) {
        notificaciones.push({
          id: "alumnos-sin-clase",
          titulo: "Estudiantes sin asignar",
          mensaje: `Hay ${cantidad} estudiantes sin clase asignada.`,
          tipo: "warning",
          ruta: "/ministerio-infantil/ecv/dashboard/alumnos",
        });
      }
    }

    if (req.user.rol === "docente") {
      const clases = await pool.query(`
        SELECT COUNT(*)::integer AS cantidad
        FROM profesores_clases pc
        JOIN clases c ON c.id = pc.clase_id
        WHERE pc.profesor_id = $1
          AND c.activo = TRUE
          AND c.eliminado = FALSE
      `, [req.user.id]);

      const cantidad = clases.rows[0].cantidad;

      notificaciones.push({
        id: "mis-clases",
        titulo: "Mis clases",
        mensaje: cantidad > 0
          ? `Tenés ${cantidad} clases asignadas.`
          : "Todavía no tenés clases asignadas.",
        tipo: cantidad > 0 ? "info" : "warning",
        ruta: "/ministerio-infantil/ecv/dashboard/alumnos",
      });
    }

    res.set("Cache-Control", "no-store");
    res.json(notificaciones);

  } catch {
    console.error("ERROR_CONSULTAR_NOTIFICACIONES");

    res.status(500).json({
      error: "No se pudieron consultar las notificaciones",
    });
  }
});

export default router;