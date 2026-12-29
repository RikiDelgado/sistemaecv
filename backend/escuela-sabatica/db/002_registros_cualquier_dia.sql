-- Las lecciones programadas siguen siendo sabatinas; las tomas extraordinarias
-- pueden registrarse en cualquier fecha. No modifica registros existentes.
ALTER TABLE es.meetings DROP CONSTRAINT IF EXISTS meetings_date_check;
