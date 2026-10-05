# qa/ — harness de pruebas de Mefisto CRM

La demo es vanilla, sin test runner. El QA es **un navegador real headless manejado por CDP**
(Chrome DevTools Protocol), no chequeos de texto. Los scripts usan solo el `WebSocket` nativo
de Node 22: no hay dependencias que instalar.

## Cómo se corre

Dos procesos: un servidor estático y un navegador con puerto de debugging.

```powershell
# 1. servir la demo (desde la raíz del proyecto)
python -m http.server 8130

# 2. abrir Edge headless con CDP
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
& $edge --headless=new --disable-gpu --remote-debugging-port=9222 `
  --user-data-dir="$env:TEMP\opencode\edgeprof" --no-first-run `
  --window-size=1440,1000 about:blank

# 3. correr las pruebas
node qa\qa.mjs       # smoke completo: errores, sonido, modal, assignees, tema, a11y, fps
node qa\qa-pull.mjs  # regresión del pull-to-refresh
node qa\qa-pull-traza.mjs   # traza evento por evento del gesto (debug)
```

## Qué mira cada script

**`qa.mjs`** — errores de consola y excepciones · que el hilo principal esté libre ·
drag & drop de deals entre columnas · modal y assignees · pull-to-refresh táctil y teclado
(inerte con mouse) · tema claro/oscuro · a11y (alt, nombres de botón, overflow) ·
responsive 1440 y 390 · fps.

**`qa-pull.mjs`** — pull corto no arma · pull largo arma y refresca · con la sección abajo no
arma · el drag de las cards sigue vivo · ruta de teclado · el nav sticky bloquea la banda.

**`qa-pull-traza.mjs`** — vuelca `pointerdown/move/up/cancel` + altura del indicador. Es el
script que descubrió que el segundo pull moría por `pointercancel` (selección de texto).

## La señal que más importa

`Runtime.evaluate` que **devuelve timeout** = hilo principal bloqueado. No es lentitud, es un
bucle infinito. Pasó con Particles y casi se pasó por alto: el síntoma real fue que *la página
entera* dejaba de responder. Si un `evaluate` cuelga, sospechá de un bucle con paso cero.

## Selectores reales de la demo

```
.deal-card              card de opportunity (draggable)
.kanban-col             columna, lleva data-stage
.card-view-btn          botón "Detalle" (abre modal)
.assignee-avatar-btn    avatar del selector de responsables
.bencho-ptr-indicator   indicador del pull-to-refresh
.theme-toggle-btn       botón de alternancia de tema claro/oscuro
#pipeline               sección del kanban (recibe tabindex=0 del PTR)
```

Ojo: `.deal-card` y no `.deal-detail-btn`; `data-stage` va en `.kanban-col`, no en la card.
Un `getBoundingClientRect()` que devuelve algo inesperado casi siempre es un selector viejo:
`document.elementFromPoint()` en la coordenada del gesto dice qué hay de verdad.

## Trampa del entorno

`scrollIntoView({behavior:'smooth'})` **no se completa en headless**. Para testear hay que
forzar el scroll y recién ahí leer coordenadas:

```js
window.scrollTo({ top: rect.top + window.scrollY - 3, behavior: 'instant' });
```

Si no, el test mide la página sin scrollear y parece que el componente no responde.
