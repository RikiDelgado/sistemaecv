# NEXOR — Tienda independiente

Next.js (App Router, React, JavaScript), PostgreSQL y API server-side. Compatible con Vercel y PostgreSQL en Render. No modifica sistema-iglesia.

## 1. Primer arranque en Windows (PowerShell)

Descomprimí este proyecto en una carpeta propia, por ejemplo `C:\\Proyectos\\nexor-shop`. Abrila con VS Code y ejecutá:

```powershell
npm install
Copy-Item .env.example .env.local
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

En Render, creá una **base PostgreSQL nueva** para NEXOR, separada de la iglesia. Usá la External Database URL para DATABASE_URL en .env.local y en Vercel; conservá sus parámetros TLS. Si Render requiere sslmode=require, agregalo correctamente. No compartas la contraseña ni la URL en el chat o en el repositorio.

Abrí .env.local solo en tu equipo. Configurá:
- DATABASE_URL: URL externa de la base NEXOR.
- ADMIN_PASSWORD: una contraseña fuerte de al menos 12 caracteres, exclusiva de la tienda.
- SESSION_SECRET: la cadena aleatoria de 96 caracteres que generaste.
- SHOP_WHATSAPP: número comercial sin + ni espacios (ya figura en .env.example).

```powershell
npm run db:init
npm test
npm run dev
```

Abrí http://localhost:3000 (tienda) y http://localhost:3000/admin (administrador). El inicializador crea tablas y carga inventario, fotos y precio si no existen; repetirlo no sobreescribe cantidades, precios o fotos ya editados. Revisá la exactitud de los mockups antes de compartir la tienda.

## 2. GitHub

Creá un repositorio **privado**, vacío, llamado nexor-shop bajo tu cuenta. En la carpeta del proyecto:

```powershell
git init
git add .
git status
git commit -m "feat: catálogo NEXOR, carrito y administración"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/nexor-shop.git
git push -u origin main
```

Verificá que .env.local y data/inventario.json no aparezcan en git status. Ambos se omiten mediante .gitignore para proteger credenciales y stock inicial. Conservá el inventario JSON localmente para restaurar o inicializar en un entorno nuevo. Las imágenes de producto sí se versionan. No subas información personal ni secretos.

## 3. Vercel

- New Project → Importá nexor-shop (no el repo de iglesia).
- Seleccioná Next.js, raíz del proyecto por defecto. Elegí un plan que autorice el uso comercial. Revisá también los costos y vigencia de Render.
- Configurá en Environment Variables DATABASE_URL, ADMIN_PASSWORD, SESSION_SECRET y SHOP_WHATSAPP, en los ambientes que correspondan. No pongas prefijo NEXT_PUBLIC_ en ninguna de estas variables.
- Deploy; verificá la URL pública, /admin y el flujo de pedido con datos de prueba sin enviar un mensaje real.
- Compartí solo la URL de la tienda. El administrador no revela stock sin autenticación.

## Uso diario

El cliente elige color y talle, agrega unidades al carrito, y abre WhatsApp con el pedido y total armado. La API verifica el stock y recalcula el precio real. El pedido no constituye una compra confirmada: no descuenta stock, no reserva ni cobra. Confirmá disponibilidad y actualizá las cantidades desde /admin al cerrar cada venta. Las cantidades exactas no están en la API pública; solo hay disponibilidad por variante.

En /admin podés:
- Cambiar el precio general (inicial ARS 4500) y número comercial.
- Asignar un precio particular por producto o volver al precio general.
- Editar cantidades por cada variante existente.
- Reemplazar/agregar fotos JPG, PNG o WebP (máximo 3 MB por archivo).
- Mostrar u ocultar modelos. Si una variante de color aún no tiene foto, se omite de la tienda.

Los 25 modelos están en el inventario de arranque. Los tres modelos sin referencia visual (Loguito NEXOR, París y Tablas Surf) quedan sin foto y ocultos al público. Cuando agregues sus fotos, activalos. Los mockups generados son una representación aproximada de las prendas, especialmente variantes no fotografiadas, Heaven, Influential y BMW. Ajustalos si detectás diferencias de estampado. Evitá declarar que las prendas tienen licencias o afiliaciones de marcas externas si no están acreditadas.

## Alcance y límites

- El backend es Next.js Route Handlers, usa consultas parametrizadas y cookies HttpOnly, firmadas y con expiración. No se envía el inventario privado a la página pública.
- No hay cobro, registro de ventas ni reserva automática.
- Las imágenes nuevas se guardan en PostgreSQL como bytea. Para crecer conviene almacenamiento de objetos, copias de seguridad y un sistema de gestión más completo.
- En este entorno se validó la lógica de inventario y pedido con pruebas Node. Se instalaron las dependencias, se compiló correctamente Next.js y se probaron el esquema, la consulta pública y las actualizaciones en PostgreSQL local de prueba (PGlite). No se probó la conexión real a Render ni el despliegue Vercel sin acceso y credenciales. Realizá los pasos 1 a 3 antes de publicar.
