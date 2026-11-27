// backend/src/modules/iglesia/ministerio-infantil/ecv/routes/clases.routes.js

import express from "express";
import {crearClase,listarClases,editarClase,eliminarClase,toggleClase,verMiClase,verMisClases} from "../controllers/clases.controller.js";
import authMiddleware from "../../../../../middlewares/auth.middleware.js";
import roleMiddleware from "../../../../../middlewares/role.middleware.js";

const router = express.Router();

router.use(authMiddleware);
const administradores = roleMiddleware([
  "admin",
  "superadmin",
]);

const docentes = roleMiddleware(["docente"]);

// RUTAS PARA DOCENTES
router.get("/docente/mis-clases", docentes, verMisClases);
router.get("/docente/mi-clase", docentes, verMiClase);

// RUTAS ADMINISTRATIVAS
router.get("/", administradores, listarClases);
router.post("/", administradores, crearClase);
router.put("/:id", administradores, editarClase);
router.put("/:id/toggle", administradores, toggleClase);
router.delete("/:id", administradores, eliminarClase);

export default router;
