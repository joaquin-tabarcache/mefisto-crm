# Informe de Producto 03 — Agregación de Valor y Oportunidades de Mejora

**Proyecto:** Mefisto CRM  
**Fecha:** 2026-10-04  
**Responsable:** Product & Architecture Analysis (`agy`)  
**Contexto Operativo:** Evaluación técnica y de negocio para transformar la maqueta estática en un producto B2B vendible.

---

## 1. Mapa de Brechas: Demo vs. CRM Operativo Real

Hoy Mefisto CRM es una maqueta de presentación: tiene 4 columnas fijas en un kanban en memoria, una lista de 12 clientes sin persistencia y 3 métricas calculadas con fórmulas directas en el navegador. Para que un vendedor o equipo comercial real opere acá sin frustrarse ni recurrir a hojas de cálculo paralelas, existen brechas críticas divididas en 4 bloques funcionales:

| Bloque | Brecha Detectada | Dolor Real del Vendedor | Esfuerzo en Arquitectura |
| :--- | :--- | :--- | :--- |
| **1. Captación** | **Sin alta rápida de prospectos ni captura externa**: No hay formulario para ingresar un lead en 10 segundos ni webhook/API para recibir prospectos de formularios web o campañas. | El vendedor pierde leads frescos o tarda tanto en tipificar la empresa que sigue anotando los teléfonos en WhatsApp o notas adhesivas. | **M** (`Customer 360 Context` + Driving HTTP Adapter en Modular Monolith). |
| **1. Captación** | **Sin deduplicación de cuentas ni contactos**: Si dos vendedores ingresan al mismo cliente corporativo, el sistema no detecta conflicto de CUIT/CIF o dominio web. | Dos comerciales del mismo equipo contactan al mismo comprador corporativo, dando una imagen poco profesional y generando disputas internas de comisión. | **S** (Índice único y validación en `customer.accounts(tenant_id, domain)` ya especificado en schema). |
| **2. Gestión del Pipeline** | **Sin etapa de "Cierre Perdido" ni registro de motivo**: El kanban actual solo contempla "Cierre / Ganados". Si una oportunidad se cae, el vendedor no tiene dónde moverla salvo dejarla pudriéndose en la columna actual. | No hay forma de limpiar el pipeline activo de deals muertos, lo que infla artificialmente el pronóstico de ventas y oculta objeciones recurrentes. | **S** (`Pipeline Context`: soporte para `LossReason` y `CLOSED_LOST` ya previsto en `ARCHITECTURE.md`). |
| **2. Gestión del Pipeline** | **Falta de alertas por inactividad ("Deal Rotting")**: No se distingue visualmente un deal que tuvo actividad hoy de uno estancado hace 45 días sin interacción. | El vendedor se olvida de oportunidades tibias y el director no detecta a tiempo operaciones en riesgo de abandono. | **S** (Cálculo temporal frontend en demo / campo `updated_at` en Postgres). |
| **2. Gestión del Pipeline** | **Pipelines rígidos de una sola vía**: No se admiten múltiples pipelines (ej. Ventas Nuevas vs. Renovaciones de Cuentas) ni etapas configurables por empresa. | En ventas B2B complejas, una renovación contractual no sigue el mismo proceso que una prospección en frío; forzar un único flujo hace inútil el tablero. | **M** (Ampliación del aggregate `Pipeline` en `Pipeline Context`). |
| **3. Actividad y Seguimiento** | **Sin registro cronológico de interacciones (Activity Timeline)**: La card solo tiene un bloque estático de "Notas de Negociación". No hay historial de llamadas, correos, reuniones ni minutas fechadas. | Cuando un colega cubre una cuenta o el director pregunta el estado, nadie sabe qué se habló en la última llamada sin preguntarle verbalmente al vendedor. | **M** (`Activity & Engagements Context` según especificación de `ARCHITECTURE.md`). |
| **3. Actividad y Seguimiento** | **Sin Próxima Acción Obligatoria ("Next Step SLA")**: La oportunidad puede quedar en el kanban sin ninguna tarea agendada ni fecha límite de compromiso. | Los deals quedan en un limbo eterno; el vendedor entra al CRM a la mañana y la herramienta no le dice a quién tiene que llamar primero. | **S** (Entidad `ScheduledTask` en `Activity Context` vinculada al deal). |
| **4. Reporte y Decisión** | **Métricas cosméticas y sin embudo de conversión (Funnel)**: Las barras actuales muestran solo cuánto capital total hay en cada columna hoy, sin tasa de caída entre etapas ni velocidad de ciclo. | La dirección no puede proyectar el flujo de caja real del próximo mes ni saber en qué etapa específica se caen las propuestas comerciales. | **M** (Read-models en `Analytics Context` vía proyecciones CQRS ya diseñadas). |
| **4. Reporte y Decisión** | **Ausencia de control de cuotas por vendedor**: No existe seguimiento de objetivos individuales frente a la meta asignada al período. | El vendedor no sabe si llegó a su cuota del trimestre y la empresa no puede liquidar comisiones con base en datos confiables. | **M** (`Analytics & Reporting Context`). |

---

## 2. Agregación de Valor: 10 Oportunidades Concretas de Feature

Seleccionamos 10 iniciativas priorizadas por su capacidad de cerrar ventas en una demo interactiva de 5 minutos y justificar el cobro de una suscripción recurrente desde el día cero. Cada una cuenta con una descripción concisa en una sola frase:

### Feature 1: Motivo de Pérdida Estructurado y Etapa "Cierre Perdido"
- **Definición en una frase:** Permite descartar oportunidades archivándolas con un motivo tipificado (precio, competidor, timing, producto) para depurar el pipeline activo sin perder historial analítico.
- **Problema real:** Los tableros reales se llenan de deals muertos que inflan el forecast porque los comerciales no quieren borrar el registro pero no tienen dónde moverlo.
- **Usuario solicitante:** Sales Director (Pipeline Manager).
- **Valor esperado:** **Alto** | **Esfuerzo:** **S**
- **Arquitectura:** Bounded context `Pipeline & Deals Context` (implementa directamente `LossReason` y `CLOSED_LOST` ya definidos en `ARCHITECTURE.md` §3.1 y OpenAPI).
- **Competencia:** Pipedrive y HubSpot exigen por defecto el motivo de pérdida al arrastrar a la columna de descarte para generar reportes automáticos de objeciones. *(Dato de mercado de referencia: estándar de facto en industria CRM B2B, no verificado en documentación contractual).*

### Feature 2: Próxima Acción Obligatoria con Vencimiento ("Next Step SLA")
- **Definición en una frase:** Obliga a que cada deal activo tenga asignada una tarea concreta (llamada, envío de cotización, reunión) con fecha límite para evitar que una cuenta quede desatendida.
- **Problema real:** El vendedor abre el CRM por la mañana y no tiene una lista de prioridades clara, dejando enfriar negociaciones clave por falta de seguimiento diario.
- **Usuario solicitante:** Sales Representative y Sales Director.
- **Valor esperado:** **Alto** | **Esfuerzo:** **S** (en demo puede manejarse en memoria / `Activity & Engagements Context` en backend).
- **Arquitectura:** Bounded context `Activity & Engagements Context` (`ScheduledTask`).
- **Competencia:** Pipedrive basa todo su modelo metodológico en "Activity-Based Selling" (un deal sin actividad agendada muestra una alerta roja inmediata).

### Feature 3: Semáforo de Inactividad ("Deal Rotting")
- **Definición en una frase:** Destaca visualmente con un tono de alerta las tarjetas de deals que lleven más de N días sin movimientos de etapa o sin nuevas notas registradas.
- **Problema real:** En pipelines de más de 30 deals, las oportunidades secundarias caen en el olvido acumulando semanas de parálisis comercial sin que el líder de equipo lo detecte.
- **Usuario solicitante:** Sales Director.
- **Valor esperado:** **Alto** (impacto visual inmediato en demo de 5 minutos) | **Esfuerzo:** **S**
- **Arquitectura:** `Pipeline & Deals Context` + lectura en frontend (en backend se apoya en el log de eventos o timestamp de última interacción).
- **Competencia:** Close CRM y Pipedrive incorporan "Rotting Days" configurable por columna para indicar negociaciones frías.

### Feature 4: Filtro Rápido por Vendedor / Responsable
- **Definición en una frase:** Incorpora una barra de selección superior para que cada comercial visualice exclusivamente sus deals asignados mientras el director conserva la visión global.
- **Problema real:** Cuando un equipo de 4 personas usa el mismo tablero, la vista compartida se satura y cada vendedor pierde el foco sobre sus compromisos personales.
- **Usuario solicitante:** Sales Representative.
- **Valor esperado:** **Alto** | **Esfuerzo:** **S**
- **Arquitectura:** Cruce nativo entre `IAM & Tenancy Context` (`UserId`) y `Pipeline & Deals Context` (`owner_id`).
- **Competencia:** Todos los CRMs comerciales estándar (HubSpot, Salesforce, Pipedrive) abren por defecto en la vista "Mis Negocios".

### Feature 5: Bitácora Rápida de Interacciones (1-Click Interaction Log)
- **Definición en una frase:** Ofrece un componente rápido dentro de la ficha del deal para registrar en un paso minutas de llamadas, acuerdos de reunión o mensajes clave con fecha y hora inmutable.
- **Problema real:** El campo de notas actual sobreescribe todo el texto anterior y no permite saber qué se acordó hace dos semanas ni quién fue el responsable.
- **Usuario solicitante:** Sales Representative.
- **Valor esperado:** **Alto** | **Esfuerzo:** **M**
- **Arquitectura:** Bounded context `Activity & Engagements Context` (`Interaction`, `Touchpoint`).
- **Competencia:** HubSpot y Close destacan el timeline centralizado de actividad como su principal herramienta de colaboración interna.

### Feature 6: Captura Express de Prospectos B2B (Quick-Lead Intake)
- **Definición en una frase:** Modal ágil con autocompletado para dar de alta simultáneamente una empresa, su contacto clave y la primera oportunidad comercial en menos de 20 segundos.
- **Problema real:** El flujo actual requiere navegar a Clientes, crear la empresa y luego vincular un deal, desincentivando la carga inmediata durante una llamada telefónica.
- **Usuario solicitante:** Sales Representative.
- **Valor esperado:** **Medio** | **Esfuerzo:** **S**
- **Arquitectura:** Orquestación en Application Layer coordinando `Customer 360 Context` (`Account`, `Contact`) y `Pipeline Context` (`Deal`).
- **Competencia:** Pipedrive ofrece el botón flotante universal "+" con atajo de teclado para ingresar prospectos instantáneos.

### Feature 7: Embudo de Conversión por Etapas (Conversion Funnel Analysis)
- **Definición en una frase:** Gráfico interactivo que calcula el porcentaje de retención y pérdida de deals entre cada fase del ciclo de ventas para identificar cuellos de botella operativos.
- **Problema real:** Las barras actuales solo indican capital estático acumulado, ocultando si la empresa es ineficiente negociando precios o calificando prospectos.
- **Usuario solicitante:** Sales Director y Dirección General.
- **Valor esperado:** **Alto** | **Esfuerzo:** **M**
- **Arquitectura:** Bounded context `Analytics & Reporting Context` (materializado vía eventos outbox en la vista CQRS `pipeline_funnel_summary`).
- **Competencia:** Salesforce y HubSpot comercializan este reporte en sus planes profesionales como el indicador clave de salud de la fuerza de ventas.

### Feature 8: Cuota y Meta Comercial del Rep (Quota Tracking)
- **Definición en una frase:** Muestra una barra de rendimiento personal frente al objetivo mensual facturado para motivar al vendedor y transparentar el cumplimiento de metas.
- **Problema real:** Los comerciales desconocen su porcentaje de cumplimiento de cuota en tiempo real y dependen de reportes manuales en Excel a fin de mes.
- **Usuario solicitante:** Sales Representative y Sales Director.
- **Valor esperado:** **Medio** | **Esfuerzo:** **M**
- **Arquitectura:** Bounded context `Analytics & Reporting Context` (`RevenueMetric` / forecast vs target).
- **Competencia:** Zoho CRM y Pipedrive incorporan widgets de rendimiento y cuotas individuales en el dashboard principal.

### Feature 9: Importador / Exportador CSV de Clientes y Negocios
- **Definición en una frase:** Herramienta guiada para migrar bases de prospectos desde planillas de cálculo y exportar balances en un clic para auditoría y reportes directivos.
- **Problema real:** Las empresas interesadas en contratar Mefisto tienen su cartera histórica en Excel y rechazan cualquier software que exija carga manual una a una.
- **Usuario solicitante:** Tenant Admin y Sales Director.
- **Valor esperado:** **Alto** (vital para concretar onboarding y cierre de clientes) | **Esfuerzo:** **M**
- **Arquitectura:** Application Service en `Customer Context` con parser CSV y streaming batch; compatible con Modular Monolith.
- **Competencia:** Requisito de entrada indispensable en cualquier solución de software comercial.

### Feature 10: Desglose de Productos / Servicios en Oportunidad (Line Items)
- **Definición en una frase:** Permite componer el importe del deal sumando ítems individuales de un catálogo básico de servicios o licencias en lugar de forzar un valor plano arbitrario.
- **Problema real:** En ventas B2B, los contratos se componen de tarifas de implementación más abonos mensuales; un importe total a mano impide analizar qué producto se vende más.
- **Usuario solicitante:** Sales Representative y Finanzas.
- **Valor esperado:** **Medio** | **Esfuerzo:** **M**
- **Arquitectura:** Requiere extender el aggregate `Deal` en `Pipeline Context` incorporando la entidad `DealItem` / catálogo referencial.
- **Competencia:** Pipedrive y HubSpot habilitan la solapa "Productos" dentro del negocio en planes intermedios.

---

## 3. Lo que Hay que Sacar o Simplificar (Limpieza de Ruido)

Construir un producto B2B profesional exige eliminar artificios que distraen, degradan la credibilidad en una demostración seria con directivos o añaden riesgo de fallas técnicas:

1. **Eliminar la Mascota EyeTracker (`#eye-tracker-mascot`):**
   - *Por qué estorba:* Dos ojos que siguen el puntero en el encabezado resultan infantiles y restan sobriedad institucional en una reunión con directores financieros o de compras corporativas. No aporta valor operativo y consume ciclos de cómputo innecesarios.
2. **Eliminar el Audio Bencho Perk en Drag & Drop (`benchoSound`):**
   - *Por qué estorba:* Un CRM comercial se utiliza en oficinas abiertas, salas de reuniones o durante llamadas con clientes. Que el navegador emita tonos y chasquidos al arrastrar tarjetas resulta invasivo e inaceptable en un contexto laboral serio. El hecho de que ya se haya tenido que implementar un botón de mute en el header confirma que la función genera fricción.
3. **Desactivar PullToRefresh en entornos Desktop:**
   - *Por qué estorba:* Pull-to-refresh es un patrón estrictamente táctil para pantallas móviles. En computadoras de escritorio genera conflictos directos con la selección de texto del pipeline y el desplazamiento vertical con trackpad o rueda del mouse (como evidenciaron los tres errores documentados en `QA_REPORT.md`). Debe restringirse exclusivamente a resoluciones móviles táctiles (`@media (pointer: coarse)`) o removerse en favor de un botón explícito de refresco.
4. **Reemplazar los Insights de Texto Fijos en Reportes:**
   - *Por qué estorba:* Las tarjetas fijas que mencionan a "Altura Capital" y "Norte Logística" son textos hardcodeados en el HTML. En una prueba con datos propios del cliente, esto confunde de inmediato al comprador y revela que la herramienta no es inteligente. Si una métrica no se calcula dinámicamente con los datos de la sesión, debe eliminarse de la vista.
5. **Atenuar o suprimir el Tilt 3D en las Tarjetas:**
   - *Por qué estorba:* El efecto de inclinación 3D sobre las tarjetas de deals agrega carga gráfica continua al procesador y modifica la hitbox del mouse al momento de hacer click en "Detalle". Un comercial necesita precisión y velocidad de lectura, no efectos tridimensionales.

---

## 4. Estrategia de Monetización y Métrica de Norte

### 4.1 Unidad de Valor
La unidad de facturación debe ser **por Asiento (Per Seat / Usuario activo por mes)** con facturación anual bonificada (modelo SaaS B2B estándar de la industria).
- **Razón de negocio:** El costo marginal del CRM crece con los usuarios concurrentes y los roles en el equipo comercial. Cobrar por volumen de deals castigaría a los clientes que cargan más prospectos; cobrar por usuario alinea el cobro con la cantidad de personas que obtienen productividad diaria.

### 4.2 Empaquetamiento de Planes

| Plan | Enfoque de Mercado | Prestaciones y Límites | Valor Percibido |
| :--- | :--- | :--- | :--- |
| **Starter (Piloto)** | Microempresas y validación en consultoría (1–2 usuarios). | 1 Pipeline comercial único, hasta 150 deals activos, tablero kanban, directorio de clientes, exportación CSV manual, soporte comunitario. | Permite que el dueño de negocio comience a ordenar su flujo comercial sin barreras de entrada. |
| **Pro (Tracción)** | Equipos comerciales de 3 a 15 vendedores. | Múltiples pipelines, usuarios ilimitados (cobro por usuario), Próxima Acción Obligatoria, Alertas de Inactividad (Deal Rotting), motivos de pérdida obligatorios, reportes de conversión y cuotas, bitácora de actividad. | Convierte al CRM en el panel de control operativo del Sales Director. |
| **Enterprise** *(fuera de roadmap)* | Empresas consolidadas (+15 usuarios). **NO se comercializa hoy.** | Aislamiento estricto multi-tenant con RLS en PostgreSQL, Roles y Permisos RBAC avanzados, API abierta para integración con ERP/telefonía, auditoría inmutable de cambios (`AuditTrail`). **Lo que NO incluye: ni SOC2, ni ISO 27001, ni SLA de uptime garantizado** (Decisión D4). | Documento comercial sin infraestructura detrás. Solo se activa cuando exista presupuesto para el plan Team de Supabase ($599/mes), donde recién empiezan las certificaciones. |

*(Nota de rigor: los valores de precios y límites específicos representan recomendaciones estratégicas de producto y deberán validarse en el proceso de fijación de precios según el mercado objetivo regional).*

### 4.3 Métrica de Norte (North Star Metric)
**Vendedores Activos Semanales con Registro de Actividad (Weekly Active Sellers with Activity Logs — WAS-A).**
- **Definición operativa:** Número de usuarios comerciales que completan al menos 3 interacciones significativas por semana (mover un deal de etapa, agendar una próxima acción o asentar una nota de contacto).
- **Justificación estratégica:** En el mercado de software CRM B2B, la tasa de cancelación (churn) al segundo mes se correlaciona casi al 100% con la falta de adopción de la fuerza de ventas. Si el comercial no entra todos los días a registrar lo que hace, el director cancela la suscripción por considerarlo un gasto inútil. Mantener alta la métrica WAS-A garantiza la retención y la expansión de licencias.

---

## 5. Secuencia de Entrega en 3 Oleadas (Roadmap de Producto)

La secuencia prioriza la relación valor/esfuerzo, asegurando que el producto pueda validarse y venderse de forma preliminar antes de incurrir en costos de infraestructura compleja:

```
[ Oleada 1: Demo Comercial Vendible ] 
           │ (Vanilla JS + LocalStorage / Sin Backend / 2 semanas)
           ▼
[ Oleada 2: Plataforma Transaccional ] 
           │ (Modular Monolith + PostgreSQL RLS + Auth / 6-8 semanas)
           ▼
[ Oleada 3: Escala & Enterprise Intelligence ]
             (CQRS Asíncrono + Outbox + Webhooks + Cuotas / 8-12 semanas)
```

### Oleada 1: Demo Comercial Vendible (Front-end Puro, Sin Backend)
*Objetivo: Lograr que el dueño pueda presentar la solución a clientes potenciales en 5 minutos y cobrar los primeros pilotos de implementación manual.*
- Incorporar la etapa **"Cierre Perdido"** en el kanban con modal para seleccionar el motivo de pérdida y almacenar en `localStorage`.
- Implementar el **Semáforo de Inactividad (Deal Rotting)** mostrando días transcurridos desde la última interacción en cada tarjeta.
- Agregar el **Filtro de Responsable** en el encabezado del pipeline para simular la vista individual del vendedor.
- Incluir el campo de **Próxima Acción Obligatoria** con fecha en el modal de detalle del deal.
- **Limpieza de ruido:** suprimir el sonido Bencho, ocultar la mascota en la vista comercial y desactivar el tilt en cards para ganar sobriedad.
- Persistencia temporal completa en `localStorage` con botón para "Restablecer datos de muestra".

### Oleada 2: Plataforma Transaccional (Modular Monolith & Persistencia)
*Objetivo: Convertir la demo en una aplicación multi-usuario real con base de datos compartida y seguridad multi-tenant.*
- Montaje del runtime **Modular Monolith** según ADR-001 de `ARCHITECTURE.md`.
- Persistencia en **PostgreSQL 16** con esquemas aislados (`iam`, `pipeline`, `customer`, `activity`) y políticas de **Row-Level Security (RLS)** activas (ADR-003).
- Módulo de autenticación (JWT con claims de `tenant_id` y roles RBAC: `TenantAdmin`, `SalesDirector`, `SalesRep`).
- Endpoints RESTful OpenAPI 3.1 para transicionar deals validando invariantes (prohibir cerrar deals sin monto o clientes activos).
- Registro real de historial cronológico en `Activity & Engagements Context` (timeline de minutas y tareas).
- Importador básico de archivos CSV para cargar listas de clientes y contactos masivos.

### Oleada 3: Escala & Enterprise Intelligence (Analítica Avanzada e Integración)
*Objetivo: Posicionar el producto en el segmento corporativo justificando tarifas Enterprise y retención a largo plazo.*
- Activación del pipeline de eventos asíncronos con **Transactional Outbox y CDC** hacia el esquema `analytics` (ADR-002).
- Dashboard interactivo con **Embudo de Conversión Real (Funnel Stage-to-Stage)** y cálculo automatizado de velocidad de ventas.
- Panel de control de **Cuotas y Metas Comerciales** por vendedor y equipo.
- Gateway de Webhooks para ingesta automática de leads desde formularios externos o plataformas de mensajería corporativa.
- Auditoría inmutable de accesos y modificaciones (`AuditTrail`) para trazabilidad interna.
  **Ojo: esto NO es cumplimiento normativo.** No se comercializa SOC2 ni ISO 27001
  (Decisión D4): esas certificaciones arrancan en el plan Team de Supabase, a $599/mes,
  y están fuera del roadmap actual.

---

## 6. Los 5 Riesgos Críticos de Producto y su Mitigación

1. **Riesgo 1: Sobre-construcción arquitectónica prematura (Architecture Astronautics)**
   - *El peligro:* Dedicar semanas a configurar Kafka, Debezium CDC y microservicios independientes cuando todavía no hay clientes reales pagando, agotando el presupuesto del proyecto sin validar la demanda.
   - *Mitigación:* Respetar estrictamente la Fase 1 definida en el ADR-001 de `ARCHITECTURE.md`: operar como Modular Monolith en un único proceso con PostgreSQL antes de separar ningún servicio ni sumar brokers externos.

2. **Riesgo 2: Atrapamiento permanente en "Modo Maqueta"**
   - *El peligro:* Seguir iterando detalles visuales, librerías de micro-interacciones o animaciones cosméticas en HTML/JS vanilla indefinidamente por comodidad, postergando la capa de persistencia y API real.
   - *Mitigación:* Establecer un congelamiento de interfaz al finalizar la Oleada 1; no programar ninguna nueva funcionalidad de UI hasta que la base de datos PostgreSQL y la autenticación mínima estén conectadas.

3. **Riesgo 3: Rechazo del vendedor al registro manual de datos (Fricción Operativa)**
   - *El peligro:* Los comerciales perciben al CRM como una carga burocrática impuesta por la gerencia y continúan gestionando sus tratos en WhatsApp o planillas personales, vaciando de datos el sistema.
   - *Mitigación:* Aplicar la regla de "máximo 3 campos por acción" y registro en 1 clic. Automatizar la creación de fechas y estados para que actualizar un trato tome menos de 10 segundos desde el tablero.

4. **Riesgo 4: Competir por "cantidad de features" frente a gigantes de la industria**
   - *El peligro:* Intentar emular todas las pantallas de Salesforce o HubSpot a menor precio, resultando en un producto de segunda línea, complejo de configurar y sin diferenciación clara.
   - *Mitigación:* Posicionar a Mefisto CRM como una herramienta ultra-rápida, editorial, limpia y sin sobrecarga cognitiva, enfocada 100% en la velocidad del pipeline B2B y el rigor operativo de cierres comerciales.

5. **Riesgo 5: Fuga de datos o aislamiento defectuoso entre clientes corporativos**
   - *El peligro:* En un entorno multi-tenant, un error de filtrado en el backend podría exponer la cartera de clientes o montos de una empresa frente a un competidor directo.
   - *Mitigación:* Cumplir sin excepciones el ADR-003 de `ARCHITECTURE.md`: activar `FORCE ROW LEVEL SECURITY` a nivel del motor PostgreSQL en todas las tablas comerciales, garantizando que el aislamiento no dependa de cláusulas `WHERE` manuales en el código de aplicación.
