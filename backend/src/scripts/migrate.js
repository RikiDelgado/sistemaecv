import pool from "../config/db.js";
import { cargarMigraciones, columnasLegado, indicesLegado } from "./migration-files.js";

const argumentos = process.argv.slice(2);
const modo = argumentos.includes("--apply") ? "apply" : argumentos.includes("--baseline-legacy") ? "baseline" : "status";
const esperado = argumentos.find(a => a.startsWith("--database="))?.slice(11);
const conocidos = argumentos.every(a => ["--status","--apply","--baseline-legacy"].includes(a) || a.startsWith("--database="));
const modos = argumentos.filter(a => ["--status","--apply","--baseline-legacy"].includes(a));
if (!conocidos || modos.length > 1 || (modo !== "status" && !esperado)) {
  console.error("Uso: npm run migrate -- --status | --baseline-legacy --database=NOMBRE | --apply --database=NOMBRE");
  process.exitCode = 1;
  await pool.end();
} else {
  let client;
  let bloqueo = false;
  try {
    const migraciones = await cargarMigraciones(new URL("../sql/", import.meta.url));
    client = await pool.connect();
    const db = (await client.query("SELECT current_database() AS nombre")).rows[0].nombre;
    console.log("Base conectada:", db);
    if (esperado && db !== esperado) throw new Error("Base distinta a la esperada; sin cambios");
    await client.query("SET search_path TO public");
    // Un ejecutor a la vez, incluso desde procesos distintos.
    if (modo !== "status") {
      await client.query("SELECT pg_advisory_lock($1::bigint)", [6192027006]);
      bloqueo = true;
    }
    const existe = (await client.query("SELECT to_regclass('public.ecv_migraciones') IS NOT NULL AS existe")).rows[0].existe;
    let registros = existe ? (await client.query("SELECT nombre, checksum FROM public.ecv_migraciones")).rows : [];
    let aplicadas = new Map(registros.map(r => [r.nombre, r.checksum]));
    for (const [nombre, checksum] of aplicadas) {
      const local = migraciones.find(m => m.nombre === nombre);
      if (!local || local.checksum !== checksum) throw new Error("Historial no coincide: " + nombre);
    }
    if (modo === "status") {
      for (const m of migraciones) console.log(aplicadas.has(m.nombre) ? "[OK]" : "[PENDIENTE]", m.nombre);
      if (!existe) console.log("No hay historial: las tablas existentes pueden haber sido creadas manualmente.");
    } else {
      await client.query("BEGIN");
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS public.ecv_migraciones (
            nombre TEXT PRIMARY KEY,
            checksum TEXT NOT NULL,
            aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
            origen TEXT NOT NULL CHECK (origen IN ('baseline', 'runner', 'pgadmin'))
          )
        `);
        if (modo === "baseline") {
          const columnas = (await client.query(`
            SELECT table_name,column_name FROM information_schema.columns
            WHERE table_schema='public'
          `)).rows;
          const existentes = new Set(columnas.map(r => r.table_name + "." + r.column_name));
          for (const [tabla, cols] of Object.entries(columnasLegado)) {
            for (const col of cols) if (!existentes.has(tabla+"."+col)) throw new Error("Legado incompleto: "+tabla+"."+col);
          }
          for (const indice of indicesLegado) {
            if (!(await client.query("SELECT to_regclass($1) IS NOT NULL AS existe", ["public."+indice])).rows[0].existe)
              throw new Error("Falta índice legado: "+indice);
          }
          for (const m of migraciones.slice(0,5)) {
            await client.query("INSERT INTO public.ecv_migraciones(nombre,checksum,origen) VALUES($1,$2,'baseline') ON CONFLICT(nombre) DO NOTHING", [m.nombre,m.checksum]);
          }
          console.log("Línea base 001-005 registrada. Se verificaron columnas e índices, no los datos ni todas las restricciones.");
        } else {
          // Todo el lote y sus registros se confirman juntos. Los archivos
          // conservan BEGIN/COMMIT para pgAdmin, pero el runner los retira.
          for (const m of migraciones) {
            if (aplicadas.has(m.nombre)) continue;
            await client.query(m.sql);
            await client.query("INSERT INTO public.ecv_migraciones(nombre,checksum,origen) VALUES($1,$2,'runner')", [m.nombre,m.checksum]);
            console.log("Preparada:", m.nombre);
          }
        }
        await client.query("COMMIT");
        console.log("Transacción confirmada.");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    }
  } catch (error) {
    // Mensajes propios y códigos SQL; nunca imprimir configuración o secretos.
    console.error("Migraciones detenidas:", error.code || error.message);
    process.exitCode = 1;
  } finally {
    if (client) {
      if (bloqueo) await client.query("SELECT pg_advisory_unlock($1::bigint)", [6192027006]).catch(()=>{});
      client.release();
    }
    await pool.end();
  }
}
