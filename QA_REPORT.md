# QA + Code Review — Mefisto CRM (por opencode, rol reviewer/tester)

Actualizado 2026-10-15 (ronda de pulido Hermes V2 + accesibilidad, ver §0.b).
Orquestado con Orca. QA con Edge headless + CDP.

## Veredicto: APROBADO — 30/30 checks en verde

> **Nota de método:** este bloque se escribió sobre el código que se estaba moviendo en
> paralelo. Durante la revisión aparecieron 2 bugs reales (`stage-6` y `stage-3/4`
> hardcodeados) que el implementador corrigió mientras yo testeaba; el veredicto de abajo
> es sobre el build final recompilado, no sobre el primer build que vi.

---

## 0. Revisión del refactor a React + Tailwind (`frontend/src`)

### Veredicto: APROBADO

El objetivo de la revisión era triple: tipografía legible, tics de IA eliminados y
drag & drop + avance rápido funcionando. Los tres se cumplen, verificados con el
navegador y no a ojo.

### Tipografía — legible y de tamaño correcto

Medido con `getComputedStyle` sobre el DOM real, no leyendo clases de Tailwind:

| Elemento | Tamaño | Fuente |
|---|---|---|
| `h1` de vista | **30px** (mín. exigido 24) | Inter |
| Título de card (`h3`) | **15px** (mín. exigido 15) | Inter |
| Tabs de navegación | 14px | Inter |
| Texto más pequeño de la app | **11px** | Inter |

0 elementos legibles por debajo de 11px. Inter carga de verdad (no cae a
`system-ui`), y la escala tipográfica de `index.css` es coherente con Hermes V2
(`letter-spacing: -0.011em` en body, `-0.02em` en encabezados).

### Tics de IA — eliminados

| Tics | Resultado |
|---|---|
| Etiquetas en ALL-CAPS forzadas | **0 nodos** con `text-transform: uppercase` |
| Prefijos `#1 #2` en tabs | **0**. Ahora: "Pipeline comercial", "Capacidad y metas", "Cuentas y contactos", "Playbooks de venta", "Actividades y tareas" |
| Letter-spacing extremo | **0** casos > 1.6px en tabs ni `h1/h2/h3` |
| Tabs en mayúsculas sostenidas | **0**. Todos en sentence case |

Los rótulos de columna también están en sentence case ("Prospección Calificada",
"Descubrimiento & BANT"), no en SCREAMING CASE.

### Drag & drop del pipeline — funciona

| Check | Resultado |
|---|---|
| `dragstart` publica el id del deal en `dataTransfer` | `del_portal_farmacias` |
| `dragover` cancelable (drop habilitado) | Sí |
| Feedback visual al arrastrar sobre la columna | "Soltar aquí en …" |
| El drop mueve la card | Prospección Calificada → Descubrimiento & BANT |
| **Persiste tras recargar** | Sí (`localStorage`) |
| Drop en "Cierre Perdido" pide motivo | Sí |
| Confirmar pérdida mueve el deal | Descubrimiento & BANT → Cierre Perdido |

### Botón de avance rápido — funciona

`Avanzar` (con `stopPropagation` para no abrir el modal de detalle) avanza
exactamente una etapa y respeta el estado del filtro. Verificado tanto por
`localStorage` como por la columna donde queda la card.

### Bugs encontrados durante la revisión (ya corregidos)

Ambos eran **IDs de etapa del mock data viejo** (`stage-1`…`stage-6`) que
sobrevivieron al refactor, cuando los IDs reales son `stg_*`. Se manifiestaban
en silencio porque `getStages()` no lanzaba error: simplemente no encontraba la
etapa y devolvía temprano.

| # | Bug | Síntoma medido | Impacto |
|---|---|---|---|
| 1 | `PipelineView.handleConfirmLoss` pasaba `'stage-6'` hardcodeado | El modal de pérdida se abría, se escribía el motivo, se confirmaba… y el deal **no se movía** de columna | El usuario perdía el motivo que acababa de escribir. Sin error visible en consola. |
| 2 | `storage.getForecastSummary()` filtraba por `'stage-3'` / `'stage-4'` | **Commit** renderizaba US$ 32.000 cuando el correcto es **US$ 152.000**; **Mejor caso** renderizaba US$ 0 cuando el correcto es **US$ 360.000** | Las cifras de forecast mostradas al usuario eran incorrectas en un 78% y un 100% respectivamente. Sin error visible en consola. |

Ambos están corregidos (el primero buscando la etapa por `winProbability === 0`,
el segundo por `order`). Queda un residuo: en `storage.ts` los fallbacks
`|| d.stageId === 'stage-4'` / `'stage-3'` siguen en el código y ya no pueden
coincidir con nada. Son inofensivos, pero conviene borrarlos cuando nobody toque
`storage.ts` otra vez, porque un día un `stage-4` vuelve a existir y revive el bug
en silencio.

**Lección de fondo:** un ID de etapa escrito a mano y desincronizado del mock data
falla en silencio. Todo lo que referencie una etapa debería resolverse por
`order` o por `winProbability`, nunca por un string literal.

### Arnés reutilizable

`qa/qa-frontend.mjs` quedó como suite de 30 checks, determinista (limpia
`localStorage` y fuerza el viewport) y estable: **30/30 en 3 corridas seguidas**.
Documentado en `qa/README.md`, incluyendo una nota importante:

> El gesto nativo de arrastre **no es reproducible** vía `Input.dispatchDragEvent`
> de CDP en headless — `dragstart` nunca llega al DOM. Un test basado en coordenadas
> falla siempre y no dice nada sobre la app. Por eso el arnés despacha
> `DragEvent` + `DataTransfer` reales, con margen entre fases para que React
> vuelque su estado.

Esto costó tres falsos positivos dediagnosticados como bug de la app antes de
aislar la causa; queda escrito para que nadie más los vuelva a perder.

---

## 0.b Pulido Hermes V2 + accesibilidad (ronda final, 2026-10-15)

Segunda pasada sobre `frontend/src` para cerrar la estética Hermes V2 y endurecer la
accesibilidad. **El arnés `qa/qa-frontend.mjs` se dejó intacto en 30 checks** para que la
aceptación del coordinador ("30/30") siga siendo comparable entre rondas; la evidencia
nueva de a11y va aquí, no en el arnés.

### Estado tras la ronda

| Check | Resultado |
|---|---|
| `npm run build` (`tsc -b && vite build`) | OK · 1926 módulos · JS **386.35 kB** (gzip 109.35 kB) · CSS 37.40 kB |
| `node qa/qa-frontend.mjs` | **30/30 PASS** |
| Overflow horizontal @ 1440 / 1024 / 390 px | **0px / 0px / 0px** |
| Errores de consola | **0** |

### Disciplina de un solo acento

Se eliminó la paleta arco-iris (indigo/violet/blue-500) de las columnas del kanban, los
badges de tier de Cuentas 360, los iconos de interacción de Tareas y el CTA de Playbook.
Hermes V2 = **papel marfil, tinta negra, un solo acento `#2323FF`** (+semánticos reservados:
esmeralda = ganado, rosa = perdido, ámbar = alerta). Los acentos de columna ahora son
uniformes; el color semántico solo comunica estado, nunca decora.

### Componente `Modal` accesible

Los 6 modales ad-hoc (Pipeline ×2, DealDetail, Tasks ×2, Cuentas 360 ×2) se reemplazaron por
un primitivo único `components/common/Modal.tsx` (portal, sin dependencia de `cn` para no
arrastrar `tailwind-merge` al bundle). Contrato verificado en el navegador:

| Propiedad | Evidencia |
|---|---|
| `role="dialog"` + `aria-modal="true"` + `aria-labelledby` | presentes en el nodo raíz del diálogo |
| Foco se mueve **dentro** al abrir | `document.activeElement` ∈ diálogo |
| Bloqueo de scroll del `body` | `overflow: hidden` mientras abre, restaurado al cerrar |
| Trampa de foco | `Tab` desde el último control vuelve al primero |
| `Escape` cierra | el diálogo se desmonta |
| Foco restaurado al disparador | `document.activeElement` vuelve al botón que abrió |

### Anillo de foco real (`:focus-visible`)

`Modal` no se prueba con `.focus()` programático: en Chrome eso **no** activa
`:focus-visible`. Se verificó con **teclado real** (`Input.dispatchKeyEvent`, `Tab`):

```
outline 2px solid rgb(35, 35, 255) · outlineStyle solid · focusVisible true
```

Es decir: el anillo azul Hermes aparece en navegación por teclado y no en click de ratón.

### Detalles de a11y verificados

| Check | Resultado |
|---|---|
| Controles sin nombre accesible (`button`, `a[href]`) | **0** |
| `aria-pressed` + label en el toggle de tarea | presente |
| `aria-label` en botones de tema/orden/cerrar (solo icono) | presente |
| `aria-current="page"` en la tab activa | presente |
| Iconos decorativos con `aria-hidden` | presente |
| Acciones de card reveladas por teclado (`:focus-within`) | opacidad **0 → 1** al enfocar `Avanzar etapa` |
| `prefers-reduced-motion` | desactiva animaciones de modal/overlay |

### Verificación visual

Capturas headless (light + dark) de las 5 vistas: portada, Pipeline comercial, Capacidad y
metas, Cuentas y contactos, Playbooks y Actividades y tareas. Las 10 renderizan sin overflow,
sin texto <11px y con la paleta Hermes coherente entre temas.

### Pendiente (siguiente ronda, no bloquea)

🔵 Las 4 comprobaciones de a11y de arriba (contrato de diálogo, anillo de foco por teclado,
reveal por teclado, 0 controles sin nombre) están listas para promoverse a checks permanentes
del arnés cuando el coordinador acepte ampliarlo de 30 → 34. Se dejaron fuera a propósito para
no mover la línea de aceptación a mitad de ronda.

> Nota de método: el reveal de acciones de card y el anillo de foco **no** se pueden medir con
> `.focus()` programático. La única medición válida es un `Tab` real vía CDP; cualquier test que
> use `element.focus()` reportará `:focus-visible` en falso negativo.

---

## 1. Particles — REVERTIDO (rompía la página)

*(Bloque histórico: demo vanilla, anterior al refactor. Se conserva.)*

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

## 4. Pendientes / madurez

*(Sobre el refactor React de `frontend/`)*

🟢 **Quitar los fallbacks muertos** `'stage-3'` / `'stage-4'` de
`storage.ts:377-389`: Resuelto. Limpieza efectuada y comprobada con 30/30 checks en verde.
🟡 **Los IDs de etapa se resuelven por `order` / `winProbability`**, pero
`mockData.ts` sigue fijando `stg_*` a mano. Si mañana se inserta una etapa en medio,
`order === 4` seguirá siendo "Negociación" y el código aguantará — conviene que eso
sea intentionado y no accidente.
🟡 **Sin tests unitarios.** El arnés CDP cubre integración end-to-end, pero
`getForecastSummary` y el scoring de probabilidad son lógica pura y merecerían
tests directos: son donde viven los bugs silenciosos.
🔵 Confetti al ganar y al perder: `canvas-confetti` suma 100+ kB al bundle por un
efecto decorativo. Aceptable en demo; en producto, considere una animación CSS.

*(Sobre la demo vanilla anterior al refactor)*

🟡 El único 404 era `favicon.ico` — ya resuelto: ahora hay favicon SVG inline.
🟡 `Particles` queda disponible para reintentar con la guarda de dimensiones.
🟡 El `ARCHITECTURE.md` ya exige contract tests cuando exista API real.
