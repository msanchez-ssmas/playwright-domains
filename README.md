# Playwright Domains Auditor

Herramienta de auditoría automatizada con [Playwright](https://playwright.dev/) que recorre los sitios listados en `domains.txt`, **acepta los banners de cookies** cuando aparecen y recopila datos técnicos de cada página.

## Objetivo

Visitar cada dominio de la lista, interactuar con el consentimiento de cookies (botones tipo «Aceptar», «Allow», «Aceptar todo», etc.) y, una vez aceptadas, comprobar:

- Si el sitio carga el script de SSM (`https://scripts.ssm.codes`)
- Cuántos slots de Google Ad Manager (`googletag`) están definidos

El flujo principal es **aceptar cookies en las distintas páginas** para que la auditoría refleje el estado real del sitio tras el consentimiento, no con el banner bloqueando scripts o anuncios.

## Requisitos

- **Node.js** 18 o superior
- Dependencias del sistema para Chromium (en Linux suele bastar con las librerías que instala Playwright; ver [documentación de Playwright](https://playwright.dev/docs/intro#installing-system-dependencies))

## Despliegue / instalación

```bash
# Clonar el repositorio
git clone git@github.com:msanchez-ssmas/playwright-domains.git
cd playwright-domains

# Instalar dependencias de Node
npm install

# Instalar el navegador Chromium usado por el script
npx playwright install chromium

# (Opcional, solo Linux) dependencias del sistema para Chromium
npx playwright install-deps chromium
```

## Configuración de dominios

Edita `domains.txt`: un dominio o URL por línea. Puedes usar solo el hostname o una URL completa:

```text
ejemplo.com
https://www.otro-sitio.es
```

Las líneas vacías se ignoran. Si no incluyes `http://` o `https://`, se asume `https://`.

## Ejecución

Desde la raíz del proyecto:

```bash
node audit.js
```

O con el script de npm:

```bash
npm run audit
```

El proceso es **secuencial**: visita cada dominio en orden, muestra progreso en consola (`✔ hostname`) y al terminar genera `results.json` en la raíz (este archivo está en `.gitignore` y no se sube al repositorio).

### Salida (`results.json`)

Por cada dominio se guarda un objeto con esta forma:

```json
{
  "ejemplo.com": {
    "scriptUse": "https://scripts.ssm.codes/...",
    "slotsLength": 3,
    "status": "ok",
    "notes": ["clicked: \"aceptar todo\""]
  }
}
```

| Campo         | Descripción                                              |
|---------------|----------------------------------------------------------|
| `scriptUse`   | URL del script SSM si existe; `null` si no               |
| `slotsLength` | Número de slots GAM detectados                           |
| `status`      | `"ok"` o `"error"` si falló la carga                     |
| `notes`       | Acciones realizadas (clic en cookies, errores, etc.)     |

## Estructura del proyecto

```
.
├── audit.js          # Script principal (cookies + auditoría)
├── domains.txt       # Lista de dominios a auditar
├── package.json
├── results.json      # Generado al ejecutar (no versionado)
└── README.md
```

## Notas

- El navegador se ejecuta en modo **headless** (sin ventana gráfica).
- Los textos de botones de aceptación contemplan español e inglés; ver `ACCEPT_TEXTS` en `audit.js` para ampliar idiomas o variantes.
- Dominios con banners complejos o en iframes pueden quedar con `cookie banner not accepted` en `notes`.
