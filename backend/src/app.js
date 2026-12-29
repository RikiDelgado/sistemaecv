// backend/src/app.js

import "dotenv/config";
import express from "express";
import { mountNexor } from "./modules/nexor/bridge.js";
import cors from "cors";
import { rateLimit } from "express-rate-limit";

import pool from "./config/db.js";

// Autenticación global
import authRoutes from "./modules/auth/routes/auth.routes.js";

// Módulos ECV
import alumnosRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/alumnos.routes.js";
import edicionesRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/ediciones.routes.js";
import clasesRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/clases.routes.js";
import usuarioRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/usuario.routes.js";
import asistenciasAdminRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/asistenciasAdmin.routes.js";
import finanzasRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/finanzas.routes.js";
import perfilRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/perfil.routes.js";
import notificacionesRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/notificaciones.routes.js";
import administradoresRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/administradores.routes.js";

import auditoriaRoutes from "./modules/iglesia/ministerio-infantil/ecv/routes/auditoria.routes.js";

// Middlewares
import { errorMiddleware } from "./middlewares/error.middleware.js";
import auditoriaMiddleware from "./middlewares/auditoria.middleware.js";

import escuelaSabaticaRoutes from "../escuela-sabatica/router.mjs";

const app = express();

// Módulo autónomo: una base y sesión separadas.
app.use("/escuela-sabatica/api", escuelaSabaticaRoutes);

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

mountNexor(app);

app.use(express.json());

const allowedOrigins = [
  "http://localhost:3000",
  "https://sistemaecv.vercel.app",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("No permitido por CORS"));
    },
    credentials: true,
  })
);

// Límite de intentos de inicio de sesión
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Demasiados intentos",
});

app.use("/auth/login", loginLimiter);

// Autenticación
app.use(auditoriaMiddleware);
app.use("/auth", authRoutes);

// Rutas ECV
const ecv = "/ministerio-infantil/ecv";

// Limitar solicitudes de inscripción pública por IP.
const inscripcionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Demasiadas solicitudes. Intentá nuevamente más tarde.",
  },
});

app.post(`${ecv}/alumnos`, inscripcionLimiter);

app.use(
  `${ecv}/alumnos`,
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  },
  alumnosRoutes
);
app.use(`${ecv}/clases`, clasesRoutes);
app.use(`${ecv}/usuarios`, usuarioRoutes);
app.use(`${ecv}/admin/asistencias`, asistenciasAdminRoutes);
app.use(`${ecv}/ediciones`, edicionesRoutes);
app.use(`${ecv}/finanzas`, finanzasRoutes);
app.use(`${ecv}/perfil`, perfilRoutes);
app.use(`${ecv}/notificaciones`, notificacionesRoutes);
app.use(`${ecv}/administradores`, administradoresRoutes);
app.use(`${ecv}/auditoria`, auditoriaRoutes);

// Comprobar conexión
app.get("/", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      mensaje: "Servidor funcionando",
      database: "Conectada",
    });
  } catch (error) {
    console.error("Error de conexión:", error.code || "SIN_CODIGO");

    res.status(500).json({
      error: "Error de conexión",
    });
  }
});

// Manejo global de errores
app.use(errorMiddleware);

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en puerto ${PORT}`);
});
