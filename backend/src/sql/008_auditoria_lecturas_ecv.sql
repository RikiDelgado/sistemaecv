BEGIN;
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
COMMIT;
