// backend/src/middlewares/error.middleware.js
export const errorMiddleware = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const codigo = Number(err.status || err.statusCode);

  const status =
    Number.isInteger(codigo) &&
    codigo >= 400 &&
    codigo <= 599
      ? codigo
      : 500;

  console.error({
    evento: "ERROR_HTTP",
    estado: status,
    codigo: err.code || "SIN_CODIGO",
  });

  res.status(status).json({
    error:
      status >= 500
        ? "Error interno del servidor"
        : "No se pudo procesar la solicitud",
  });
};