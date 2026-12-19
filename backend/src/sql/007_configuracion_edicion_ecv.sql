BEGIN;
ALTER TABLE public.ediciones
    ADD COLUMN IF NOT EXISTS costo_inscripcion NUMERIC(12,2)
        CHECK (costo_inscripcion >= 0);
COMMIT;
