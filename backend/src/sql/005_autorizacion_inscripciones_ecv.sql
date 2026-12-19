BEGIN;

ALTER TABLE public.alumnos
    ADD COLUMN IF NOT EXISTS autorizacion_version TEXT,
    ADD COLUMN IF NOT EXISTS autorizacion_fecha TIMESTAMPTZ;

COMMIT;
