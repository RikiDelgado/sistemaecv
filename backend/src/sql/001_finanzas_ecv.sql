-- backend/sql/001_finanzas_ecv.sql
BEGIN;

CREATE TABLE IF NOT EXISTS movimientos_financieros (
    id SERIAL PRIMARY KEY,

    edicion_id INTEGER NOT NULL
        REFERENCES ediciones(id) ON DELETE RESTRICT,

    alumno_id INTEGER
        REFERENCES alumnos(id) ON DELETE RESTRICT,

    usuario_id INTEGER NOT NULL
        REFERENCES usuarios(id) ON DELETE RESTRICT,

    tipo VARCHAR(20) NOT NULL
        CHECK (
            tipo IN ('inscripcion', 'donacion', 'egreso')
        ),

    concepto VARCHAR(200) NOT NULL,

    monto NUMERIC(12,2) NOT NULL
        CHECK (monto > 0),

    fecha DATE NOT NULL DEFAULT CURRENT_DATE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        tipo <> 'inscripcion'
        OR alumno_id IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_movimientos_edicion
ON movimientos_financieros(edicion_id);

CREATE INDEX IF NOT EXISTS idx_movimientos_alumno
ON movimientos_financieros(alumno_id);

COMMIT;
