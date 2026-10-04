# QA + Code Review — Mefisto CRM (por opencode, rol reviewer/tester)

Actualizado 2026-10-04 (post-revert de Particles + fix de PullToRefresh).
Orquestado con Herdr (workspace `w5`, tab `mefisto-crm`): `mefisto-backend` en `w5:p6`,
`mefisto-frontend` en `w5:p7` (agy / Gemini 3.8 Flash). QA con Edge headless + CDP.

## Veredicto: APROBADO (con 1 componente revertido y 3 bugs de PullToRefresh corregidos)

---

## 1. Particles — REVERTIDO (rompía la página)

**Síntoma:** la página quedaba con el hilo principal bloqueado; cualquier `Runtime.evaluate`
por CDP daba timeout, mientras `about:blank` respondía normal. Para el usuario: página colgada.

**Causa raíz (diagnosticada, no supuesta):** `generateHexGridPoints()` calcula el espaciado
hexagonal a partir del área de la forma. Con el canvas en 0×0 en el primer tick
(`minDim = 0` → `area = 0` → `targetSpacing = 0` → `dy = 0`), el bucle
`for (let y = -bounds; y <= bounds; y += dy)` avanza de a 0 px: **bucle infinito síncrono**.
No es una animación pesada, es un `while(true)` en el arranque.

**Revertido por pedido del dueño:** fuera `BenchoParticles` de `motion.js`, el `<aside>` del
hero en `index.html`, el init en `app.js` y todo el CSS `.hero-*`/`.particles-*`.
Verificado: 0 referencias restantes, 0 `<canvas>` en el DOM, 62 fps.

> Si vuelve a pedirse, el arreglo es una guarda: no muestrear hasta que
> `this.width > 0 && this.height > 0` (o clamar `Math.max(spacing, 0.5)`), que es exactamente
> lo que Bencho evita al medir con `isPointInPath` sobre un canvas ya dimensionado.

---

## 2. PullToRefresh — 3 bugs encontrados y corregidos (estaba muerto)

No funcionaba en ningún caso. Los tres, con evidencia:

| # | Bug | Por qué | Fix |
|---|---|---|---|
| 1 | **Ilegible por guard de scroll** | `handleStart` exigía `window.scrollY <= 15`, pero `#pipeline` está a ~560px del inicio del documento: la única forma de tocarlo es haber scrolleado, justo lo que el guard prohibía | El guard es ahora sobre la **sección**: `rect.top` entre −8 y 24 px |
| 2 | **Zona de inicio tapada** | El nav sticky mide 69px y cubría exactamente los primeros 72px de la sección → el `pointerdown` caía en un `<a>` y se rechazaba | Banda válida medida: 74px (fin del nav) a 190px (antes de las cards, que arrancan en ~216px) |
| 3 | **El 2º pull moría siempre** | El 1º pull **seleccionaba texto**; el 2º arrancaba sobre esa selección y el navegador intentaba arrastrar el texto → `pointercancel` en el primer píxel | `user-select: none` durante el gesto + `getSelection().removeAllRanges()` al tomar el puntero |

Además se corrigieron, de paso:
- **Umbral inalcanzable:** `resistance 0.42` × `threshold 65` pedía ~155px de dedo.
  Ahora goma saturating de Bencho (`R=420`, `threshold=58`): arma con ~70px.
- **Sin captura de puntero:** `mousedown`+`touchstart` con `mousemove` en `window`; ahora
  Pointer Events + `setPointerCapture` + `lostpointercapture` + deadzone de 5px y eje dominante
  (vertical = pull, horizontal = drag de card). El drag del kanban sigue funcionando.
- **Ruta de teclado:** `Enter`/`Espacio` sobre la región (agrega `tabindex="0"`, `role`,
  `aria-label`). Antes era inalcanzable por teclado.

---

## 3. Lo que quedó verificado (con yendo por CDP, no a ojo)

| Componente | Resultado |
|---|---|
| **Sonido en drag** | `dragstart` → pitch 1.0 · `dragover` → tick 0.78 con throttle real (10 eventos en <400ms → 1 tick) · `drop` → pitch 1.38. Total `[1, 0.78, 1.38]` |
| **Mute** | Alterna, persiste en `localStorage`, cambia icono (`is-muted`) |
| **EyeTracker (mascota)** | Pupilas siguen al cursor en las 4 direcciones + diagonal: `(±4.2, 0)`, `(0, ±4.2)`, `(2.97, 2.97)` |
| **Assignees** | 4 avatares, equipo real, cambio de responsable functioning, foco al abrir el modal |
| **Tema claro/oscuro** | Toggle + `localStorage`, tokens `--ink`/`--ink-rgb` cambian |
| **Drag del kanban** | Mueve deals entre columnas (2/2/2/2 → 1/2/2/3) sin pelearse con el pull |
| **Performance** | 62 fps en reposo, 61 fps durante interacción. 0 errores JS |
| **A11y** | 0 img sin alt, 0 botones sin nombre, 5 landmarks, sin overflow horizontal (1440px y 390px) |

---

## 4. Pendientes /aturity

🟡 El único 404 es `favicon.ico` — trivial pero ensucia la consola.
🟡 `Particles` queda disponible para reintentar con la guarda de dimensiones.
🟡 La demo sigue siendo vanilla sin tests; el `ARCHITECTURE.md` ya exige contract tests
cuando exista API real.
