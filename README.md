# Sistema Iglesia · ECV

Sistema institucional de gestión de la Escuela Cristiana de Vacaciones (ECV), Ministerio Infantil de la Iglesia Adventista del Séptimo Día de Villa Celina.

La plataforma reúne la página de difusión, las inscripciones de las familias y la administración interna de alumnos, docentes, clases, asistencias, finanzas, calendario y auditoría. La edición activa (por ejemplo, Agua Viva 2027) se consulta desde PostgreSQL.

## Arquitectura

| Capa | Tecnología | Responsabilidad |
| --- | --- | --- |
| Presentación | Next.js 16, React 19, TypeScript, Tailwind CSS | Sitio público, formulario y panel por rol |
| Aplicación | Node.js 22, Express 5 | API REST, autorización y reglas institucionales |
| Persistencia | PostgreSQL | Ediciones, usuarios, alumnos, clases y datos operativos |
| Autenticación | bcrypt y JWT HS256 | Contraseñas con hash, sesiones con revocación |
| Entrega | Git, GitHub, Vercel y Render | Control de versiones y despliegue |

```mermaid
flowchart LR
    F[Familias] --> W[Portal público]
    E[Equipo ECV] --> D[Panel privado]
    subgraph V[Vercel · Next.js]
        W
        D
    end
    W -->|HTTPS / REST| A[API Express · Render]
    D -->|HTTPS / JWT| A
    A -->|Autorización y SQL parametrizado| P[(PostgreSQL · Render)]
    G[GitHub · main] --> V
    G --> A
```

- Portal público: [ECV](https://sistemaecv.vercel.app/ministerio-infantil/ecv).
- Acceso interno: [Iniciar sesión](https://sistemaecv.vercel.app/login).
- API: [Estado del backend](https://sistemaecv.onrender.com/).

La ruta raíz redirige al login. El formulario público está en `/ministerio-infantil/ecv/inscripcion`. No se necesita una cuenta administrativa para una inscripción cuando está habilitada.

## Roles y módulos

| Módulo | Superadmin | Admin | Docente |
| --- | --- | --- | --- |
| Panel y perfil | Sí (tema oscuro) | Sí | Sí |
| Alumnos, clases y asistencia | Gestión | Gestión | Según clases y permisos |
| Profesores y finanzas | Gestión | Según permisos | No administrativos |
| Calendario institucional | Publicar y consultar | Publicar y consultar | Consultar avisos destinados |
| Configuración de edición e inscripciones | Gestionar | Gestionar | Solo información |
| Usuarios administradores y auditoría | Exclusivo | No | No |
| Seguimiento de lecturas por usuario | Exclusivo | No | No |

El backend es la autoridad de permisos; ocultar un botón no sustituye la validación de cada ruta. Los módulos existentes conservan sus permisos específicos.

## Flujos de trabajo

### Inscripción de familias

```mermaid
flowchart TD
    A[Administrador configura edición] --> B[Define fecha, lugar, costo y temática]
    B --> C{Datos completos}
    C -->|No| D[Inscripciones cerradas]
    C -->|Sí| E[Administrador habilita inscripción]
    E --> F[Responsable completa formulario y autorización]
    F --> G[API valida edición, datos y reglas]
    G --> H[(Registro en PostgreSQL)]
    H --> I[Gestión interna de alumnos]
```

En el panel, **Configuración ECV** permite modificar nombre, temática, fechas, lugar y costo en ARS mientras las inscripciones están cerradas. Cero indica inscripción gratuita; un monto vacío significa pendiente. La página pública y el formulario leen el mismo registro. El módulo financiero sigue su propio flujo: mostrar el costo no crea pagos ni cobros automáticos.

### Sesiones

```mermaid
sequenceDiagram
    participant A as Dispositivo A
    participant B as Dispositivo B
    participant S as API Express
    participant P as PostgreSQL
    A->>S: Iniciar sesión
    S->>P: Incrementar versión de sesión
    S-->>A: JWT con versión vigente
    B->>S: Iniciar sesión con la misma cuenta
    S->>P: Incrementar versión nuevamente
    S-->>B: JWT nuevo
    A->>S: Siguiente solicitud protegida
    S->>P: Comparar versión
    S-->>A: 401 sesión revocada
    A->>A: Volver al login
```

Una sesión vigente por cuenta para los tres roles. Se valida en el servidor en cada petición autenticada; el panel verifica también cada 15 segundos y al regresar a la pestaña. La versión se incrementa al iniciar sesión, cerrar sesión y en determinados cambios de seguridad. Un token anterior a la migración no será válido. Si un equipo está sin conexión o suspendido, el aviso de cierre puede demorarse hasta que vuelva a consultar; las operaciones que ya pasaron el middleware pueden finalizar. El cierre local sin conexión no garantiza revocación inmediata en el servidor. El token JWT tiene una vigencia máxima de ocho horas.

### Avisos y trazabilidad

```mermaid
flowchart LR
    A[Admin publica aviso] --> B[Audiencia: todos / administradores / docentes]
    B --> C[Destinatarios excepto autor]
    C --> D[Abre o confirma lectura]
    D --> E[(Recibo de lectura)]
    E --> F[(Evento de auditoría)]
    E --> G[Superadmin: Ver lecturas]
```

La confirmación registra la cuenta, fecha y modalidad (apertura, confirmación explícita o marcado masivo), sin guardar contenido privado de la sesión. No demuestra que una persona haya leído o comprendido el aviso. La lista pendiente se calcula con los destinatarios activos actuales, no una captura histórica de la audiencia original. Los recibos anteriores a esta versión no indican modalidad y no se inventan eventos retroactivos.

### Consola de auditoría

| Comando | Resultado |
| --- | --- |
| `ayuda` | Comandos disponibles |
| `historial` / `actualizar` | Consultar historial activo |
| `admin`, `docente`, `superadmin`, `todos` | Filtro por rol |
| `clear` / `cls` / `limpiar` | Limpia la pantalla, no la base |
| `archivar` | Confirma archivo lógico de registros activos y registra la acción |
| `archivo` | Consultar registros archivados |

Es una consola de aplicación, no una terminal del sistema operativo. El historial de operaciones no se elimina físicamente. Los eventos registran el módulo, acción, cuenta, fecha y estado HTTP cuando corresponde. La navegación se registra desde el cliente; las solicitudes se registran desde la API. No se registra toda la actividad del dispositivo. El registro general es de mejor esfuerzo; los recibos de avisos nuevos y sus eventos se guardan en una única sentencia.

## Estructura del repositorio

```text
backend/
  src/
    app.js                        # API, CORS y rate limiting
    config/db.js                  # Conexión PostgreSQL
    middlewares/                  # Autenticación, roles, errores y auditoría
    modules/auth/                 # Login, estado y cierre de sesión
    modules/iglesia/ministerio-infantil/ecv/
      controllers/
      routes/
    services/
    scripts/                      # Ejecutor de migraciones
    sql/                          # Migraciones numeradas, inmutables
  test/
frontend/
  app/
    login/
    ministerio-infantil/ecv/
      page.tsx                    # Portal público
      inscripcion/
      dashboard/                  # Panel y módulos
  lib/                            # Cliente API, sesión y utilidades
  public/                         # Recursos visuales
docs/
  ACTUALIZAR_ECV.sql                # Actualización puntual de producción 001–008
  PRUEBAS_ESTABILIDAD.md
```

## Instalación y trabajo local

**Requisitos:** Git, Node.js 22, npm, PostgreSQL y pgAdmin opcional. Se requiere una base de desarrollo con el esquema inicial de ECV (tablas como usuarios, ediciones, alumnos, clases y asistencia). Las migraciones versionadas amplían ese esquema: no lo crean desde cero. El esquema inicial completo aún debe incorporarse en una migración de instalación limpia. No utilizar una copia con datos personales reales para desarrollo.

Desde la raíz:

```powershell
npm --prefix backend ci
npm --prefix frontend ci
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env.local
```

No sobrescribas archivos de entorno ya configurados: si existen, revisá sus nombres de variables sin mostrar valores confidenciales. Configurá credenciales locales y un JWT_SECRET largo y aleatorio únicamente en el archivo privado. El frontend recibe solo la URL de la API, nunca las credenciales de la base.

En dos terminales:

```powershell
npm --prefix backend run dev
```

```powershell
npm --prefix frontend run dev
```

Frontend: http://localhost:3000 · API: http://localhost:4000.

## Migraciones de PostgreSQL

Una migración es un cambio versionado del esquema (tablas, columnas, índices). El ejecutor consulta el historial, valida las huellas SHA-256 normalizadas entre Windows y Linux, aplica cambios pendientes dentro de una transacción y registra la ejecución. No se ejecuta automáticamente al arrancar el servidor: así se conserva control sobre los cambios productivos.

| Migración | Propósito |
| --- | --- |
| 001 | Movimientos financieros |
| 002 | Recibos de notificaciones |
| 003 | Calendario institucional |
| 004 | Auditoría |
| 005 | Autorización de inscripción |
| 006 | Versión de sesión |
| 007 | Costo de la edición |
| 008 | Archivo de auditoría y detalle de lecturas |

Trabajo local (usá una base de desarrollo, no la de Render):

```powershell
npm --prefix backend run migrate -- --status --database=ecv_local
npm --prefix backend run migrate -- --apply --database=ecv_local
npm --prefix backend run test:migrations
```

Si 001–005 ya estaban aplicadas manualmente sin registro, se puede registrar la línea base con `npm --prefix backend run migrate -- --baseline-legacy --database=ecv_local` antes de `--apply`. El comando comprueba columnas e índices relevantes, no certifica todas las restricciones históricas. No modificar migraciones registradas; para una nueva evolución crear 009, 010, etc. El ejecutor usa los valores de conexión del backend e interrumpe la operación si el nombre de base no coincide. El historial de migraciones no es un backup.

### Actualización de Render (entrega actual)

1. Coordinar ventana de mantenimiento y copia de seguridad con permisos restringidos.
2. En pgAdmin, usar la conexión nueva de Render y seleccionar la base de producción `ecv_db_6jk9`.
3. Abrir **docs/ACTUALIZAR_ECV.sql** y ejecutar el archivo completo. Comprueba la línea base indicada y aplica 006–008 en una transacción. Verificar ocho filas finales. En caso de error, ejecutar `ROLLBACK;`, no publicar código y resolver el error.
4. Publicar frontend/backend nuevos juntos mediante el PR. Se requiere iniciar sesión nuevamente.
5. Verificar estado de API, frontend, login, roles y configuración. Mantener inscripciones cerradas hasta confirmar fechas, lugar, costo y pruebas.

**Futuro:** ejecutar el runner aprobado en una tarea previa al despliegue, utilizando las variables privadas de Render y credenciales con permisos de migración. No agregar migraciones a `npm start` sin definir copia de seguridad, bloqueo, validación y recuperación. La disponibilidad de tareas pre-deploy depende del servicio contratado.

## Control de calidad y despliegue

```mermaid
flowchart LR
    A[main estable] --> B[Rama de mejora]
    B --> C[Pruebas locales]
    C --> D[Pull request y revisión]
    D --> E[Migraciones compatibles y respaldo]
    E --> F[Merge a main]
    F --> G[Deploy Vercel y Render]
    G --> H[Pruebas de producción]
```

```powershell
npm --prefix backend run test:migrations
npm --prefix frontend run build
npm --prefix backend audit --omit=dev
npm --prefix frontend audit --omit=dev
git diff --check
```

Ver [matriz de pruebas](docs/PRUEBAS_ESTABILIDAD.md). Un build exitoso o ausencia de alertas de dependencias no sustituye pruebas funcionales y de seguridad. Vercel debe construir `frontend`; Render debe construir y ejecutar `backend`, con `npm ci` y `npm start` si se ajustan los comandos existentes. Verificar en ambos el mismo commit de `main`. El CORS de producción permite el dominio público configurado; las URLs de preview no están permitidas de forma general.

## Seguridad y mantenimiento

- Mantener secretos solo en Render, en las variables autorizadas y en archivos locales ignorados por Git. No incluir JWT_SECRET, DB_PASSWORD ni cadenas de conexión en README, capturas, logs o PR.
- Proteger PostgreSQL por red y credenciales. Usar TLS para conexiones remotas; el modo heredado de Render conserva compatibilidad y no verifica el certificado por defecto. Configurar `DB_SSL=verify-full` después de comprobar el certificado y hostname en el entorno.
- Minimizar datos de niños, limitar acceso por rol, utilizar responsables autorizados, respaldos protegidos y retención definida por la institución. No abrir inscripciones con datos reales hasta validar autorización y permisos.
- Si se exponía una clave, rotarla, revocar la anterior tras confirmar conexiones y revisar actividad; eliminarla de archivos actuales no limpia el historial de Git.
- El archivo lógico de auditoría permite mantener trazabilidad. La política institucional de retención y eliminación definitiva queda pendiente de aprobación. Evitar almacenar secretos o datos de alumnos en registros de auditoría.
- Revisar dependencias, realizar pruebas con registros ficticios y conservar un procedimiento de recuperación antes de desplegar cambios.

## Estado

Plataforma en evolución. La edición, sus datos oficiales y el calendario los administra la institución; no deben quedar fijados en el código. Los cambios de estabilidad se validan en desarrollo y producción según la matriz indicada.
