# qa/ — Arnés de Pruebas Automatizadas de Mefisto CRM

Control de calidad con un **navegador real headless controlado por CDP**
(Chrome DevTools Protocol) vía WebSocket nativo de Node 22, sin dependencias
adicionales.

## Cómo se corre el QA del frontend

El arnés se ejecuta contra el **build de producción**, no contra el dev server:
así se prueba exactamente el bundle que se despliega.

```powershell
cd frontend
npm install
npm run build
npx vite preview --host 127.0.0.1 --port 4173 --strictPort
```

En otra terminal, desde la raíz del repo:

```powershell
node qa\qa-frontend.mjs
```

Para apuntar a otra URL:

```powershell
$env:QA_URL="http://127.0.0.1:5173/"; node qa\qa-frontend.mjs
```

Código de salida: `0` si todo pasa, `1` si algún check falla.

## Qué verifica `qa-frontend.mjs` (30 checks)

**Montaje e integridad de datos**
- Header montado, 6 columnas de etapas renderizadas.
- Sin deals huérfanos: todo `stageId` de `localStorage` existe en la lista de etapas.

**Tics de IA**
- Cero nodos de texto con `text-transform: uppercase`.
- Tabs sin prefijos `#1`, `#2`, …
- Tabs en *sentence case* (sin palavras en mayúsculas sostenidas).
- Sin `letter-spacing` extremo (> 1.6px) en tabs ni encabezados.

**Tipografía**
- `h1` ≥ 24px y título de card ≥ 15px, medidos con `getComputedStyle`.
- Familia sans tipográfica efectivamente cargada (Inter).
- Cero textos legibles por debajo de 11px.

**Drag & drop del pipeline**
- `dragstart` publica el id del deal en el `dataTransfer`.
- `dragover` es cancelable (el drop queda habilitado).
- Aparece el feedback visual "Soltar aquí en …".
- El drop mueve la card a la columna destino y **persiste tras recargar**.

**Avance rápido y flujo de pérdida**
- El botón "Avanzar" avanza exactamente una etapa y no abre el modal de detalle.
- El drop en "Cierre Perdido" pide el motivo, y confirmarlo mueve el deal.

**Métricas de forecast**
- "Comprometido" y "Mejor caso" coinciden con lo recalculado desde `localStorage`.

**Robustez**
- Navegación por las 5 tabs, sin overflow horizontal a 1440 / 1024 / 390px,
  toggle de tema oscuro y 0 errores de consola.

## Nota sobre el drag & drop en headless

El gesto nativo de arrastre **no es reproducible** vía `Input.dispatchDragEvent`
de CDP: en headless el evento `dragstart` nunca llega al DOM (solo se observan
`dragenter` / `dragover` / `dragleave`), por lo que un test basado en coordenadas
falla siempre y no dice nada sobre la app.

Por eso el arnés despacha `DragEvent` + `DataTransfer` reales sobre los nodos,
dejando un margen entre fases para que React vuelque su estado. Eso ejercita los
handlers reales (`handleDragStart` → `handleDragOver` → `handleDrop` →
`handleStageTransition`) y la persistencia. Si algún día se quiere probar el
gesto de navegador de punta a punta, hace falta Playwright con un navegador
real, no headless con CDP crudo.
