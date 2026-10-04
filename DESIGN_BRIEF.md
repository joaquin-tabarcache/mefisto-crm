# DESIGN BRIEF — Mefisto CRM × Antigua Grecia (vibra Hermes Agent)

> Este brief lo deja el coordinador. El agente frontend lo expande a design system
> completo dentro de `styles.css` (variables CSS) y lo aplica en `index.html`.

## 1. Concepto

**"El ágora de tus clientes"**: un CRM que se siente como un templo griego —
orden, jerarquía, mármol y oro. Solemne pero usable. Oscuro como la página de
Hermes Agent, con oro olímpico como acento.

Nombre: **MEFISTO CRM**. Logo tipográfico con letra griega de apoyo:
`ΜΕΦΙΣΤΟ` como marca secundaria (ej: en header o footer).

## 2. Paleta (tokens obligatorios)

```css
--marble:   #F5F1E8;  /* mármol: texto principal sobre oscuro, fondos claros */
--obsidian: #0B0B0F;  /* obsidiana: fondo base, como Hermes landing */
--gold:     #C9A227;  /* oro olímpico: acentos, CTAs, bordes sagrados */
--bronze:   #8C6A2F;  /* bronce: estados secundarios, bordes suaves */
--laurel:   #4A7C59;  /* laurel: éxito / deals ganados */
--wine:     #7B2D26;  /* vino: peligro / deals perdidos, alertas */
--stone:    #1A1A22;  /* piedra: superficies elevadas (cards) sobre obsidian */
```

## 3. Tipografías

- **Display / headings**: `Cinzel`, serif (Google Fonts) — mayúsculas, letter-spacing amplio.
- **Cuerpo / UI**: `Inter`, sans-serif — datos densos legibles.
- Si no hay red en la demo: fallback `Georgia, 'Times New Roman', serif` para display.

## 4. Motivos griegos (usar al menos 3)

1. **Greca / meandro** (banda geométrica) como divisor entre secciones y borde de header/footer.
2. **Columnas**: sidebar o cards con capiteles — la tabla de deals como "templo" con columnas.
3. **Laurel**: corona vectorial (SVG inline) para el logo y badges de deals ganados.
4. **Mármol**: textura sutil con gradientes, nada de imágenes externas.
5. **Números romanos/griegos** para secciones del dashboard (I. Ágora, II. Templo, etc.).

## 5. Layout de la demo (una página)

```
Header (logo ΜΕΦΙΣΤΟ + nav + CTA dorado)
Hero (titular épico + 3 métricas: MRR, deals activos, win rate)
I. Ágora — pipeline kanban (4 columnas: Prospección, Ofrenda/Negociación, Juicio/Cierre, Panteón/Ganados)
II. Templo — tabla de clientes con búsqueda y filtro por estado
III. Oráculo — panel de insights (gráficos con divs/SVG, sin librerías)
Footer (greca + ΜΕΦΙΣΤΟ + nota de demo)
```

Todo con **datos mock en `app.js`** (12 clientes, 8 deals). Interactividad mínima real:
búsqueda, filtro, mover deals entre columnas (drag o botones), y un modal de detalle.
Sin frameworks, sin build: HTML + CSS + JS vanilla.

## 6. Accesibilidad y performance (no negociable)

- Contraste AA (oro sobre obsidiana ok, nunca bronce fino sobre negro para texto).
- Navegación por teclado en kanban y tabla, `aria-labels` en griego+español donde aporte.
- Lighthouse > 90: cero dependencias externas obligatorias salvo Google Fonts (con fallback).
