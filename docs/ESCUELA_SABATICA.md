# Escuela Sabática · integrada en sistemaecv

Este módulo reusa el servicio Express de Render existente y el frontend Next.js de Vercel existente.

- Portal: `/escuela-sabatica/login`; API del navegador: `/escuela-sabatica/api/...`.
- Proxy Next.js al backend existente, usando `NEXT_PUBLIC_API_URL` ya configurada. Solo reenvía la cookie propia es_session y las rutas reconocidas.
- Backend: `backend/escuela-sabatica`. Base separada `escuela_sabatica_prod`; usuario dedicado `escuela_sabatica_app`. NO utiliza las variables de conexión de ECV ni NEXOR.
- No reconfigura ni elimina el servicio de ECV, la base Nexor o el proyecto independiente previamente creado. No elimina recursos de Vercel.
- La migración 001 es idéntica a la del sistema autónomo; no ejecutar de nuevo si ya está inicializada.
- Sesiones y avisos son propios de ES; la cookie tiene ruta /escuela-sabatica. CSS acotado al contenedor ES.

## Render (servicio web sistemaecv)

Agregar, sin modificar las variables existentes:

```dotenv
ES_DATABASE_URL=postgresql://escuela_sabatica_app:CONTRASEÑA_CODIFICADA@HOST_EXTERNO:5432/escuela_sabatica_prod?sslmode=verify-full
ES_DATABASE_NAME=escuela_sabatica_prod
ES_APP_ORIGIN=https://sistemaecv.vercel.app
```

La URL de base es secreta. No se debe compartir ni guardar en Git. Si la base no fue inicializada, inicializar con el script original desde el proyecto autónomo antes de desplegar. No cargar la contraseña de superadmin en Render. Si las variables faltan, solo la API de ES devuelve 503; ECV y NEXOR siguen funcionando.

## Pruebas antes del merge

```powershell
node --check backend/src/app.js
node --check backend/escuela-sabatica/router.mjs
node --test backend/escuela-sabatica/test/*.test.mjs
npm --prefix frontend run build
git diff --check
```

Verificar el diff, que solo esté la adición de ES y la línea de montaje en app.js. Hacer Pull Request, esperar checks. Tras desplegar ambos servicios existentes, verificar que ECV y NEXOR sigan disponibles y que /escuela-sabatica/login funcione. La integración está preparada para la arquitectura conocida; se debe validar contra la versión actual del repositorio del cliente.

Para trabajo local, agregar ES_DATABASE_URL y ES_DATABASE_NAME=escuela_sabatica a las variables locales del backend y ES_APP_ORIGIN=http://localhost:3000 si el frontend usa 3000. Usar la URL local de API que ya tiene ECV. No conectar el entorno local a la base productiva para pruebas.


## Actualización: registros extraordinarios y contraseñas

- Ejecutar `node backend/escuela-sabatica/scripts/init.mjs` con las variables ES_DATABASE_URL y ES_DATABASE_NAME de la base correcta antes de desplegar el nuevo código. El script aplica 002 en una transacción y registra su huella; conserva el SQL 001 y las cuentas vigentes.
- Se admite asistencia y aportes cualquier día no futuro dentro del trimestre correspondiente. Las lecciones programadas siguen los sábados. Varias tomas de la misma fecha cuentan como una en reportes.
- Se preparan los cuatro trimestres del año actual además de 2027 (si el actual es diferente y válido). Seleccionar el trimestre que contiene la fecha.
- Política de contraseña: entre 8 y 128 caracteres; se recomienda usar 12 o más y claves únicas. Las contraseñas existentes siguen funcionando.
- Para demostraciones previas a 2027, usar el período del año actual y estudiantes ficticios claramente marcados. Los registros de prueba se conservan por auditoría; se pueden dar de baja alumnos y anular aportes desde administración.
