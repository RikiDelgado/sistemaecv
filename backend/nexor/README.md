# NEXOR — Catálogo y gestión de ventas

NEXOR forma parte de la plataforma `sistema-iglesia`. Next.js App Router, React y PostgreSQL, sin un nuevo proyecto ni una nueva instancia de base de datos.

## Arquitectura y accesos

- Tienda: https://sistemaecv.onrender.com/nexor
- Administración: https://sistemaecv.onrender.com/nexor/admin
- Render ejecuta el servicio existente y monta NEXOR mediante el puente de Express en `backend/src/modules/nexor/bridge.js`.
- Base dedicada `nexor`, usuario `nexor_app`, en el servidor PostgreSQL existente. No se utilizan las tablas de ECV o Escuela Sabática.
- Las variables existentes NEXOR_DATABASE_URL (TLS verify-full), NEXOR_ADMIN_PASSWORD, NEXOR_SESSION_SECRET, NEXOR_SHOP_WHATSAPP y NEXOR_ENABLED permanecen en Render, privadas. No poner secretos en Git ni en variables NEXT_PUBLIC_.

## Actualización 2: migración y despliegue

1. Revisar las modificaciones, ejecutar `node --test backend/nexor/tests/*.test.mjs` desde la raíz y `npm --prefix backend/nexor run build`.
2. Tener disponible un respaldo reciente y verificable de la base NEXOR.
3. Ejecutar `node backend/nexor/scripts/migrate.mjs` desde la raíz con NEXOR_DATABASE_URL configurada temporalmente en la sesión de terminal. La URL debe apuntar a `nexor`, con usuario `nexor_app` y `sslmode=verify-full`. El script comprueba también la base y usuario efectivos. Migra en una transacción, con bloqueo y registro de huella. No ejecuta el inicializador de inventario.
4. Si la migración falla, detener el despliegue y revisar el error. No eliminar tablas ni ejecutar `db:init` en producción. En caso de éxito, subir la rama y fusionar el PR.
5. Revisar el deploy en Render. Comprobar tienda y ADMIN. El primer login con la contraseña existente la registra como hash con salt. Desde entonces, el hash de la base determina la contraseña válida. Los tokens previos se invalidan; cerrar sesión y volver a entrar después del cambio.

La migración añade colección/categoría/precio mayorista, talles KIDS, credencial administrativa y pedidos; no cambia el stock, fotos o precios anteriores. No asigna precios mayoristas: se configuran manualmente. La imagen por color ya existente se conserva.

## Operación diaria

### Catálogo y stock

En Inventario y fotos, crear un producto (inicialmente oculto), seleccionar NEXOR o NEXOR KIDS, categoría, nombre y precio particular opcional. Agregar cada color y talle con su cantidad. Subir una imagen por color desde el equipo o teléfono y publicar cuando el catálogo esté listo. Las fotos JPG, PNG y WebP admiten hasta 3 MB; el navegador intenta reducir automáticamente imágenes grandes compatibles. Las imágenes nuevas siguen guardándose en PostgreSQL. A futuro, evaluar almacenamiento de objetos y retención de datos según el volumen real.

Para cambiar stock, guardar la cantidad real de cada variante. Se exige que el valor previo coincida con el de la base; si hubo una venta simultánea, actualizar el inventario antes de repetir. El catálogo público muestra solo disponibilidad, nunca las cantidades exactas. Si un color no tiene foto, no aparece públicamente. No es necesario borrar productos agotados; se pueden ocultar.

### Mayorista

Se define un precio unitario mayorista por producto; vacío desactiva las curvas. Cada curva contiene una unidad de cada talle, para el mismo modelo y color. Adultos: S, M, L, XL, XXL (mostrados como 1, 2, 3, 4, 5 respectivamente; validar equivalencia real del proveedor). KIDS: 4, 6, 8, 10, 12, 14 y 16. Una curva solo aparece si están disponibles todos sus talles, con foto y precio configurado. El precio de la curva es precio mayorista unitario × 5 o × 7. Los productos pueden tener precio minorista y mayorista diferentes. Sin mínimo adicional de curvas, ni combinación de colores dentro de una curva.

### Pedidos, WhatsApp y ventas

- Al agregar una prenda el cliente permanece en el catálogo. Puede abrir el carrito, seguir comprando y combinar unidades y curvas.
- Al enviar, el servidor comprueba disponibilidad, calcula precios, registra una solicitud pendiente con referencia aleatoria y abre WhatsApp. El cliente debe enviar el mensaje. **Abrir WhatsApp no prueba que el mensaje haya sido enviado ni que haya pago.**
- El carrito se vacía tras el registro correcto y se conserva la referencia en Mis pedidos del mismo navegador. No se necesita login de cliente. No hay historial compartido entre dispositivos ni recuperación después de borrar datos del navegador; el historial local conserva las últimas 30 referencias. No se guardan contactos de clientes en esta etapa.
- El administrador ve pedidos recientes y referencias. Confirmar solo después de acordar la venta con el cliente. Al confirmar, el stock se descuenta en una sola transacción, sin negativos ni doble descuento. Si el stock cambió, la confirmación puede fallar sin descontar nada. Cancelar un pendiente no modifica inventario. No hay devolución automática de pedidos confirmados.
- Registrar ventas presenciales desde el mismo panel para descontar stock sin pedido WhatsApp. No hay cobros automáticos, facturación o integración con WhatsApp Business.
- Cambiar contraseña: entrar con la actual y elegir otra de 12 a 128 caracteres. La anterior deja de funcionar y se revocan todas las sesiones. Mantener la variable original en Render (el puente la exige para iniciar el proceso), pero no es una contraseña de recuperación una vez inicializado el hash.

## Pruebas de aceptación antes de usar con clientes

- Verificar que los productos históricos, sus fotos, precios y cantidades se mantengan.
- Crear un diseño de prueba oculto, agregar un color, variante y foto. Publicar solo si se pretende mostrarlo.
- Agregar dos productos, abrir carrito, seguir comprando. Enviar pedido de prueba sin enviar mensaje real a WhatsApp; volver y revisar carrito vacío e historial pendiente.
- Cancelar ese pedido de demostración desde ADMIN; verificar cantidades sin modificar. Para aprobar una venta, usar un producto de prueba destinado a ello, con cantidad conocida; revisar descuento y evitar confirmación duplicada.
- Probar una curva completa e incompleta. Revisar categorías KIDS y conjuntos.
- Probar el cambio de contraseña y nuevo login; conservar la contraseña en un gestor seguro.
- Comprobar que ECV y Escuela Sabática siguen disponibles; el parche solo modifica `backend/nexor`.

Pruebas automatizadas incluidas cubren cotizaciones, curvas, validación, hash, idempotencia de confirmación y rollback simulado. La compilación local no sustituye las pruebas reales de PostgreSQL/Render. No se usaron credenciales de producción en la preparación de esta actualización.
