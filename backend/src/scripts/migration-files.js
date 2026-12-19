import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";

// Normalizar CRLF y BOM: un checkout Windows y uno Linux tienen el mismo hash.
export function normalizar(texto) {
  return texto.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
}
export function preparar(nombre, texto) {
  const normal = normalizar(texto);
  const checksum = createHash("sha256").update(normal).digest("hex");
  const sinComentariosIniciales = normal.replace(/^(?:\s*--[^\n]*\n)*/, "");
  const match = sinComentariosIniciales.match(/^\s*BEGIN;\s*([\s\S]*?)\s*COMMIT;\s*$/i);
  if (!match || /^\s*(?:BEGIN|COMMIT|ROLLBACK)\s*;/im.test(match[1])) {
    throw new Error(`Migración sin transacción externa única: ${nombre}`);
  }
  return { nombre, checksum, sql: match[1] };
}
export async function cargarMigraciones(directorio) {
  const nombres = (await readdir(directorio)).filter(n => /^\d{3}_[a-z0-9_]+\.sql$/.test(n)).sort();
  if (!nombres.length || nombres.some((n,i) => Number(n.slice(0,3)) !== i+1)) {
    throw new Error("Numeración de migraciones incompleta o duplicada");
  }
  return Promise.all(nombres.map(async nombre => preparar(nombre, await readFile(new URL(nombre, directorio), "utf8"))));
}

// Las cinco migraciones iniciales se aplicaron manualmente. No inventar un
// historial: comprobar columnas e índices antes de aceptar su línea base.
export const columnasLegado = {
  movimientos_financieros: ["id","edicion_id","alumno_id","usuario_id","tipo","concepto","monto","fecha","created_at"],
  ecv_notificaciones_lecturas: ["usuario_id","clave","notificacion_id","leida_en"],
  ecv_calendario_avisos: ["id","edicion_id","titulo","descripcion","fecha","hora","audiencia","creado_por","created_at"],
  ecv_auditoria: ["id","usuario_id","rol","modulo","accion","metodo","estado_http","fecha"],
  alumnos: ["autorizacion_version","autorizacion_fecha"],
};
export const indicesLegado = [
  "idx_movimientos_edicion","idx_movimientos_alumno","idx_ecv_calendario_edicion_fecha",
  "idx_ecv_auditoria_usuario","idx_ecv_auditoria_fecha",
];
