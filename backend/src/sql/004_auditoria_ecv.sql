BEGIN;

CREATE TABLE IF NOT EXISTS public.ecv_auditoria (
    id BIGSERIAL PRIMARY KEY,

    usuario_id INTEGER
        REFERENCES public.usuarios(id)
        ON DELETE SET NULL,

    rol VARCHAR(30) NOT NULL,

    modulo VARCHAR(40) NOT NULL,

    accion VARCHAR(40) NOT NULL,

    metodo VARCHAR(10),

    estado_http SMALLINT
        CHECK (estado_http BETWEEN 100 AND 599),

    fecha TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ecv_auditoria_usuario
    ON public.ecv_auditoria (usuario_id, id DESC);

CREATE INDEX IF NOT EXISTS idx_ecv_auditoria_fecha
    ON public.ecv_auditoria (fecha DESC);

COMMIT;