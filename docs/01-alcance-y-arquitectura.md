# 01 · Alcance y arquitectura (resumen para el oral)

## Alcance de esta entrega (base inicial)

- Catálogo demo de 5 motos con `modelo`, `cilindrada`, `precio` (ARS), `stock` y `estado` (`disponible` / `reservada` / `vendida`).
- Filtro por texto y por estado; alta, edición, baja y restauración del catálogo según el rol.
- Formularios de consulta y turno con validación visible por campo y panel resumido de errores.
- Roles `visitante`, `vendedor`, `admin` con login demo y permisos por acción.
- Internacionalización ES / EN sin recargar la página: navegación, fichas, formularios, mensajes de error y textos de sesión.
- Local físico presentado en la sección "Nuestro local" de Monte Grande, Buenos Aires.

Fuera de alcance por ahora: backend real, alta de imágenes, mapa embebido, envío de emails, tests automatizados y OAuth.

## Decisiones técnicas

1. **ES modules nativos, sin frameworks.** `app/index.html` carga `assets/js/main.js` como `type="module"`. Evitamos dependencias pesadas: el alcance se cubre con DOM + módulos propios. Para probar en local hace falta servir la carpeta `app/` por HTTP (por ejemplo `python -m http.server 8080` dentro de `app/`), porque los módulos no funcionan abriendo el `file://`.
2. **Persistencia detrás de un repositorio.** La UI nunca llama a `localStorage`: usa `repo` (`LocalMotosRepository`). El contrato es `listar`, `obtenerPorId`, `crear`, `actualizar`, `eliminar` y `restaurar`. Ya existe `ApiMotosRepository` con el mismo contrato usando `fetch`; el swap se hace cambiando `createRepository('api')`. Las claves están versionadas (`motosur:motos:v2`) con migración automática: si cambia la versión, se reemplaza el catálogo guardado por el seed. Hay fallback en memoria si `localStorage` está bloqueado o lleno.
3. **Validación cerca del dominio, errores estables.** `catalog.js` devuelve errores con `{ field, messageKey, params }`, no textos. Así el mismo error se traduce en ES o EN. `validateMoto` incluye una regla de negocio: una moto `vendida` no puede tener stock > 0. `AggregateValidationError` permite mostrar varios errores a la vez.
4. **RBAC simple y explícito.** `auth.js` define `PERMISOS` por rol y `auth.puede(permiso)`. La UI oculta/une acciones según permisos y `main.js` vuelve a chequear antes de cada mutación. Es una demo: el rol se guarda en `localStorage` solo para comodidad; en producción la autorización debe venir de un token/backend. Usuarios demo: `visitante`, `vendedor`, `admin`, clave `demo1234`.
5. **i18n con diccionarios + `data-i18n`.** `app/i18n/es.js` y `en.js` exportan objetos con la misma forma. `I18n.t()` resuelve claves anidadas e interpola `{{var}}`. `aplicarAlDOM()` traduce atributos `data-i18n`, `data-i18n-placeholder` y `data-i18n-aria`, actualiza `<html lang>` y el `<title>`. El idioma se guarda en `localStorage` y un `onChange` vuelve a pintar catálogo, sesión y errores abiertos. El catálogo se re-renderiza con textos del idioma activo (por eso el estado de cada moto se guarda como clave estable, no como texto traducido).
6. **Manejo visible de errores.** `ui.js` muestra el panel `#error-panel`, marca `[aria-invalid="true"]` y escribe el detalle bajo cada campo (`field-error`). Los errores de login se muestran dentro del diálogo; los de catálogo, dentro del formulario; los de carga/eliminación, en el panel global. `console.error` queda como apoyo técnico, no como único canal.
7. **CSS en tres archivos por responsabilidad.** `base.css` (tokens y reset), `layout.css` (estructura/responsive) y `components.css` (botones, tarjetas, formularios). Es más fácil de explicar que un único archivo gigante y no requiere preprocesador.

## Cómo explicarlo en 30 segundos

> "Armamos una SPA chica con módulos nativos. El catálogo vive detrás de un repositorio: hoy usa `localStorage`, pero el adaptador HTTP ya tiene la misma interfaz, así que cambiamos una línea cuando haya backend. Los errores viajan como claves y se traducen en el módulo i18n, lo mismo que el resto de la UI. Los roles se chequean en `auth.js` y otra vez antes de mutar. Todo sin frameworks para que sea fácil de leer y mantener."

## Prueba rápida oral

1. Servir `app/` por HTTP y abrir `index.html`.
2. Cambiar ES/EN: cambian menú, fichas, placeholders, estados y errores sin recargar.
3. Enviar el formulario de consulta vacío: aparecen errores por campo y en el panel.
4. Ingresar como `vendedor`: aparece el panel de gestión; crear una moto y recargar la página para ver persistencia.
5. Ingresar como `admin`: aparece "Eliminar" y "Restaurar catálogo inicial".
