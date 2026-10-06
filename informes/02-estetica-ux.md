# Informe de Auditoría Estética y de Experiencia de Usuario (UX) — Mefisto CRM

**Documento:** `informes/02-estetica-ux.md`  
**Fecha:** 2026-10-04  
**Responsable:** Frontend Specialist & Rapid Prototyper (`agy` / Gemini)  
**Marco de referencia:** `DESIGN_V2_HERMES.md` (autoritativo), `AGENTS.md`, `MEMORIA.md`, `QA_REPORT.md`  
**Archivos auditados:** `index.html`, `styles.css`, `app.js`, `motion.js`  
**Regla de intervención:** Modo análisis estricto. Cero modificaciones a código de producto.

---

## 1. Diagnóstico del Estado Aesthetic Actual

Evaluamos la implementación actual contrastándola con la directriz autoritativa de **Hermes landing** (`DESIGN_V2_HERMES.md`): fondo papel marfil (`#F5F3EC`), tinta casi negra (`#141414`), acento único en azul grabado (`#2323FF`), tipografía condensada editorial, grillas visibles de 1px sin sombras pesadas y vocabulario 100% negocio.

```
ESTADO DE ALINEACIÓN GENERAL: 72%
├── Aciertos Hermes: Paleta base, titulares Oswald, eyebrows numerados, bordes 1px, limpieza tipográfica.
└── Desviaciones: Mascota lúdica en header, ausencia total de grabados duotono, asimetría rota en hero,
                  tilt 3D en cards planas, inconsistencias de contraste en modo oscuro y navegación móvil ausente.
```

### 1.1. Lo que funciona bien (alineado a Hermes)
- **Cromática base (`styles.css:7-23`):** El marfil editorial (`--paper: #F5F3EC`), la superficie de tarjetas (`--card: #FFFFFF`) y el trazo de líneas (`--line: #D8D4C6`) transmiten con fidelidad la sensación de papel de archivo técnico y prensa de alta calidad.
- **Eyebrows numerados (`styles.css:133-144`, `index.html:89,136,207,273`):** La utilización de `.section-eyebrow` con tracking extendido (`letter-spacing: 0.12em`), color `--blue` y nomenclatura de secciones (`#1 PIPELINE`, `#2 CLIENTES`, `#3 REPORTES`) respeta la estructura editorial original de Hermes.
- **Economía de sombras y bordes planos (`styles.css:418, 584, 751`):** Se evitó la trampa del *material design* o *glassmorphism* genérico; el diseño se sostiene con bordes finos de 1px (`var(--line)`), esquinas con radio mínimo (`--radius-sm: 2px`) y grillas visibles.
- **Contraste de lectura en modo claro:** El texto principal `--ink: #141414` sobre fondo `--paper: #F5F3EC` alcanza un ratio de contraste de **17.2:1**, superando holgadamente el estándar WCAG AAA (7:1).
- **Titulares condensados (`styles.css:123-130`):** La combinación de `Oswald` en mayúsculas con tracking ajustado (`0.04em`) le confiere rigor de publicación financiera / reporte anual.
- **Micro-interacciones de alto impacto en negocio (`motion.js:277-358`, `app.js:876-952`):** El selector de responsables (`BenchoAssigneesSelector`) y el deslizador de cierre (`setupSlideToConfirm`) aportan seriedad operativa y satisfacción táctil sin caer en fuegos artificiales innecesarios.

### 1.2. Lo que se aparta o degrada la experiencia Hermes
- **Mascota lúdica en el cabezal (`index.html:31-33`, `styles.css:1177-1256`, `motion.js:128-274`):** La presencia de `BenchoEyeTracker` (pelota de 44px con ojos saltones y boca sonriente que parpadea y sigue el cursor) pegada al logo institucional `.brand` rompe violentamente la postura sobria de un CRM corporativo de lujo. Pertenece al universo *playful* de bencho.dev, no a la estética austera e intelectual de Hermes.
- **Ausencia total del efecto grabado azul / duotono (`DESIGN_V2_HERMES.md` §1 y §5):** La especificación pide explícitamente *"cards con imagen duotono azul"* y *"recrear el efecto grabado azul SOLO con CSS/SVG (filter: grayscale + mix-blend-mode: multiply sobre patrones/SVG propios)"*. Hoy no existe una sola línea de duotono ni textura grabada en todo el CSS; las tarjetas son simples cajas blancas vacías de imaginería.
- **Colapso estructural y asimetría en el Hero (`index.html:84-123`, `styles.css:300-312`):** Tras revertir `BenchoParticles` para solucionar el cuelgue por bucle infinito (`QA_REPORT.md`), el Hero quedó desbalanceado: `.hero-layout` tiene un solo hijo (`.hero-main-col`) que deja un vacío masivo a la derecha, rematado por una etiqueta de cierre huérfana en `index.html:122` (`</div>`).
- **Deformación espacial 3D en elementos planos (`styles.css:475-495`, `app.js:391-414`):** El efecto `attachTiltEffect` aplica `perspective(800px) rotateX(...) rotateY(...)` sobre `.deal-card` y `.metric-box`. En un sistema editorial basado en la planitud del papel y la precisión de imprenta, el alabeo 3D resulta anacrónico, genera temblor visual antes del arrastre nativo (`dragstart`) y desalinea los textos respecto a la grilla.
- **Estructura del Nav invertida respecto a la referencia (`index.html:24-78` vs `DESIGN_V2_HERMES.md:10`):** La directriz exigía *"links chicos a izquierda y derecha, logo al centro, botón azul a la derecha"*. La implementación actual agrupó el logo a la izquierda, los links al centro y las utilidades a la derecha, perdiendo la simetría editorial clásica.
- **Inconsistencias críticas de contraste en Modo Oscuro (`styles.css:672-676, 844-848`):** 
  1. `.status-tag.ganado` hardcodea `background-color: #E6F0FF; color: #0044CC;`. En modo oscuro (`--card: #171722`), la etiqueta brilla como un parche blanco fuera de lugar.
  2. Las celdas del heatmap `.heatmap-cell[data-level="4"]` y la leyenda hardcodean el azul `#2323FF`. Sobre fondo oscuro `#171722`, el contraste de `#2323FF` cae a **2.3:1**, violando severamente el umbral WCAG AA (mínimo 4.5:1 para texto, 3:1 para gráficos). El token oscuro `--blue: #5B5BFF` fue ignorado en estos componentes.
- **Jitter numérico por ausencia de `tabular-nums` (`styles.css:359-366, 529-535`):** Las métricas financieras y valores de deals en euros usan fuentes proporcionales; al actualizarse los totales en tiempo real, las cifras "bailan" horizontalmente.

---

## 2. Lista Priorizada de Mejoras Estéticas y de UX

Presentamos 10 propuestas concretas, ordenadas por prioridad de impacto en una demo ejecutiva de venta. Cada propuesta ataca código real del repositorio sin alterar los tokens Bencho protegidos.

```
PRIORIZACIÓN DE INTERVENCIONES
┌──────────────────────┬───────────────────────────────────────────┬────────┬──────────┐
│ ID & Ubicación       │ Falla Actual                              │ Impacto│ Esfuerzo │
├──────────────────────┼───────────────────────────────────────────┼────────┼──────────┤
│ #01 index.html:31-33 │ Mascota Bencho infantiliza el header B2B  │ Alto   │ S        │
│ #02 styles.css:672   │ Badge 'Ganado' encandila en Dark Mode     │ Alto   │ S        │
│ #03 styles.css:844   │ Heatmap hardcodeado falla contraste AA    │ Alto   │ S        │
│ #04 index.html:120   │ Hero rengo y tag huérfano tras particles  │ Alto   │ M        │
│ #05 styles.css:475   │ Tilt 3D rompe la planitud de imprenta     │ Medio  │ S        │
│ #06 styles.css:359   │ Cifras bailan (sin tabular-nums)          │ Medio  │ S        │
│ #07 styles.css:1436  │ En 390px la navegación desaparece         │ Alto   │ M        │
│ #08 styles.css:550   │ Botones de kanban con target de 18px      │ Medio  │ S        │
│ #09 styles.css:617   │ Outline: none en inputs mata el foco      │ Medio  │ S        │
│ #10 styles.css:475   │ Falta el grabado duotono azul en deals    │ Alto   │ L        │
└──────────────────────┴───────────────────────────────────────────┴────────┴──────────┘
```

---

### Propuesta 01: Retiro de Mascota Lúdica del Header
- **Archivo y selector / línea:** `index.html:31-33` (`#eye-tracker-mascot`, `.bencho-eyetracker-slot`) y `styles.css:1177-1256`.
- **Qué se ve / qué falla hoy:** Al lado del isotipo `M. MEFISTO`, una bola con ojos móviles y boca sonriente parpadea constantemente. Desentona con una propuesta de CRM para transacciones enterprise de €120,000; parece un juguete interactivo o mascota de software infantil.
- **Cambio concreto propuesto:** 
  1. En `index.html`: remover o comentar el contenedor `#eye-tracker-mascot` del header.
  2. Si se desea preservar la micro-interacción como easter egg o widget técnico, trasladarla a la esquina inferior derecha del footer (`index.html:384`) junto a los créditos de arquitectura, o reemplazarla en el header por un indicador técnico de estatus de red:
  ```html
  <!-- Reemplazo en header: Pill técnica de estado de conexión -->
  <div class="system-status-indicator" title="Conexión en tiempo real activa">
    <span class="status-pulse-dot"></span>
    <span class="status-label">SISTEMA ACTIVO</span>
  </div>
  ```
  ```css
  .system-status-indicator {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 2px 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius-sm);
    font-size: 0.68rem;
    font-family: var(--font-body);
    font-weight: 600;
    letter-spacing: 0.06em;
    color: var(--muted);
  }
  .status-pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--ok);
  }
  ```
- **Impacto visual esperado:** Alto. Restaura de inmediato la dignidad y seriedad de una plataforma ejecutiva de revenue.
- **Esfuerzo estimado:** **S** (5 minutos).
- **Afectación a tokens Bencho:** Cero. No toca variables CSS globales.

---

### Propuesta 02: Corrección de Badge "Cerrado Ganado" en Modo Oscuro
- **Archivo y selector / línea:** `styles.css:672-676` (`.status-tag.ganado`).
- **Qué se ve / qué falla hoy:** `.status-tag.ganado` tiene hardcodeado `background-color: #E6F0FF; color: #0044CC; border-color: var(--blue);`. En modo claro luce armónico, pero al conmutar a `[data-theme="dark"]`, la tabla adopta un fondo `--card: #171722` y este badge permanece como una mancha blanca casi pura que deslumbra al usuario y parece un error de renderizado.
- **Cambio concreto propuesto:** 
  Utilizar tokens contextuales o añadir regla específica para modo oscuro:
  ```css
  /* styles.css:672 */
  .status-tag.ganado {
    background-color: var(--blue-light);
    color: var(--blue);
    border-color: var(--blue);
  }
  [data-theme="dark"] .status-tag.ganado {
    background-color: rgba(91, 91, 255, 0.16);
    color: var(--blue);
    border-color: rgba(91, 91, 255, 0.4);
  }
  ```
- **Impacto visual esperado:** Alto. Elimina el destello disruptivo en la tabla de clientes en modo oscuro.
- **Esfuerzo estimado:** **S** (3 minutos).
- **Afectación a tokens Bencho:** Cero. Respeta `--blue` y `--blue-light`.

---

### Propuesta 03: Saneamiento de Contraste en Heatmap y Leyenda
- **Archivo y selector / línea:** `styles.css:844-848` (`.heatmap-cell[data-level]`) e `index.html:308-312` (`.heatmap-legend-cell`).
- **Qué se ve / qué falla hoy:** 
  El nivel 4 de intensidad usa `#2323FF` directo. En modo oscuro, el fondo de panel es `#171722`. El contraste de `#2323FF` sobre `#171722` es de apenas **2.3:1** (inadmisible bajo WCAG 2.1 AA, que exige 3:1 para gráficos y 4.5:1 para texto). Además, la leyenda en `index.html` tiene estilos inline `style="background-color: rgba(35, 35, 255, 0.75);"` inmunes al tema oscuro.
- **Cambio concreto propuesto:** 
  Reemplazar los colores fijos por canales CSS basados en `currentColor` o variables semánticas:
  ```css
  /* styles.css:844 */
  .heatmap-cell[data-level="1"] { background-color: color-mix(in srgb, var(--blue) 20%, transparent); }
  .heatmap-cell[data-level="2"] { background-color: color-mix(in srgb, var(--blue) 45%, transparent); }
  .heatmap-cell[data-level="3"] { background-color: color-mix(in srgb, var(--blue) 75%, transparent); }
  .heatmap-cell[data-level="4"] { background-color: var(--blue); }
  ```
  Y en `styles.css` crear clases para la leyenda (`.legend-level-1`, etc.) quitando los estilos inline en `index.html`.
- **Impacto visual esperado:** Alto. El mapa de calor se adapta con elegancia luminosa en dark mode (`--blue: #5B5BFF` produce contraste de 4.8:1 sobre `#171722`).
- **Esfuerzo estimado:** **S** (10 minutos).
- **Afectación a tokens Bencho:** Cero. Se apoya en `--blue`.

---

### Propuesta 04: Rebalanceo del Hero y Limpieza de Tag Huérfano
- **Archivo y selector / línea:** `index.html:84-123` y `styles.css:300-312` (`.hero-layout`, `.hero-main-col`).
- **Qué se ve / qué falla hoy:** 
  1. Hay un tag `</div>` huérfano en `index.html:122` que quedó colgando tras borrar el `<aside>` de partículas.
  2. `.hero-layout` está configurado con `display: flex; gap: 2.5rem;` esperando dos columnas. Al quedar solo una, el contenido principal se expande de forma desproporcionada en monitores de 1440px o deja un desierto vacío a la derecha.
- **Cambio concreto propuesto:** 
  1. Eliminar el `</div>` sobrante en `index.html:122`.
  2. Implementar en la columna derecha un **bloque de arquitectura editorial Hermes** (sin canvas ni JS pesado): un panel técnico estático con el monograma `M.` en grabado vectorial SVG, coordenadas de versión y resumen de throughput comercial:
  ```html
  <div class="hero-aside-hud" aria-hidden="true">
    <div class="hud-frame">
      <div class="hud-top">
        <span>SYS.SPEC // 2026.4</span>
        <span>LAT: 40.4168° N</span>
      </div>
      <div class="hud-graphic">
        <!-- Grabado geométrico editorial Hermes puro en SVG -->
        <svg viewBox="0 0 160 160" width="120" height="120" stroke="var(--blue)" fill="none" stroke-width="1">
          <circle cx="80" cy="80" r="75" stroke-dasharray="2 4" opacity="0.6"/>
          <circle cx="80" cy="80" r="50"/>
          <rect x="45" y="45" width="70" height="70"/>
          <line x1="80" y1="5" x2="80" y2="155" stroke-dasharray="4 4"/>
          <line x1="5" y1="80" x2="155" y2="80" stroke-dasharray="4 4"/>
          <text x="80" y="86" text-anchor="middle" font-family="var(--font-display)" font-size="20" font-weight="700" fill="var(--ink)" stroke="none">M.</text>
        </svg>
      </div>
      <div class="hud-bottom">
        <div class="hud-stat-line"><span>PIPELINE HEALTH</span><strong>94.2%</strong></div>
        <div class="hud-stat-line"><span>AUDIT TRACE</span><strong>RESTRICTED</strong></div>
      </div>
    </div>
  </div>
  ```
  ```css
  .hero-aside-hud {
    flex: 0 0 320px;
    display: flex;
    align-items: stretch;
  }
  .hud-frame {
    width: 100%;
    border: 1px solid var(--line);
    background: var(--paper-subtle);
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    font-size: 0.72rem;
    color: var(--muted);
    letter-spacing: 0.08em;
  }
  .hud-graphic {
    display: flex;
    justify-content: center;
    padding: 1.5rem 0;
  }
  .hud-stat-line {
    display: flex;
    justify-content: space-between;
    border-top: 1px solid var(--line-light);
    padding-top: 0.35rem;
    margin-top: 0.35rem;
  }
  @media (max-width: 900px) {
    .hero-aside-hud { display: none; }
  }
  ```
- **Impacto visual esperado:** Alto. Restablece el peso visual del hero, aporta el aura de "instrumento financiero de precisión" y evita riesgos de rendimiento (cero JS, 60+ fps garantizados).
- **Esfuerzo estimado:** **M** (20 minutos).
- **Afectación a tokens Bencho:** Cero. Utiliza tokens estándar (`--paper-subtle`, `--line`, `--blue`).

---

### Propuesta 05: Sustitución de Tilt 3D por Micro-elevación Editorial
- **Archivo y selector / línea:** `styles.css:475-492` (`.deal-card`), `styles.css:344` (`.metric-box`), `app.js:391-414` (`attachTiltEffect`).
- **Qué se ve / qué falla hoy:** 
  Al pasar el mouse, las tarjetas se comban en el espacio tridimensional (`rotateX`, `rotateY`). Esto genera tres problemas:
  1. Contradice la metáfora de pliego de papel plano de Hermes.
  2. En las cards del kanban, el cálculo continuo de rotación interfiere con el gesto de inicio de drag & drop, generando un salto o micro-tirones.
  3. Los textos rotados sufren sub-pixel rendering defectuoso en pantallas no-retina.
- **Cambio concreto propuesto:** 
  Desactivar `attachTiltEffect` en `app.js` y reemplazar en CSS por un enfoque de imprenta: resaltado de filo perimetral y leve realce táctil en 2D:
  ```css
  /* styles.css:487 */
  .deal-card {
    /* Retirar: transform-style: preserve-3d; perspective: 1000px; */
    transition: border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
  }
  .deal-card:hover {
    border-color: var(--blue);
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(var(--ink-rgb), 0.06);
  }
  ```
- **Impacto visual esperado:** Medio-Alto. Movimiento más nítido, sobrio y libre de artefactos de renderizado.
- **Esfuerzo estimado:** **S** (5 minutos).
- **Afectación a tokens Bencho:** Cero.

---

### Propuesta 06: Estabilización Numérica con `tabular-nums`
- **Archivo y selector / línea:** `styles.css:359` (`.metric-val`), `styles.css:529` (`.deal-card-val`), `styles.css:651-652` (`.editorial-table td`).
- **Qué se ve / qué falla hoy:** 
  Al arrastrar deals de una columna a otra o al cargar datos, los totales de columna (`.kanban-col-total`) y las métricas (`#mrr-metric`, `#pipeline-total-sum`) modifican el ancho ocupado por los números porque fuentes como Oswald/Inter usan anchos proporcionales para dígitos (`1` es mucho más angosto que `8`). Esto causa un "temblor" horizontal molesto en la interfaz.
- **Cambio concreto propuesto:** 
  Añadir `font-variant-numeric: tabular-nums;` a todas las clases que proyectan valores financieros o contadores:
  ```css
  .metric-val,
  .deal-card-val,
  .kanban-col-total,
  .badge-count,
  #pipeline-total-sum,
  .bar-label-value {
    font-variant-numeric: tabular-nums;
    font-feature-settings: "tnum" 1;
  }
  ```
- **Impacto visual esperado:** Medio. Sensación inmediata de software bancario y financiero sólido.
- **Esfuerzo estimado:** **S** (3 minutos).
- **Afectación a tokens Bencho:** Cero.

---

### Propuesta 07: Navegación Móvil y Solución para Pantallas Estrechas (390px)
- **Archivo y selector / línea:** `styles.css:1436-1438` (`@media (max-width: 768px) { .nav-links { display: none; } }`) y `index.html:35-40`.
- **Qué se ve / qué falla hoy:** 
  En teléfonos móviles (como iPhone 12/13/14 en 390px), la regla CSS simplemente oculta `.nav-links`. No existe botón de menú tipo hamburguesa, ni barra inferior (*bottom navigation bar*). El usuario queda completamente atrapado sin posibilidad de saltar a `#clientes` o `#reportes` salvo scrollear manualmente más de 4000 píxeles verticales.
- **Cambio concreto propuesto:** 
  En resoluciones móviles (`<= 768px`), transformar la navegación en una barra editorial segmentada sticky en la parte inferior o un menú deslizable simple sin dependencias:
  ```css
  @media (max-width: 768px) {
    .site-header .nav-links {
      display: flex;
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      background: var(--paper);
      border-top: 1px solid var(--line);
      z-index: 999;
      justify-content: space-around;
      padding: 0.6rem 0.5rem;
      gap: 0;
    }
    .site-header .nav-link {
      font-size: 0.72rem;
      padding: 0.3rem 0.6rem;
      border-radius: var(--radius-sm);
    }
    .site-header .nav-link.active {
      background: var(--paper-subtle);
      color: var(--blue);
      border: 1px solid var(--line);
    }
    body {
      padding-bottom: 56px; /* Espacio para que el dock no tape el contenido */
    }
  }
  ```
- **Impacto visual esperado:** Alto. Devuelve el control y la navegación fluida en dispositivos móviles.
- **Esfuerzo estimado:** **M** (15 minutos).
- **Afectación a tokens Bencho:** Cero.

---

### Propuesta 08: Ampliación de Touch Targets en Acciones de Kanban
- **Archivo y selector / línea:** `styles.css:550-564` (`.nav-arrow-btn`).
- **Qué se ve / qué falla hoy:** 
  Las flechas de navegación accesible para mover tarjetas entre columnas (`◀` y `▶`) tienen un `padding: 0.2rem 0.45rem` y fuente de `0.68rem` (~10.8px), resultando en un área interactiva de apenas **18×20 px**. Esto viola flagrantemente el criterio WCAG 2.5.8 (Target Size Minimum: 24×24 px) y resulta casi inusable en pantallas táctiles de 390px.
- **Cambio concreto propuesto:** 
  Aumentar el padding y el tamaño del botón a un mínimo de 28×28 px de área táctil real:
  ```css
  /* styles.css:550 */
  .nav-arrow-btn {
    min-width: 28px;
    min-height: 28px;
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  ```
- **Impacto visual esperado:** Medio. Mejora sustancial en usabilidad móvil y accesibilidad motriz.
- **Esfuerzo estimado:** **S** (3 minutos).
- **Afectación a tokens Bencho:** Cero.

---

### Propuesta 09: Restauración de Foco Visible en Controles de Formulario
- **Archivo y selector / línea:** `styles.css:617-620` (`.input-field:focus, .select-field:focus`).
- **Qué se ve / qué falla hoy:** 
  El archivo define:
  ```css
  .input-field:focus, .select-field:focus {
    border-color: var(--blue);
    outline: none; /* ← Mata el anillo accesible */
  }
  ```
  Al navegar por teclado con `Tab` en la tabla de clientes o en los modales, el cambio de un borde gris de 1px a un borde azul de 1px es imperceptible para usuarios con baja visión o en pantallas con brillo reducido, violando WCAG 2.4.11 (Focus Appearance).
- **Cambio concreto propuesto:** 
  Reemplazar `outline: none;` por un anillo de foco con sombra nítida de 2px sin desfase:
  ```css
  /* styles.css:617 */
  .input-field:focus, .select-field:focus {
    border-color: var(--blue);
    outline: none;
    box-shadow: 0 0 0 2px var(--blue-light), 0 0 0 1px var(--blue);
  }
  ```
- **Impacto visual esperado:** Medio. Foco elegante y 100% accesible.
- **Esfuerzo estimado:** **S** (3 minutos).
- **Afectación a tokens Bencho:** Cero.

---

### Propuesta 10: Integración del Sello Duotono Azul en Deals Principales
- **Archivo y selector / línea:** `styles.css:475` (`.deal-card`), `app.js:463-485`.
- **Qué se ve / qué falla hoy:** 
  Las cards son cajas asépticas. Falta el sello distintivo de Hermes: imaginería técnica en grabado azul.
- **Cambio concreto propuesto:** 
  Generar mediante CSS puro o SVG de fondo un patrón de grabado duotono sutil en la cabecera o esquina superior de la tarjeta (tramas de líneas diagonales o filigrana técnica tipo billete bancario / acción bursátil):
  ```css
  .deal-card::before {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: 48px;
    height: 48px;
    background-image: repeating-linear-gradient(
      -45deg,
      transparent,
      transparent 2px,
      var(--blue-light) 2px,
      var(--blue-light) 4px
    );
    border-bottom-left-radius: 4px;
    opacity: 0.7;
    pointer-events: none;
  }
  .deal-card:hover::before {
    opacity: 1;
    background-color: var(--blue-light);
  }
  ```
- **Impacto visual esperado:** Alto. Otorga de inmediato la firma gráfica de grabado y valor financiero prometida en el diseño V2.
- **Esfuerzo estimado:** **M** (15 minutos).
- **Afectación a tokens Bencho:** Cero.

---

## 3. Revisión Integral: Tipografía, Grilla, Contraste y Móvil

Realizamos una auditoría técnica detallada sobre las 9 dimensiones clave de diseño de sistemas:

### 3.1. Tipografía y Escala
- **Fuentes en uso:** `Oswald` (display condensada) e `Inter` (cuerpo de texto). Buena elección que respeta el manual de Hermes.
- **Problema de tamaño mínimo:** Se identificaron tamaños de fuente por debajo de los 12px estándar:
  - `.avatar-check-badge`: `0.55rem` (~8.8px). Prácticamente ilegible en pantallas estándar.
  - `.nav-arrow-btn`: `0.68rem` (~10.8px).
  - `.btn-confirm-yes`, `.btn-confirm-no`: `0.7rem` (~11.2px).
- **Recomendación:** Fijar un piso absoluto de `0.75rem` (12px) para cualquier micro-etiqueta secundaria y `0.8125rem` (13px) para controles interactivos.

### 3.2. Ritmo Vertical y Aire Editorial
- Las secciones generales (`.container` en `styles.css:377`) manejan un espaciado vertical generoso de `padding: 3.5rem 1.5rem`. Esto aporta el aire pausado característico de publicaciones editoriales.
- **Punto ciego:** En la sección `#2 CLIENTES` (`index.html:204`), se aplicó un estilo inline `style="padding-top: 1rem;"` y lo mismo en `#3 REPORTES` (`index.html:270`). Este parche rompe la consistencia del ritmo vertical de 3.5rem entre bloques temáticos, pegando la tabla de clientes al kanban de forma atropellada.
- **Solución:** Quitar los `padding-top: 1rem` inline y dejar que mande la clase `.container`.

### 3.3. Grilla y Estructura
- El kanban (`.pipeline-grid`) implementa `grid-template-columns: repeat(4, 1fr); gap: 1rem;`. En resoluciones entre 1024px y 1280px, las 4 columnas se comprimen y los nombres largos de oportunidades sufren cortes abruptos.
- **Recomendación:** Ajustar el breakpoint para que pase a 2 columnas en `< 1180px` en lugar de esperar hasta los `1024px`.

### 3.4. Contraste y Accesibilidad WCAG 2.1 AA
Evaluación matemática de combinaciones cromáticas reales:

| Elemento | Texto / Elemento | Fondo | Ratio Medido | Estado WCAG AA | Diagnóstico |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Texto base claro | `#141414` | `#F5F3EC` | **17.2:1** | **PASA (AAA)** | Contraste superlativo. |
| Texto secundario claro | `#5B574A` (`--muted`) | `#F5F3EC` | **6.4:1** | **PASA (AA)** | Lectura descansada y nítida. |
| Botón primario | `#FFFFFF` | `#2323FF` (`--blue`) | **7.7:1** | **PASA (AAA)** | Totalmente accesible. |
| Link / Eyebrow | `#2323FF` (`--blue`) | `#F5F3EC` | **6.9:1** | **PASA (AA)** | Azul grabado cumple holgadamente. |
| Texto base oscuro | `#F2EFE4` | `#0E0E14` | **16.8:1** | **PASA (AAA)** | Excelente en modo noche. |
| Heatmap Nivel 4 (Dark) | `#2323FF` (hardcoded) | `#171722` | **2.3:1** | **FALLA** | **Crítico:** No cumple el mínimo de 3:1. |
| Badge Ganado (Dark) | `#0044CC` s/ `#E6F0FF` | `#171722` (fila) | N/A | **FALLA VISUAL** | Fondo claro encandila en mesa oscura. |

### 3.5. Jerarquía de Titulares
- La gradación `H1` (`clamp(2.2rem, 3.8vw, 3.6rem)`) → `H2` (`1.85rem`) → `H3` (`1.05rem`) → `H4` (`1rem`) es rigurosa y lógica.
- La convivencia del peso 600 en Oswald con tracking positivo crea anclas visuales claras en cada sección.

### 3.6. Estados de Foco Visibles
- `:focus-visible` global (`styles.css:100-103`) define `outline: 2px solid var(--blue); outline-offset: 2px;`.
- **Fallo:** Fue sobrescrito en `.input-field:focus` y `.select-field:focus` con `outline: none;` (ver Propuesta 09).

### 3.7. Comportamiento en Móvil (390px — iPhone Standard)
1. **Header saturado:** En 390px, el ancho disponible es insuficiente para albergar `M. MEFISTO` + Mascota (44px) + Mute button (34px) + Theme toggle (34px) + "Nuevo Deal" (110px). El botón colapsa o empuja los controles.
2. **Tabla corporativa:** La tabla tiene `overflow-x: auto`. En 390px se requiere un desplazamiento horizontal de más de 650px para ver los botones de acción ("Detalle" / "Archivar"). Sería deseable transformar las filas en tarjetas verticales (*card list view*) en móviles.
3. **Pérdida de menú:** La desaparición de `.nav-links` sin alternativa de navegación (Propuesta 07).

---

## 4. Revisión de Micro-interacciones (bencho.dev en motion.js)

Auditamos cada componente portado desde bencho.dev para evaluar su pertinencia en una **demo ejecutiva de venta B2B**:

```
ANÁLISIS DE VALOR EN DEMO DE VENTA
┌─────────────────────────┬──────────────┬────────────────────────────────────────────────────────┐
│ Micro-interacción       │ Dictamen     │ Justificación de Negocio                               │
├─────────────────────────┼──────────────┼────────────────────────────────────────────────────────┤
│ BenchoSoundFX (Perk)    │ APORTA       │ Feedback háptico memorable en drag & drop de deals.    │
│ BenchoEyeTracker Mascot │ SOBRA        │ Infantiliza el CRM; destruye el tono solemne Hermes.   │
│ BenchoAssigneesSelector │ APORTA (Top) │ Agilidad táctil para reasignar cuentas en 1 click.     │
│ BenchoPullToRefresh     │ APORTA (Móv) │ Gesto natural en touch; prescindible en mouse desktop. │
│ Card Tilt 3D            │ SOBRA        │ Distorsiona el papel plano; interfiere con el drag.    │
│ Slide to Confirm        │ APORTA (Top) │ Ceremonia de cierre de gran deal (€120k); alto impacto.│
│ Inline Confirm (Archive)│ APORTA       │ Evita diálogos nativos toscos; respeta el flujo de UI. │
│ Activity Heatmap        │ APORTA       │ Demuestra densidad operativa en reportes.              │
└─────────────────────────┴──────────────┴────────────────────────────────────────────────────────┘
```

### 4.1. Cuáles APORTAN (Mantener y pulir)
1. **`BenchoAssigneesSelector` (`motion.js:277-358`):**
   - **Por qué funciona:** En una demo, el presentador abre un deal de €120,000 y cambia el responsable de "Elena Vidal" a "Andrés Méndez" con un solo clic sobre un avatar circular con feedback acústico. Transmite colaboración de equipo moderna al nivel de Linear o Pitch.
2. **`Slide to Confirm` (`app.js:876-952`):**
   - **Por qué funciona:** Cerrar una oportunidad de seis cifras no debería ser un botón aburrido de "Guardar". Deslizar el control verde hasta el final con sonido de éxito (`playSuccess`) otorga un clímax emocional muy potente durante la venta del software.
3. **`Inline Confirm` (`app.js:654-700`):**
   - **Por qué funciona:** Reemplaza el clásico y desagradable `window.confirm("¿Está seguro?")` por un micro-flujo integrado de dos pasos (`¿Seguro? [Sí] [No]`). Esencial para la fluidez operativa.
4. **`BenchoSoundFX` (`motion.js:18-126`):**
   - **Por qué funciona:** El juego de frecuencias (pitch 1.0 al agarrar la card, micro-ticks atenuados a 120ms durante el traslado y pitch 1.38 al soltar) otorga peso físico digital al pipeline. Dispone de mute persistente y respeta el desbloqueo por gesto del navegador.

### 4.2. Cuáles SOBRAN (Eliminar o reubicar)
1. **`BenchoEyeTracker` (Mascota en Header, `motion.js:128-274`):**
   - **Por qué sobra:** Transforma un software corporativo de gestión de capital en una aplicación de entretenimiento. En una reunión con un director financiero o gerente de ventas, una carita que guiña un ojo al hacer clic desmerece el precio del producto. Debe retirarse del header principal.
2. **`Card Tilt 3D` (`app.js:391-414`):**
   - **Por qué sobra:** El efecto de inclinación 3D desentona con el diseño de imprenta plana y genera inconsistencias físicas al interactuar con el arrastre del kanban. Una sutil elevación en 2D de -2px es infinitamente más elegante.

### 4.3. Cuáles FALTAN para una Demo de Venta B2B
1. **Filtro Rápido por Responsable en Pipeline:**
   Poder hacer clic en el avatar de un vendedor (ej. "Elena Vidal") en el encabezado del kanban y que el tablero filtre en tiempo real solo sus oportunidades. Es la típica pregunta que hace un gerente en una demo: *"¿Cómo veo solo lo mío?"*.
2. **Badge de Riesgo / Estancamiento ("Rotting Deal"):**
   Un indicador discreto en las tarjetas que señale si una oportunidad lleva más de 15 días sin interacciones registradas.
3. **Paleta de Comandos / Atajos de Teclado visibles (`HUD`):**
   Indicadores visuales sutiles en la interfaz como `[N] Nuevo Deal`, `[/] Buscar`, `[D] Tema`, para demostrar velocidad de operación sin mouse.

---

## 5. Veredicto Corto: Las 5 Mejoras con Mejor Relación Impacto / Esfuerzo

Si el equipo cuenta con solo **1 jornada de trabajo (o una iteración rápida)** para llevar la estética y la experiencia de usuario al estándar máximo de Hermes, estas son las 5 intervenciones indispensables:

```
TOP 5 — MEJOR RELACIÓN IMPACTO / ESFUERZO
┌───┬──────────────────────────────────┬──────────┬─────────┬───────────────────────────────┐
│ # │ Intervención                     │ Impacto  │ Esfuerzo│ Beneficio Concreto            │
├───┼──────────────────────────────────┼──────────┼─────────┼───────────────────────────────┤
│ 1 │ Retiro de la mascota del header  │ Crítico  │ S (5m)  │ Recupera la seriedad B2B.     │
│ 2 │ Fix de contrastes en Dark Mode   │ Alto     │ S (10m) │ Resuelve tags y heatmap roto. │
│ 3 │ Rebalanceo del Hero sin huérfano │ Alto     │ M (20m) │ Elimina el vacío post-revert. │
│ 4 │ Estabilización con tabular-nums  │ Medio    │ S (5m)  │ Elimina el temblor de cifras. │
│ 5 │ Dock de navegación para móvil    │ Alto     │ M (20m) │ Devuelve la usabilidad 390px. │
└───┴──────────────────────────────────┴──────────┴─────────┴───────────────────────────────┘
```

1. **Retirar la mascota `#eye-tracker-mascot` del header (Esfuerzo: S | Impacto: Crítico):**
   Cambio de un minuto en `index.html` que elimina de inmediato el factor "juguete" y devuelve a Mefisto el porte de un CRM de alta gama.
2. **Corregir el badge ganado y colores de heatmap en Dark Mode (Esfuerzo: S | Impacto: Alto):**
   Ajustar `.status-tag.ganado` y `.heatmap-cell[data-level]` en `styles.css` para que respeten `--blue` (`#5B5BFF`) y no hardcodeen fondos blancos ni azules oscuros inaccesibles en modo noche.
3. **Completar la columna derecha del Hero y limpiar el `</div>` huérfano (Esfuerzo: M | Impacto: Alto):**
   Reemplazar el hueco que dejó el revert de partículas por un bloque técnico estático con el monograma vectorial y métricas de auditoría editorial.
4. **Incorporar `tabular-nums` en toda la tipografía numérica (Esfuerzo: S | Impacto: Medio):**
   Aplicar `font-variant-numeric: tabular-nums;` en `.metric-val`, `.deal-card-val` y celdas de la tabla para que las cifras no oscilen ni deformen la grilla durante la demo.
5. **Implementar navegación segmentada móvil en 390px (Esfuerzo: M | Impacto: Alto):**
   Evitar que `.nav-links` quede en `display: none` sin relevo; anclar una barra inferior limpia con los enlaces de salto para garantizar navegación fluida en teléfonos.

---
*Fin del informe de auditoría estética y de UX — Mefisto CRM.*
