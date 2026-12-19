# Plan de pruebas · ECV 2027

Usar cuentas de prueba autorizadas y registros ficticios, preferentemente en una base local separada. No usar datos identificables de niños. Mantener las inscripciones de producción cerradas durante la validación. Anotar aprobado/fallido y evidencia sin credenciales.

| ID | Caso | Resultado esperado |
| --- | --- | --- |
| P01 | Build frontend y sintaxis backend | Sin errores; ruta dashboard/configuracion incluida |
| P02 | SQL de actualización en base correcta | 001–008 registrados; columnas nuevas; sin pérdida de registros |
| P03 | Reejecutar runner `--apply` | Sin cambios de esquema pendientes; no duplica registros |
| P04 | Runner con `--database` incorrecta | Se detiene sin cambios |
| P05 | Superadmin entra en cada módulo, incluidos formularios, modales y tablas | Tema oscuro legible; botones de estado distinguibles |
| P06 | Admin y docente | Tema habitual y permisos existentes |
| P07 | Login misma cuenta en navegador A y B separados (incógnito u otro dispositivo) | B vigente; A vuelve a login al consultar o en ~15 s estando activo |
| P08 | Logout de token anterior o expirado | No revoca token nuevo |
| P09 | Cambio/restablecimiento de contraseña o desactivación de cuenta | JWT anterior no válido |
| P10 | `limpiar` en consola | Pantalla vacía; `historial` recupera registros |
| P11 | `archivar` y cancelar confirmación | Sin cambios |
| P12 | `archivar` y confirmar en base de prueba | El historial activo registra la acción; `archivo` muestra los anteriores |
| P13 | Admin/docente intenta usar auditoría o consultar seguimiento | HTTP 403 |
| P14 | Superadmin publica aviso para todos | Autor lo ve en calendario, no lo recibe en campana; destinatarios sí |
| P15 | Otro usuario abre aviso desde campana en fecha futura | Se abre día del evento; queda recibo con modalidad apertura |
| P16 | Otro usuario confirma desde calendario / marca todos | Recibo con modalidad confirmación / masiva si es la primera acción |
| P17 | Superadmin selecciona Ver lecturas | Lista de pendientes, lectores y fecha; consola muestra aviso ID |
| P18 | Intentar confirmar aviso fuera de audiencia | No se genera recibo ni evento |
| P19 | Guardar configuración con fecha fin anterior, monto negativo o >2 decimales | Rechazo |
| P20 | Guardar fechas, lugar, temática y precio válidos | Portal y formulario muestran los valores; no se registra pago |
| P21 | Abrir sin costo/fecha/lugar, o editar con inscripciones abiertas | Rechazo; cerrar antes de modificar |
| P22 | Formulario público cerrado y petición de inscripción directa | No permite alta |
| P23 | Inscripción ficticia con autorización, cuando se habilite en pruebas | Registro correcto y trazabilidad según edición |
| P24 | Consultar estado de API en Render y logs de despliegue | Conexión PostgreSQL correcta, mismo commit que Vercel; sin la advertencia del import rateLimit |
| P25 | Verificar sin red / volver a pestaña y sesión revocada | No se aceptan nuevas peticiones protegidas al reconectar con el token previo |

## Comandos de comprobación (PowerShell, raíz)

```powershell
Get-ChildItem backend/src -Recurse -Filter *.js | ForEach-Object {
    node --check $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Error de sintaxis: $($_.Name)" }
}
npm --prefix backend run test:migrations
npm --prefix frontend run build
git diff --check
git status --short
```

Probar cada cambio antes de merge. Si falla el build o SQL, no continuar. En producción, no archivar todos los registros para probar P12 sin autorización institucional: usar una base de prueba. No publicar capturas con credenciales o información de alumnos.

## Recuperación

Las columnas nuevas son aditivas. Si falla la migración, la transacción revierte los cambios; no ejecutar comandos de borrado ni resetear la base. Si falla el despliegue tras migrar, conservar nuevas columnas y consultar logs; no volver a una versión antigua sin considerar que no aplica la política de sesión única. Una recuperación de seguridad debe conservar la protección de datos y revocación de tokens; si fuera necesaria una restauración, coordinar con el responsable de la institución.
