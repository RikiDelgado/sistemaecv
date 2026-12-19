-- ECV | Actualización de estabilidad 2027 (001-008)
-- Para Render: ecv_db_6jk9. Abrir en pgAdmin y ejecutar TODO el archivo.
-- No seleccionar partes. Hacer copia de seguridad antes. No contiene contraseñas.
-- Valida la línea base existente; no elimina registros. Ante error, ejecutar ROLLBACK.
-- Archivo de despliegue puntual: no modificar las migraciones ya registradas.
BEGIN;
SET LOCAL search_path TO public;
SELECT pg_advisory_xact_lock(6192027006::bigint);

DO $ecv$
BEGIN
    IF current_database() <> 'ecv_db_6jk9' THEN
        RAISE EXCEPTION 'Base equivocada. Debe ser ecv_db_6jk9';
    END IF;


    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='id') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='edicion_id') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.edicion_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='alumno_id') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.alumno_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='usuario_id') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.usuario_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='tipo') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.tipo';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='concepto') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.concepto';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='monto') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.monto';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='fecha') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.fecha';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='movimientos_financieros' AND column_name='created_at') THEN
        RAISE EXCEPTION 'Falta columna previa: movimientos_financieros.created_at';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_notificaciones_lecturas' AND column_name='usuario_id') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_notificaciones_lecturas.usuario_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_notificaciones_lecturas' AND column_name='clave') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_notificaciones_lecturas.clave';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_notificaciones_lecturas' AND column_name='notificacion_id') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_notificaciones_lecturas.notificacion_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_notificaciones_lecturas' AND column_name='leida_en') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_notificaciones_lecturas.leida_en';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='id') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='edicion_id') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.edicion_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='titulo') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.titulo';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='descripcion') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.descripcion';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='fecha') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.fecha';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='hora') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.hora';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='audiencia') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.audiencia';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='creado_por') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.creado_por';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_calendario_avisos' AND column_name='created_at') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_calendario_avisos.created_at';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='id') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='usuario_id') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.usuario_id';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='rol') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.rol';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='modulo') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.modulo';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='accion') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.accion';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='metodo') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.metodo';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='estado_http') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.estado_http';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='ecv_auditoria' AND column_name='fecha') THEN
        RAISE EXCEPTION 'Falta columna previa: ecv_auditoria.fecha';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='alumnos' AND column_name='autorizacion_version') THEN
        RAISE EXCEPTION 'Falta columna previa: alumnos.autorizacion_version';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='alumnos' AND column_name='autorizacion_fecha') THEN
        RAISE EXCEPTION 'Falta columna previa: alumnos.autorizacion_fecha';
    END IF;

    IF to_regclass('public.idx_movimientos_edicion') IS NULL THEN
        RAISE EXCEPTION 'Falta índice previo: idx_movimientos_edicion';
    END IF;

    IF to_regclass('public.idx_movimientos_alumno') IS NULL THEN
        RAISE EXCEPTION 'Falta índice previo: idx_movimientos_alumno';
    END IF;

    IF to_regclass('public.idx_ecv_calendario_edicion_fecha') IS NULL THEN
        RAISE EXCEPTION 'Falta índice previo: idx_ecv_calendario_edicion_fecha';
    END IF;

    IF to_regclass('public.idx_ecv_auditoria_usuario') IS NULL THEN
        RAISE EXCEPTION 'Falta índice previo: idx_ecv_auditoria_usuario';
    END IF;

    IF to_regclass('public.idx_ecv_auditoria_fecha') IS NULL THEN
        RAISE EXCEPTION 'Falta índice previo: idx_ecv_auditoria_fecha';
    END IF;

END;
$ecv$;

CREATE TABLE IF NOT EXISTS public.ecv_migraciones (
    nombre TEXT PRIMARY KEY,
    checksum TEXT NOT NULL,
    aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now(),
    origen TEXT NOT NULL CHECK (origen IN ('baseline', 'runner', 'pgadmin'))
);

DO $ecv$
BEGIN

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='001_finanzas_ecv.sql' AND checksum <> 'b610bf3aaec4fd9d500c5bd201f4d4cca5a067bbd03c68090afeb831b2402f88') THEN
        RAISE EXCEPTION 'Checksum distinto: 001_finanzas_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='002_notificaciones_ecv.sql' AND checksum <> '47f51c74b62a59a20f30db75221845c4434e71f3faca93a6926265f356ef5569') THEN
        RAISE EXCEPTION 'Checksum distinto: 002_notificaciones_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='003_calendario_ecv.sql' AND checksum <> '4787e70029a975a668f880e5640ea28f082a9f7b8d2b6d1b128b9d84b1f41580') THEN
        RAISE EXCEPTION 'Checksum distinto: 003_calendario_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='004_auditoria_ecv.sql' AND checksum <> '3dc5bc6aad40aae61da9d7271dbe68f89e9c93bfd5c0a884d0740493121de76f') THEN
        RAISE EXCEPTION 'Checksum distinto: 004_auditoria_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='005_autorizacion_inscripciones_ecv.sql' AND checksum <> '286545b2cdfbfa9365371810eadf894bd2bd2e4a1e15c57b03eceeaa058a8168') THEN
        RAISE EXCEPTION 'Checksum distinto: 005_autorizacion_inscripciones_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='006_sesiones_ecv.sql' AND checksum <> '66c0d092284b5e2a90539facf2083e811a814dc118fa5f03ef01982d0def85ba') THEN
        RAISE EXCEPTION 'Checksum distinto: 006_sesiones_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='007_configuracion_edicion_ecv.sql' AND checksum <> '4f9aca410dbf4fc182fbddf33ae9e8152b015fc1c3bc0922c5eb6936292401cb') THEN
        RAISE EXCEPTION 'Checksum distinto: 007_configuracion_edicion_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre='008_auditoria_lecturas_ecv.sql' AND checksum <> '4aba5b35a776d18518cbf9a290553abb4b8dc393789814f91ff5c7c121712e76') THEN
        RAISE EXCEPTION 'Checksum distinto: 008_auditoria_lecturas_ecv.sql';
    END IF;

    IF EXISTS (SELECT 1 FROM public.ecv_migraciones WHERE nombre NOT IN ('001_finanzas_ecv.sql', '002_notificaciones_ecv.sql', '003_calendario_ecv.sql', '004_auditoria_ecv.sql', '005_autorizacion_inscripciones_ecv.sql', '006_sesiones_ecv.sql', '007_configuracion_edicion_ecv.sql', '008_auditoria_lecturas_ecv.sql')) THEN
        RAISE EXCEPTION 'La base tiene otras migraciones. No ejecutar este archivo antiguo.';
    END IF;
END;
$ecv$;

-- 006_sesiones_ecv.sql
ALTER TABLE public.usuarios
    ADD COLUMN IF NOT EXISTS sesion_version BIGINT NOT NULL DEFAULT 0;

-- 007_configuracion_edicion_ecv.sql
ALTER TABLE public.ediciones
    ADD COLUMN IF NOT EXISTS costo_inscripcion NUMERIC(12,2)
        CHECK (costo_inscripcion >= 0);

-- 008_auditoria_lecturas_ecv.sql
ALTER TABLE public.ecv_auditoria
    ADD COLUMN IF NOT EXISTS aviso_id INTEGER,
    ADD COLUMN IF NOT EXISTS archivada_en TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cantidad INTEGER;
ALTER TABLE public.ecv_notificaciones_lecturas
    ADD COLUMN IF NOT EXISTS origen_lectura VARCHAR(20);
CREATE INDEX IF NOT EXISTS idx_ecv_auditoria_activa
    ON public.ecv_auditoria(id DESC) WHERE archivada_en IS NULL;
CREATE INDEX IF NOT EXISTS idx_ecv_lecturas_aviso
    ON public.ecv_notificaciones_lecturas(clave, notificacion_id);

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('001_finanzas_ecv.sql', 'b610bf3aaec4fd9d500c5bd201f4d4cca5a067bbd03c68090afeb831b2402f88', 'baseline')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('002_notificaciones_ecv.sql', '47f51c74b62a59a20f30db75221845c4434e71f3faca93a6926265f356ef5569', 'baseline')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('003_calendario_ecv.sql', '4787e70029a975a668f880e5640ea28f082a9f7b8d2b6d1b128b9d84b1f41580', 'baseline')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('004_auditoria_ecv.sql', '3dc5bc6aad40aae61da9d7271dbe68f89e9c93bfd5c0a884d0740493121de76f', 'baseline')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('005_autorizacion_inscripciones_ecv.sql', '286545b2cdfbfa9365371810eadf894bd2bd2e4a1e15c57b03eceeaa058a8168', 'baseline')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('006_sesiones_ecv.sql', '66c0d092284b5e2a90539facf2083e811a814dc118fa5f03ef01982d0def85ba', 'pgadmin')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('007_configuracion_edicion_ecv.sql', '4f9aca410dbf4fc182fbddf33ae9e8152b015fc1c3bc0922c5eb6936292401cb', 'pgadmin')
ON CONFLICT (nombre) DO NOTHING;

INSERT INTO public.ecv_migraciones(nombre, checksum, origen)
VALUES ('008_auditoria_lecturas_ecv.sql', '4aba5b35a776d18518cbf9a290553abb4b8dc393789814f91ff5c7c121712e76', 'pgadmin')
ON CONFLICT (nombre) DO NOTHING;

COMMIT;

SELECT nombre, origen, aplicada_en FROM public.ecv_migraciones ORDER BY nombre;
