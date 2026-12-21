# Agencia de Motos — Monte Grande (Intensivo)

Repositorio del trabajo práctico integrador: aplicación web, documentación técnica y bloque de marketing/QR/Sweet Home 3D. Local físico: Monte Grande, Buenos Aires.

## Estructura

- `app/`: aplicación web (HTML/CSS/JS modular), persistencia, roles e i18n ES/EN. Ver `app/README.md`.
- `docs/`: documentación técnica. Arrancar por `docs/01-alcance-y-arquitectura.md` (puntos 1 a 9 en progreso).
- `marketing/`: identidad, paleta HEX, QR por sector, tríptico y renders de Sweet Home 3D.
- `BITACORA.md`: registro diario de ramas, cambios y dudas para el oral.
- `.gitignore`: excluye dependencias, builds, entornos y archivos de sistema.

## Cómo correr la app

La app usa ES modules nativos: hay que servirla por HTTP (no abrir con `file://`).

```bash
cd app
python -m http.server 8080
```

Abrir `http://localhost:8080/index.html`.

Usuarios demo (clave `demo1234`):

| Usuario | Rol | Permisos |
| :--- | :--- | :--- |
| `visitante` | visitante | Ver catálogo y enviar formularios |
| `vendedor` | vendedor | Alta y edición de motos |
| `admin` | admin | Todo lo anterior + eliminar y restaurar catálogo |

## Base técnica (resumen)

- Sin frameworks: módulos ES + CSS en tres archivos por responsabilidad.
- Persistencia detrás de `repo`: hoy `localStorage` (`motosur:motos:v2`, con migración automática y fallback en memoria), listo para swap a `ApiMotosRepository` con `fetch`.
- Validaciones con errores como claves estables (`validation.precioPositive`), traducibles por el módulo i18n.
- RBAC en dos capas: `auth.puede(permiso)` y rechequeo antes de cada mutación.
- ES/EN sin recargar: `data-i18n` en el HTML + diccionarios en `app/i18n/` + `I18n.onChange()` que repinta catálogo, sesión y errores.

Todo el detalle para defender en el oral está en `docs/01-alcance-y-arquitectura.md`.

## Pendiente

- Completar documentación de los puntos 2 a 9.
- Cargar identidad y piezas de marketing en `marketing/`.
- Clonar en la PC del compañero y verificar `git pull`.
- Tests automatizados y backend real (fuera de alcance de esta base).
