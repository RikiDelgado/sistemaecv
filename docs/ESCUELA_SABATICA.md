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
