# AGENTS.md — Mefisto CRM · manual operativo

Este archivo es el contrato entre los agentes y el repo. Leerlo **antes** de tocar nada.

## 1. Identidad

**MEFISTO CRM** — demo estática (HTML + CSS + JS vanilla, sin build) de un CRM B2B,
con una especificación de arquitectura pensada a futuro (`ARCHITECTURE.md`).
Directriz visual vigente: `DESIGN_V2_HERMES.md` (papel marfil, tinta negra, azul grabado).
`DESIGN_BRIEF.md` queda como historial de la V1 y **no** manda.

## 2. Roles y personalidades

Las personalidades viven en `.agents/` (ver `.agents/README.md` por atribución).
**Cada agente lee su archivo de personalidad antes de actuar.**

| Rol | Motor | Personalidad | Escribe |
|---|---|---|---|
| Backend / Arquitecto | `agy` (Gemini) | `engineering-backend-architect.md` + `engineering-software-architect.md` | `ARCHITECTURE.md` |
| Frontend / Demo | `agy` (Gemini) | `engineering-frontend-developer.md` + `engineering-rapid-prototyper.md` | `index.html`, `styles.css`, `app.js`, `motion.js` |
| Code reviewer + QA | `opencode` | `engineering-code-reviewer.md` | `QA_REPORT.md` (no toca código de producto) |
| Git Workflow Master | cualquiera | `engineering-git-workflow-master.md` | historial, ramas, tags |

En Global (cualquier proyecto): `~/.agents/agents/engineering-git-workflow-master.md`.

## 3. Propiedad de archivos — no se pisan

Cada agente escribe **solo** sus archivos. Lo ajeno se lee, no se toca.
Si un cambio requiere tocar archivo de otro, se pide antes.

## 4. Git — reglas obligatorias

Ver `~/.agents/agents/engineering-git-workflow-master.md` para el detalle.
Resumen no negociable:

1. **Commits atómicos**: uno hace una cosa y se puede revertir solo.
2. **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`,
   `perf:`, `style:`. Alcance opcional: `fix(motion): ...`.
3. **Ramas cortas desde `main`**: `feat/...`, `fix/...`, `chore/...`.
4. **Nunca force-push a ramas compartidas.** Solo `--force-with-lease` y solo a una rama propia.
5. **Rebasear antes de abrir PR**: `git rebase -i origin/main` para squash de fixups.
6. **Tags para pasos atrás**: `v0.x.y` (estable) y `wip/<fecha>-<motivo>` (antes de refactors
   grandes). Un tag es la forma barata de volver atrás sin perder trabajo.
7. **Nunca commitear secretos**: nada de `.env`, tokens, claves. Las claves van a `.gitignore`.

Antes de commitear, el agente verificado (opencode) corre el QA. Sin QA no hay commit.

## 5. QA — qué se prueba antes de commitear

Demo vanilla, sin test runner. El QA es automatizado con navegador headless:

- `node --check` en cada `.js` (sintaxis).
- Servir la carpeta y abrirla en Edge headless vía CDP.
- **Sin `Runtime.evaluate` que devuelva timeout**: es el síntoma de hilo principal bloqueado
  (ya pasó: ver `QA_REPORT.md`, sección Particles).
- Interacciones reales: drag de deal, pull-to-refresh, modal, toggle de tema, mute.
- 0 errores de consola, 0 overflow horizontal en 1440px y 390px.
- ≥ 55 fps en reposo.

## 6. Orquestación con Herdr

Sesión esperada: workspace con tab del proyecto, panes hermanos.

```powershell
herdr workspace list                      # ubicar el tab
herdr pane split --current --direction right --cwd "$PWD" --no-focus
herdr agent start <nombre> --kind agy --pane <pane-id>
herdr agent prompt <nombre> "<instrucción>" --wait --timeout 300000
herdr agent read <nombre> --source recent-unwrapped --lines 40
```

Reglas:
- Nombres de agente en minúsculas, únicos y estables (`mefisto-backend`, `mefisto-frontend`).
- **Siempre `--wait`** al enviar trabajo: sin él el prompt se pierde en silencio.
- Nada de `herdr server stop`, nada de cerrar panes ajenos.
- IDs siempre leídos del JSON de respuesta, nunca supuestos.

## 7. Mappeo de tokens Bencho

Los componentes de bencho.dev (MIT) usan tokens propios. El mapeo ya está hecho y **no se
redefine**:

```
--bg        → var(--paper)      --ink / --fill-on → var(--ink)
--card      → var(--card)       --fill-slab      → var(--card)
--font-ui   → var(--font-ui)    --pane-edge      → var(--line)
--ink-rgb / --fill-on-rgb → 20,20,20 (claro) · 242,239,228 (oscuro)
--ok   → #12b055 / #3ce085      --ember → #e8552a / #ff7a4d
```
