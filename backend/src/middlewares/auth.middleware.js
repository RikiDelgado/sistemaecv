// backend/src/middlewares/auth.middleware.js
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

export default async function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (
    typeof header !== "string" ||
    !/^Bearer \S+$/.test(header)
  ) {
    return res.status(401).json({
      error: "Token no proporcionado o inválido",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(
      header.slice(7),
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );

    if (
      !decoded ||
      typeof decoded !== "object" ||
      !Number.isSafeInteger(decoded.id) ||
      decoded.id <= 0
    ) {
      return res.status(401).json({
        error: "Sesión inválida",
      });
    }

  } catch {
    return res.status(401).json({
      error: "Token inválido o expirado",
    });
  }

  try {
    const result = await pool.query(`
      SELECT
        id,
        nombre,
        rol,
        activo,
        eliminado,
        clase_id,
        cambiar_password
      FROM usuarios
      WHERE id = $1
    `, [decoded.id]);

    const usuario = result.rows[0];

    if (
      !usuario ||
      !usuario.activo ||
      usuario.eliminado
    ) {
      return res.status(401).json({
        error: "Usuario sin acceso",
      });
    }

    if (
      !["admin", "superadmin", "docente"].includes(
        usuario.rol
      )
    ) {
      return res.status(403).json({
        error: "Rol sin permisos",
      });
    }

    req.user = usuario;

    next();

  } catch {
    console.error("ERROR_VERIFICAR_SESION");

    res.status(500).json({
      error: "Error verificando sesión",
    });
  }
}