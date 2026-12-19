BEGIN;

CREATE TABLE IF NOT EXISTS public.ecv_calendario_avisos (
    id SERIAL PRIMARY KEY,

    edicion_id INTEGER NOT NULL
        REFERENCES public.ediciones(id)
        ON DELETE CASCADE,

    titulo VARCHAR(150) NOT NULL,

    descripcion VARCHAR(1000) NOT NULL DEFAULT '',

    fecha DATE NOT NULL,

    hora TIME,

    audiencia VARCHAR(30) NOT NULL
        CHECK (
            audiencia IN (
                'todos',
                'administradores',
                'docentes'
            )
        ),

    creado_por INTEGER
        REFERENCES public.usuarios(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ecv_calendario_edicion_fecha
    ON public.ecv_calendario_avisos (edicion_id, fecha);

COMMIT;