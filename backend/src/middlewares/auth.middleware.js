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
      decoded.id <= 0 ||
      typeof decoded.sv !== "string" ||
      !/^\d{1,19}$/.test(decoded.sv)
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
        apellido,
        rol,
        sesion_version::text AS sesion_version,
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

    if (usuario.sesion_version !== decoded.sv) {
      return res.status(401).json({
        codigo: "SESION_REVOCADA",
        error: "Tu sesión se cerró porque hubo un nuevo inicio de sesión o un cambio de seguridad.",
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