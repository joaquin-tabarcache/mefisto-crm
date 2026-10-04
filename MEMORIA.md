# MEMORIA — Mefisto CRM

> **Este es el archivo para retomar el proyecto.** Si acabás de reinstalar opencode o cambiar de
> modelo, leé esto primero. Está en el repo (GitHub lo respalda), no depende de nada local.

Última actualización: 2026-10-04 · commit `fea8446` · rama `main`

---

## 0. Arranque en 5 minutos

```powershell
cd "C:\Users\joata\Escritorio\Proyectos\Mefisto CRM"
git pull
herdr tab list --workspace w5          # el tab del proyecto es "mefisto-crm" (w5:t5)
herdr agent list                       # mefisto-backend y mefisto-frontend deberían estar
```

Si los agentes no están (Herdr los perdió), se levantan de nuevo:

```powershell
herdr pane split --current --direction right --cwd "$PWD" --no-focus
herdr agent start mefisto-backend --kind agy --pane <pane-id>
herdr agent start mefisto-frontend --kind agy --pane <pane-id>
```

Después: leer `AGENTS.md` (contrato de trabajo) y `QA_REPORT.md` (estado real y bugs).

---

## 1. Qué es

**Mefisto CRM** — demo estática de un CRM B2B (HTML + CSS + JS vanilla, sin build, sin
dependencias) más una especificación de arquitectura pensada a futuro. Se decidió sin build a
propósito: es una maqueta que se abre y se lee, no un producto.

- **Directriz visual vigente:** `DESIGN_V2_HERMES.md` (papel marfil, tinta negra, un acento azul).
- `DESIGN_BRIEF.md` es la **V1 anulada** (oscuro dorado, mitológica). Está como historial, no manda.
- **Vocabulario: 100% negocio.** Prohibido ágora, templo, oráculo, ofrenda, juicio, panteón,
  aliados, crónica, polis, ΜΕΦΙΣΤΟ y emojis de etapa. Esto ya se aplicó hasta la arquitectura,
  incluidos los identificadores normativos.

---

## 2. Archivos

| Archivo | Qué es | Dueño |
|---|---|---|
| `index.html` | estructura y contenido, hero + #1 Pipeline + #2 Clientes + #3 Reportes | frontend |
| `styles.css` | design system en tokens CSS, tema claro/oscuro, responsive | frontend |
| `app.js` | datos mock (12 clientes, 8 deals), render, estado, drag & drop, modal, filtros | frontend |
| `motion.js` | micro-interacciones de bencho.dev en vanilla (sonido, mascota, assignees, pull) | frontend |
| `ARCHITECTURE.md` | bounded contexts, hexagonal, event-driven + CQRS, modular monolith → microservicios, 3 ADR | backend |
| `DESIGN_V2_HERMES.md` | dirección de diseño vigente | coordinator |
| `QA_REPORT.md` | estado real de pruebas y bugs encontrados | coordinator (QA) |
| `AGENTS.md` | contrato entre agentes: qué toca cada uno, reglas de git, qué exige el QA | coordinator |
| `qa/` | harness de pruebas con navegador headless (ver `qa/README.md`) | coordinator (QA) |
| `.agents/` | personalidades de agente de agency-agents (MIT) | todos |
| `bencho-perk.wav` | el sonido de agarre de tarjeta, lo aportó el usuario | — |

---

## 3. Git

**Repo privado:** https://github.com/joaquin-tabarcache/mefisto-crm
Cuenta: `joaquin-tabarcache` · rama `main` · 13 commits · tags `v0.1.0` y `wip/pre-particles`

```powershell
git switch -c feat/nueva-cosa    # rama corta desde main
git tag wip/antes-del-refactor   # antes de algo grande: volver atrás es gratis
git revert <sha>                 # deshacer un commit puntual
git checkout wip/pre-particles   # volver a un estado concreto
```

**Reglas** (están en `AGENTS.md` y en el agente `git-workflow-master`):
Conventional Commits · un commit hace una cosa · nunca force-push a una rama compartida
(solo `--force-with-lease` a una propia) · rebasear antes de PR · **el QA corre antes de commitear**.

Dos cosas que costaron sangre y conviene no repetir:

- `gh repo create --push` **solo sube la rama, no los tags**. Después: `git push origin --tags`.
- El repo se inicializó con historia manufactured-atómica: cada archivo en su propio commit,
  para que `git revert` de un archivo no se lleve otros abajo.

---

## 4. Personalidades de agente

Viven en `.agents/` (proyecto) y `~/.agents/agents/` (global, para cualquier proyecto).
**Cada agente lee la suya completa antes de actuar.**

| Archivo | Rol |
|---|---|
| `engineering-backend-architect.md` | backend / arquitectura |
| `engineering-software-architect.md` | backend / DDD y trade-offs |
| `engineering-frontend-developer.md` | frontend / UI, a11y, performance |
| `engineering-rapid-prototyper.md` | frontend / velocidad de demo |
| `engineering-code-reviewer.md` | code review |
| `engineering-git-workflow-master.md` | ramas, commits, tags, worktrees, bisect |

Fuente: https://github.com/msitarzewski/agency-agents/tree/main/engineering (MIT).
Para actualizar uno: bajar el crudo de
`https://raw.githubusercontent.com/msitarzewski/agency-agents/main/engineering/<archivo>.md`
y commitear `chore(agents): actualizar <archivo>`.

**El motor de los agentes es `agy` (Antigravity CLI), que corre Gemini.** Para Gemini el
comando es `agy`. La skill de Herdr tiene `gemini` como kind pero acá nunca se usó: `agy` es el
que anda y el que ya tiene la sesión iniciada.

---

## 5. Orquestación con Herdr

Herdr es el multiplexer: los agentes viven en panes y se manejan por CLI/socket.

**Estado al momento de escribir esto** (puede cambiar: `herdr workspace list`):

```
workspace  w5  "Mefisto CRM"   ← el del proyecto
tab        w5:t5  "mefisto-crm" ← los agentes
  pane w5:p6  mefisto-backend   (agy, idle)
  pane w5:p7  mefisto-frontend  (agy, idle)
```

Comandos:

```powershell
herdr agent prompt <nombre> "<instrucción>" --wait --timeout 300000
herdr agent read <nombre> --source recent-unwrapped --lines 40
herdr agent get <nombre>          # estado: idle / working / blocked / done
herdr pane run <pane-id> "comando"
herdr pane read <pane-id> --source recent-unwrapped --lines 120
```

**Trampas que ya se Pagaron:**

1. **Siempre `--wait`.** Sin él el prompt se pierde en silencio (no hay actividad observable).
2. **`--wait` devuelve `done` antes de que el agente termine** si el agente ya estaba working.
   Trackea estado de vida, no el turno. Si llega `done` y el `git diff` está vacío: **no pasó
   nada todavía**, hay que `agent read` y `agent wait` de nuevo.
3. **Nunca correr `herdr` pelado** (lanza el TUI). Para descubrir, `herdr --help` y `herdr <grupo>`.
4. **Los IDs se leen del JSON de respuesta**, nunca se calculan.
5. `idle` y `done` = listo para input. `blocked` = está pidiendo aprobación (preguntarle al
   usuario, no contestar solo). `unknown` = presente pero no clasificado; no es "terminó".
6. La skill de Herdr está en `~/.agents/skills/herdr/SKILL.md`; también `herdr --skill`.

Docs: https://herdr.dev/docs · para agentes: https://herdr.dev/agent-guide.md · https://herdr.dev/llms.txt

---

## 6. QA — cómo testear de verdad

Script completo en `qa/README.md`. Lo esencial: **navegador headless por CDP**, no chequeos de
texto. El smoke es `node qa\qa.mjs` con el servidor y Edge ya levantados.

Checks obligatorios antes de commitear: 0 errores de consola · hilo principal libre · interacciones
reales (drag, pull, modal, tema, mute) · 0 overflow horizontal en 1440 y 390 · ≥55 fps ·
`node --check` en cada `.js`.

**La señal clave:** un `Runtime.evaluate` que **da timeout** significa hilo principal
bloqueado, no lento. Sospechá de un bucle con paso cero.

---

## 7. Decisiones de diseño (para no re-litigarlas)

- **Estética:** papel marfil `#F5F3EC`, tinta `#141414`, acento único `#2323FF`. Display
  condensada (Oswald) + Inter. Eyebrows numerados estilo Hermes (`#1 PIPELINE`). Bordes finos
  de 1px, sin sombras pesadas.
- **Tokens Bencho ya mapeados** (no redefinirlos): `--bg→--paper`, `--ink`/`--fill-on`→`--ink`,
  `--card`/`--fill-slab`→`--card`, `--pane-edge`→`--line`, `--ink-rgb` = `20, 20, 20` claro /
  `242, 239, 228` oscuro, `--ok` = `#12b055`/`#3ce085`, `--ember` = `#e8552a`/`#ff7a4d`.
- **Micro-interacciones de bencho ya portadas:** theme switch, tilt card, slide-to-confirm,
  inline confirm, heat map, EyeTracker (mascota), Assignees, PullToRefresh.
- Todo respeta `prefers-reduced-motion`. Todo con ruta de teclado.

---

## 8. Bugs ya encontrados — causas raíz, para no repetirlas

**Particles (bencho) — REVERTIDO, no volver a portar sin el guard.**
`generateHexGridPoints()` calculaba el paso del hex-grid a partir del área. Con el canvas en
0×0 en el primer tick: área 0 → paso 0 → `for (y += 0)` **bucle infinito síncrono**. Colgó la
página entera. Si se reintenta: no muestrear hasta que `width > 0 && height > 0`, o clamar
`Math.max(spacing, 0.5)`.

**PullToRefresh — 3 bugs, corregidos:**
1. Guard `window.scrollY <= 15` lo hacía inalcanzable (el pipeline está a 560px del inicio).
   Ahora el guard es sobre la sección: `rect.top` entre −8 y 24.
2. El nav sticky (69px) cubría la zona de inicio. Banda válida medida: **74px a 190px**
   (las cards arrancan en ~216px).
3. El primer pull **seleccionaba texto**; el segundo moría con `pointercancel` al arrancar sobre
   esa selección. Fix: `user-select: none` durante el gesto + `getSelection().removeAllRanges()`.

Además: umbral era inalcanzable (resistance 0.42 × threshold 65 = 155px de dedo) → ahora goma
saturating `R=420`, `threshold=58` (arma con ~70px); Pointer Events + `setPointerCapture` +
deadzone de 5px con eje dominante, para que el pull y el drag de cards no se peleen.

**Nomenclatura de ARCHITECTURE.md:** la mitología estaba en los *identificadores normativos*
(schemas `agora`/`templo`/`oracle_bi`, enum `PANTEON_WON`, roles `Archon`/`Strategos`), no solo
en la prosa. Si se toca ese archivo, no reintroducirlos.

---

## 9. Trampas del entorno (Windows + PowerShell)

- `set -e` no es un comando válido en PowerShell (rompe la invocación).
- `git grep -E "a|b"` con caracteres especiales: las comillas y el `|` los come PowerShell.
  Usar comillas simples o escapar.
- `python -m http.server --directory "path con espacios"` **no funciona** vía `Start-Process`;
  usar `-WorkingDirectory` con la ruta entre comillas.
- El shell de las herramientas es **pwsh** (no cmd): no hay `grep`, ni `head`, ni `printf`.
  Usar `Select-Object -First N`, `Get-Content`.
- `gh auth login` es interactivo y abre browser: **no lo puede correr el agente**, lo hace el usuario.

---

## 10. Links

**Del usuario, para este proyecto:**
- Personalidades de agente: https://github.com/msitarzewski/agency-agents/tree/main/engineering
- Micro-interacciones (fuente de Particles, EyeTracker, Assignees, PullToRefresh): https://bencho.dev/
  Licencia: https://bencho.dev/licence (MIT — se pueden portar, hay que conservar los comentarios)
- Estética de referencia: https://hermes-agent.nousresearch.com/
- Repo: https://github.com/joaquin-tabarcache/mefisto-crm

**Herramientas:**
- Herdr: https://herdr.dev/ · docs https://herdr.dev/docs ·
  guía para agentes https://herdr.dev/agent-guide.md · https://herdr.dev/llms.txt
- Skill de herdr instalada con: `npx skills add herdrdev/herdr --skill herdr -g -y`

---

## 11. Pendientes

1. **404 de `favicon.ico`** — único error de consola que queda. Trivial.
2. **Particles** — reintentable con el guard de dimensiones (ver §8).
3. **Sin tests automatizados** — esperable en demo vanilla; `ARCHITECTURE.md` ya exige contract
   tests cuando exista API real.
4. Los agentes quedan `idle` en `w5:p5`; si Herdr los levanta como panes sin nombre,
   `herdr agent rename <pane-id> mefisto-frontend`.

---

## 12. Cómo trabaja el usuario

- Habla español rioplatense ("che", "vos"). Responder en español, conciso.
- **Quiere que le digan los fallos, no que los tapen.** El patrón que funcionó: delegar al
  agente → testear de verdad → reportar el bug exacto con su causa → iterar hasta que pase.
- Reportó "lo veo feo" sobre la demo. **El juicio estético es el suyo**: la V1 oscura y la
  mitología se fueron porque no las pidió, aunque cumplieran con "estética de Antigua Grecia".
  Lo que pidió fue algo con la estética del sitio de Hermes, no un tema griego.
- Pidió explícitamente no perder esta charla al reinstalar opencode: de ahí este archivo.
- Valora el rollback: pidió explícitamente poder dar pasos atrás sin perder tiempo. Por eso git,
  tags y el harness de QA están antes que las features.
- Driver de agentes: `agy` / Antigravity CLI con Gemini.
