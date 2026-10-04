# Mefisto CRM

Demo de un CRM B2B con especificación de arquitectura pensada a futuro.
Sin build: HTML + CSS + JS vanilla a propósito, para que se abra y se lea.

- **Vocabulario:** 100% negocio (pipeline, clientes, propuestas, cierre). Nada de mitología.
- **Estética:** papel marfil, tinta negra, un solo acento azul grabado, display condensada.
  Dirección vigente: [`DESIGN_V2_HERMES.md`](DESIGN_V2_HERMES.md).
  [`DESIGN_BRIEF.md`](DESIGN_BRIEF.md) es la V1 (oscuro dorado) y quedó **anulada**.
- **Arquitectura:** [`ARCHITECTURE.md`](ARCHITECTURE.md) — bounded contexts, hexagonal,
  event-driven + CQRS, modular monolith con camino a microservicios.
- **Estado y pruebas:** [`QA_REPORT.md`](QA_REPORT.md).
- **Cómo trabajan los agentes:** [`AGENTS.md`](AGENTS.md).

## Ver la demo

```powershell
python -m http.server 8080 --directory "C:\Users\joata\Escritorio\Proyectos\Mefisto CRM"
# abrir http://localhost:8080
```

También funciona abrir `index.html` directo en el navegador (los módulos son scripts
clásicos, no hay imports). El servidor local es lo recomendado.

## Estructura

```
Mefisto CRM/
  index.html      estructura y contenido
  styles.css      design system en tokens CSS (tema claro y oscuro)
  app.js          datos mock, render, estado, drag & drop, modal, filtros
  motion.js       suite de micro-interacciones (bencho.dev, MIT)
  ARCHITECTURE.md arquitectura objetivo
  QA_REPORT.md    revisión y resultados de QA
  AGENTS.md       contrato de trabajo entre agentes
  DESIGN_V2_HERMES.md  dirección de diseño vigente
  DESIGN_BRIEF.md      V1, anulada
  bencho-perk.wav      sonido de agarre de tarjeta
  .agents/       personalidades de agente (agency-agents, MIT)
```

## Qué hay dentro

**Pipeline (#1)** kanban de 4 etapas con drag & drop y con botones para teclado.
**Clientes (#2)** tabla de 12 cuentas con búsqueda, filtro por estado y ficha de detalle
con responsable asignable. **Reportes (#3)** distribución por valor y mapa de calor de
actividad. Las tres métricas del hero recalculan solas.

Micro-interacciones (todas vanilla, sin librerías): sonido al agarrar/mover/soltar una
tarjeta, mascota que sigue el cursor con la mirada, pull-to-refresh sobre el pipeline,
tarjetas con inclinación 3D, confirmación en línea, mapa de calor.

Accesibilidad AA, responsive, y todo el movimiento respeta `prefers-reduced-motion`.

## Git

Historial con [Conventional Commits](https://www.conventionalcommits.org/), ramas cortas
desde `main` y tags para volver atrás:

```powershell
git log --oneline
git tag                      # v0.1.0 y wip/*
git switch -c feat/nueva-cosa
git switch -c fix/lo-que-falle
```

## Créditos

Micro-interacciones adaptadas de [bencho.dev](https://bencho.dev/) — MIT.
Personalidades de agentes de [agency-agents](https://github.com/msitarzewski/agency-agents) — MIT.
