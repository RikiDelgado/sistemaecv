BEGIN;

CREATE TABLE IF NOT EXISTS public.ecv_notificaciones_lecturas (
    usuario_id INTEGER NOT NULL,
    clave TEXT NOT NULL,
    notificacion_id TEXT NOT NULL,
    leida_en TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_ecv_notificaciones_lecturas
        PRIMARY KEY (usuario_id, clave),

    CONSTRAINT fk_ecv_notificaciones_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES public.usuarios(id)
        ON DELETE CASCADE
);

COMMIT;