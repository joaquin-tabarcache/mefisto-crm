# DESIGN V2 — Mefisto CRM × Hermes landing (AUTORITATIVO, supersede DESIGN_BRIEF.md)

> V1 (oscuro dorado mitológico) CANCELADA por el dueño. Esta V2 es la única
> dirección válida. Vocabulario 100% negocio, cero mitología.

## 1. Referencia exacta (screenshot Hermes Agent)

- Fondo **papel claro** marfil `#F5F3EC`, texto **tinta casi negra** `#141414`.
- Acento único: **azul grabado** `#2323FF` (links, eyebrows, bordes, CTA sólido con texto blanco).
- Nav superior: links chicos a izquierda y derecha, logo al centro, botón azul a la derecha.
- Secciones editoriales con **eyebrow numerado**: `#1 PIPELINE`, `#2 CLIENTES`, `#3 REPORTES`.
- Titulares display **condensados** grandes; cuerpo legible; cards con imagen duotono azul.
- Sin sombras pesadas: bordes finos de 1px, grillas visibles, aire editorial.

## 2. Tokens

```css
/* light (default) */
--paper: #F5F3EC; --ink: #141414; --blue: #2323FF; --blue-ink: #1A1AD6;
--line: #D8D4C6; --card: #FFFFFF; --muted: #5B574A;
/* dark */
--paper: #0E0E14; --ink: #F2EFE4; --blue: #5B5BFF; --blue-ink: #8B8BFF;
--line: #2A2A38; --card: #171722; --muted: #A7A396;
```

Tipografías: display `'Oswald', 'Archivo Narrow', sans-serif` (condensada, peso 500-600);
cuerpo `'Inter', sans-serif`. Google Fonts con fallback sistema.

## 3. Micro-interacciones estilo bencho.dev (portar a vanilla, al menos 4)

1. **Palette/press** → switch claro/oscuro en el header (persistir `localStorage`, respetar `prefers-color-scheme`).
2. **Tilt card/hover** → cards de deal con tilt 3D sutil siguiendo el mouse.
3. **Slide to confirm/drag** → cerrar deal como ganado con slider de confirmación en el modal.
4. **Inline confirm/press** → archivar/eliminar deal con confirmación inline en 2 pasos.
5. (Plus si da tiempo) **Heat map/hover** → mapa de calor de actividad en Reportes; **Notify** → toasts (ya existen, mantener estilo V2).

## 4. Vocabulario permitido vs prohibido

- ✅ Pipeline, Etapa, Negociación, Propuesta, Cierre, Ganado, Cliente, Contacto, Empresa, Reporte, Tasa de cierre, MRR, Actividad.
- ❌ PROHIBIDO: ágora, templo, oráculo, ofrenda, juicio, panteón, censo, aliados, crónica, tratado, polis, ΜΕΦΙΣΤΟ, emojis de etapa (🔭⚖️⚡🌿🔮📜🏛️). Marca: `MEFISTO` en texto plano + monograma geométrico `M.` en azul.

## 5. Layout (una página, mismos datos: 12 clientes, 8 deals)

```
Header (MEFISTO izq, nav centro: Producto/Clientes/Reportes/Docs, toggle tema + botón azul "Ver demo")
Hero (eyebrow, titular condensado, sub, 3 métricas, CTA azul + secundario)
#1 PIPELINE — kanban 4 etapas (Prospección, Negociación, Propuesta, Cierre/Ganados)
#2 CLIENTES — tabla con búsqueda, filtro por estado, modal detalle + slide-to-confirm
#3 REPORTES — barras CSS/SVG + heatmap actividad + insights en lenguaje negocio
Footer (marca, columnas links, nota demo)
```

Imágenes duotono: recrear el efecto grabado azul SOLO con CSS/SVG
(`filter: grayscale + mix-blend-mode: multiply` sobre patrones/SVG propios, sin assets externos).

## 6. No negociable (igual que antes)

Misma funcionalidad que V1 (búsqueda, filtro, drag&drop + botones teclado, modal
con focus-trap + Esc, métricas reactivas), AA, responsive, cero dependencias salvo fonts.
Solo tocar: `index.html`, `styles.css`, `app.js`.
