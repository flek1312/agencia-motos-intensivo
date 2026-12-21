# MotoSur · app web base

SPA chica sin frameworks. Para probar:

```bash
cd app
python -m http.server 8080
```

Abrir `http://localhost:8080/index.html`.

Usuarios demo: `visitante`, `vendedor`, `admin` — clave `demo1234`.

Datos demo: claves `motosur:motos:v2` (migración automática) + fallback en memoria si `localStorage` no está disponible.

Estructura:

- `index.html`: marcado y puntos de traducción (`data-i18n`).
- `assets/css/`: `base.css`, `layout.css`, `components.css`.
- `assets/js/main.js`: orquestador (eventos y flujo).
- `assets/js/modules/`: `storage`, `catalog` (dominio + repositorios), `auth`, `ui`.
- `i18n/`: diccionarios `es.js` / `en.js` y motor `index.js`.

Documentación técnica y guion para el oral: `../docs/01-alcance-y-arquitectura.md`. Registro de cambios: `../BITACORA.md`.
