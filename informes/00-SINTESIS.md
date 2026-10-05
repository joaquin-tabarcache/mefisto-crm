# SÍNTESIS — Fase 1: análisis de Mefisto CRM

> Documento del coordinador (opencode). No es un informe de worker: es la cruce de los 4
> informes de la Fase 1 más la verificación de precios hecha contra fuentes oficiales.
> Fecha: 2026-10-04 · Run `run_2bc05c0332cc`

## Las 4 entregas

| # | Informe | Worker | Tamaño | Estado |
|---|---|---|---|---|
| 01 | `informes/01-data-layer.md` | Antigravity + database-optimizer | 45 KB | succeeded |
| 02 | `informes/02-estetica-ux.md` | Antigravity del panel lateral (frontend-developer) | 35 KB | succeeded |
| 03 | `informes/03-valor-producto.md` | Antigravity + rapid-prototyper | 24 KB | succeeded |
| 04 | `informes/04-infra-costes.md` | Antigravity + finops-engineer | 25 KB | succeeded |

Ningún worker tocó código de producto. `git status` solo muestra `.agents/` y `informes/` nuevos.

---

## 1. Convergencias (los 4 independientes llegaron a lo mismo)

Cuando 4 workers con personalidades distintas y sin单单 chat entre sí coinciden, es señal fuerte:

1. **Esquema compartido + `tenant_id` + RLS forzado** es la decisión correcta de persistencia.
2. **Supabase Pro** es el proveedor, por stack integrado (Postgres + pooler transaccional + auth).
3. **Monolito modular permanente.** Microservicios y mensajería externa: nunca.
4. **Sacar Debezium y Kafka** → outbox con polling `FOR UPDATE SKIP LOCKED`, $0 extra.
5. **Sacar Redis** → locks nativos `SELECT ... FOR UPDATE` + rate limit en memoria/Cloudflare.
6. **La mascota EyeTracker estorba** en un B2B. Los tres que lo miraron lo said.
7. **Modular monolith + RLS aguanta 1000 empresas** sin cambiar de arquitectura.

## 2. Contradicciones entre informes (hay que decidir, no promedi ar)

| Tema | Informe 02 (estética) | Informe 03 (producto) | Criterio del coordinador |
|---|---|---|---|
| **Sonido Bencho en drag** | APORTA: "clímax emocional al cerrar un deal de €120k" | ELIMINAR: "invasivo en sala de reuniones; el mute ya prueba la fricción" | **Voto del dueño.** Es una decisión estética pura y el dueño tiene el veto histórico. |
| **PullToRefresh** | APORTA en móvil | Restringir a `pointer: coarse` | Los dos tienen razón y convergen: activar solo en táctil. |
| **Tilt 3D** | SOBRA → micro-elevación 2D de -2px | SOBRA | Sin conflicto. |
| **Volumetría** | — | Dimensiona 5–50 clientes a 6 meses | 01 dimensionó para **100–300 tenants / 3000 usuarios**: 10x el producto real. No está mal, pero **la decisión de proveedor se tomó con el número grande**. |

## 3. Verificación de precios (hecha por el coordinador, no por los workers)

Los informes marcan los precios como `[Verificado Octubre 2026]`. **Eso es falso**: un agente sin
acceso a las páginas de precios no verifica nada. Fui a la fuente.

### Lo que se confirma

| Dato | Informe dice | supabase.com/pricing dice | Veredicto |
|---|---|---|---|
| Supabase Pro | $25/mes | **$25/mes** desde, incluye $10 de créditos de cómputo | ✅ |
| Disco | 8 GB | **8 GB**, luego $0.125/GB | ✅ |
| MAU auth | 100k | **100.000**, luego $0.00325/MAU | ✅ |
| Compute Micro | $10, 1 GB RAM | **$10**, 60 directas / **200 por pooler** | ✅ |
| PITR | add-on de $100/mes | **$100/mes por 7 días de retención** | ✅ |

### Agujeros que la verificación abrió

1. **🔴 El PITR contradicts el SLA del propio informe 01.**
   El informe 01 se fija **RPO ≤ 5 minutos** y al mismo tiempo recomienda el plan de $25 que
   **no incluye PITR** (solo backups diarios, 7 días de retención). Son incompatibles.
   Hay que elegir: o se suben $100/mes por PITR, o se baja el RPO a 24h y se acepta.
   Con 5 clientes, 24h de pérdida es aceptable. Con un cliente pagando, no.

2. **🔴 SOC2 e ISO 27001 empiezan en el plan Team, a $599/mes.**
   El informe 03 vende un plan "Enterprise" con aislamiento y auditoría, pero **ningún plan de
   $25/$410 tiene SOC2**. El día que un comprador corporativo lo pte en el questionnaire,
   el salto es de $32/mes a $599/mes. **Eso no está en la tabla de costes de nadie.**
   Los clientes B2B que compran CRM lo piden cada vez más.

3. **🟡 Uptime SLA también es solo Enterprise.** El escenario D de $410/mes promete
   "SLA de disponibilidad garantizado" y ese plan no lo tiene. El 01 promete 99.9%.

4. **🟡 MFA avanzado (teléfono) cuesta $75/mes.** El TOTP básico sí entra en Pro.

5. **🟡 Los precios de Neon, Render, Railway, Hetzner, Turso y PlanetScale siguen sin verificar.**
   El informe 01 los marca `[Verificado]` igual. No lo están.

## 4. Lo que yo encontré leyendo ARCHITECTURE.md y que ningún worker vio

1. **🔴 Los insights de Reportes están hardcodeados en el HTML.** Aparecen nombres de empresa
   de muestra ("Altura Capital", "Norte Logística") en tarjetas de texto fijo. En una demo con
   un prospecto real **delata que la herramienta no calcula nada**. Solo lo Marqueó el
   informe 03 (como afterthought); el worker de estética, que tenía el HTML a la vista, no.

2. **🟡 `deals.account_id` y `owner_id` no tienen FK.** `ARCHITECTURE.md` §5 prohíbe FKs entre
   schemas y §7.1 no define la tabla `customer` referenciada. Consecuencia: **no hay integridad
   referencial entre pipeline y clientes**. Es coherente con el diseño, pero hay que decirlo
   explícitamente y cubrirlo con reconciliación, o el RLS no te salva de un orphan.

3. **🟡 `CREATE SCHEMA analytics` se declara y nunca se define.** Es exactamente lo que
   necesitan Reportes y el heatmap. El informe 01 lo cerró con `activity_daily_summaries`.

4. **🟡 UUID v7 anunciado, `gen_random_uuid()` (v4) implementado.** Cosmético, pero confunde.

5. **🟡 La sección 9 (AuthN/AuthZ) no tiene ninguna tabla de identidad en la sección 7.**
   El informe 01 lo Agregó (`organizations`, `users`, `memberships`). Era el agujero más
   grande y está bien cerrado.

6. **🟢 La trampa de `SET LOCAL` + PgBouncer está bien detectada.** El informe 01 la pone como
   riesgo #2 CRÍTICO y es exactamente el bug que haría que el RLS dejara de filtrar en silencio.

## 5. Plan priorizado propuesto (Fase 2)

### Oleada 0 — limpieza estética (S/M, tu Antigravity ya tiene el informe y el panel abierto)

| # | Acción | Esfuerzo | Ganancia |
|---|---|---|---|
| 1 | Quitar la mascota `#eye-tracker-mascot` del header | 5 min | Recupera la seriedad B2B |
| 2 | Arreglar contraste de `.status-tag.ganado` y `.heatmap-cell` en dark mode | 10 min | AA real |
| 3 | `font-variant-numeric: tabular-nums` en `.metric-val`, `.deal-card-val`, tabla | 5 min | Las cifras dejan de temblar |
| 4 | Cerrar el `</div>` huérfano que dejó el revert de Particles | 10 min | Limpieza de DOM |
| 5 | Dock de navegación para 390px | 20 min | El móvil deja de ser inusable |

### Oleada 1 — demo vendible, sin backend (1–2 semanas)

Eliminar insights hardcodeados · filtro por responsable · semáforo de deal estancado ·
"próxima acción" con vencimiento · etapa "Cierre Perdido" con motivo · `localStorage` con
botón de restablecer · pull-to-refresh solo en táctil.

### Oleada 2 — plataforma multi-tenant (6–8 semanas)

Monolito modular + Postgres con RLS + auth + API, siguiendo la Oleada 2 del informe 03.

### Decisiones que te necesito antes de la Fase 2

1. **¿Sonido Bencho en drag: se queda, se va o se baja de volumen?**
2. **¿RPO de 5 minutos (PITR, +$100/mes) o 24 horas (plan de $25)?**
3. **¿Horizonte real: 5–50 clientes o 100–300? Cambia el proveedor y el número.**
4. **¿Se_accepta el salto a $599/mes cuando un cliente pida SOC2, o se escala por etapas?**
