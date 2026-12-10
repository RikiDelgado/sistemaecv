// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/alumnos.routes.js

import express from "express";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

import {
  inscribirAlumno,
  inscribirAlumnoManual,
  listarAlumnos,
  listarMisAlumnos,
  obtenerAlumno,
  moverAlumno,
  editarAlumno,
  eliminarAlumno,
} from "../controllers/alumnos.controller.js";

const router = express.Router();

const administradores = roleMiddleware([
  "admin",
  "superadmin",
]);

const docentes = roleMiddleware(["docente"]);

// INSCRIPCION PUBLICA POR QR
router.post("/", inscribirAlumno);

// TODAS LAS RUTAS SIGUIENTES REQUIEREN AUTENTICACION
router.use(authMiddleware);

// INSCRIPCION MANUAL DESDE ADMIN
router.post(
  "/manual",
  administradores,
  inscribirAlumnoManual
);

// DOCENTE: ESTUDIANTES DE SUS CLASES
router.get(
  "/docente/mis-alumnos",
  docentes,
  listarMisAlumnos
);

// LISTAR ESTUDIANTES SEGUN EL ROL
router.get(
  "/",
  roleMiddleware(["admin", "superadmin", "docente"]),
  (req, res) => {
    if (req.user.rol === "docente") {
      return listarMisAlumnos(req, res);
    }

    return listarAlumnos(req, res);
  }
);

// OBTENER ESTUDIANTE POR ID
router.get(
  "/:id",
  roleMiddleware(["admin", "superadmin", "docente"]),
  obtenerAlumno
);

// CAMBIAR ESTUDIANTE DE CLASE
router.put(
  "/:id/clase",
  administradores,
  moverAlumno
);

// EDITAR ESTUDIANTE
router.put(
  "/:id",
  administradores,
  editarAlumno
);

// ELIMINAR ESTUDIANTE
router.delete(
  "/:id",
  administradores,
  eliminarAlumno
);

export default router;
