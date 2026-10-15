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

## 6. Orquestación con Orca

Sesión esperada: runtime de Orca activo con worktree, terminales, subagentes supervisados y navegador integrado (`https://www.onorca.dev/docs/cli/orchestration`).

### Flujo de Orquestación Multi-Agente

1. **Crear o vincular una corrida de orquestación:**
   ```powershell
   orca orchestration run-create --objective "<objetivo claro>" --json
   orca orchestration run-list --json
   ```

2. **Despachar workers supervisados en pestañas visibles de Orca:**
   ```powershell
   # OpenCode (Code reviewer, QA, implementación puntual)
   orca orchestration worker-start --spec "<tarea detallada>" --worktree current --agent opencode --json

   # Antigravity (Arquitectura, frontend, diseño editorial)
   orca orchestration worker-start --spec "<tarea detallada>" --worktree current --agent antigravity --json
   ```

3. **Monitorear y leer terminales de los workers:**
   ```powershell
   orca orchestration worker-list --json
   orca orchestration worker-show --dispatch <dispatch_id> --json
   orca terminal list --json
   orca terminal read --terminal <terminal_handle> --limit 50 --json
   ```

4. **Buzón y mensajería reactiva:**
   ```powershell
   # Revisar mensajes entrantes (bloqueante opcional con --wait en ms)
   orca orchestration check --terminal <coordinator_terminal> --wait 15000 --json

   # Enviar instrucciones o respuestas a workers
   orca orchestration send --from <terminal_handle> --to <target_handle> --type <tipo> --subject "<asunto>" --body "<body>" --json

   # Confirmar recepción (ack)
   orca orchestration check --terminal <coordinator_terminal> --ack <delivery_id> --json
   ```

5. **Liberación de workers al finalizar su tarea:**
   ```powershell
   orca orchestration worker-release --dispatch <dispatch_id> --json
   ```

### Navegación y Computer Use con Orca

```powershell
orca status --json                        # verificar estado del runtime
orca tab list --json                      # listar pestañas del navegador de Orca
orca goto --url "http://127.0.0.1:5173/"  # navegar a la app en el navegador de Orca
orca snapshot                             # inspeccionar árbol de accesibilidad y elementos
orca click --element <ref>                # interactuar con elementos
orca eval --expression "<js>"             # evaluar expresiones en la página
```

### Reglas de Orquestación:
- **No trabajar en solitario**: Delegar tareas pesadas, refactors y revisiones de QA a workers supervisados (`opencode`, `antigravity`) en pestañas visibles de Orca.
- **Monitorear sin encuestas infinitas**: Usar `orca orchestration check --wait` y `orca terminal read` para seguir el progreso del worker.
- **Liberar recursos**: Usar `orca orchestration worker-release` una vez asentada la tarea.
- **Usar exclusivamente Orca**: No utilizar herramientas externas no autorizadas.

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
