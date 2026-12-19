import { test } from "node:test";
import assert from "node:assert/strict";
import { preparar, cargarMigraciones } from "../src/scripts/migration-files.js";

test("los ocho archivos SQL se ordenan y tienen una sola transacción", async () => {
  const archivos = await cargarMigraciones(new URL("../src/sql/", import.meta.url));
  assert.deepEqual(archivos.map(m => m.nombre.slice(0,3)), ["001","002","003","004","005","006","007","008"]);
  assert.ok(archivos.every(m => /^[0-9a-f]{64}$/.test(m.checksum)));
});
test("hash estable entre plataformas y con BOM", () => {
  const contenido = "-- prueba\nBEGIN;\nSELECT 1;\nCOMMIT;\n";
  assert.equal(preparar("a",contenido).checksum, preparar("a","\uFEFF"+contenido.replaceAll("\n","\r\n")).checksum);
});
test("rechaza migración sin transacción o con COMMIT intermedio", () => {
  assert.throws(()=>preparar("a","SELECT 1;"));
  assert.throws(()=>preparar("a","BEGIN;\nCOMMIT;\nSELECT 1;\nCOMMIT;"));
});

test("el SQL de pgAdmin contiene las mismas huellas y cambios 006–008", async () => {
  const { readFile } = await import("node:fs/promises");
  const manual = await readFile(new URL("../../docs/ACTUALIZAR_ECV.sql", import.meta.url), "utf8");
  const migraciones = await cargarMigraciones(new URL("../src/sql/", import.meta.url));
  for (const m of migraciones) assert.ok(manual.includes(m.checksum), m.nombre);
  for (const m of migraciones.slice(5)) assert.ok(manual.includes(m.sql), m.nombre);
  assert.equal(manual.match(/^BEGIN;$/gm)?.length, 1);
  assert.equal(manual.match(/^COMMIT;$/gm)?.length, 1);
  assert.ok(manual.includes("current_database() <> 'ecv_db_6jk9'"));
});
