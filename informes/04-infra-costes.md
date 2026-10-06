# INFORME 04 — Viabilidad de Infraestructura y Optimización de Costes para Mefisto CRM

**Autor**: FinOps & Platform Engineering Team  
**Fecha**: 2026-10-04  
**Destinatario**: Dirección y Equipo de Producto  
**Estado**: Dictamen Técnico y Financiero  

---

## 1. Estado Actual: Infraestructura de la Demo Hoy

Hoy Mefisto CRM es una maqueta estática pura: archivos planos (`index.html`, `styles.css`, `app.js`, `motion.js`, asset de audio). No tiene backend, no ejecuta procesos de servidor, no tiene base de datos ni consume APIs externas en tiempo de ejecución.

### Requerimiento de cómputo actual
- **Cómputo**: 0 vCPU, 0 RAM asignada.
- **Base de datos**: 0 bytes persistidos en servidor (todo corre en memoria del navegador y `localStorage`).
- **Tráfico**: Transferencia de archivos estáticos (~180 KB transferidos por carga completa sin cache).

### Cómo servirla gratis o casi gratis
Mantener un servidor virtual (VPS o instancia EC2) para servir estos cuatro archivos estáticos es tirar la plata. La demo tiene que servirse en proveedores de Edge hosting estático con CDN global:

1. **Cloudflare Pages (Recomendado)**:
   - **Coste**: **$0 USD/mes** [Verificado: [developers.cloudflare.com/pages/platform/pricing](https://developers.cloudflare.com/pages/platform/pricing/) · Octubre 2026].
   - **Beneficios**: Ancho de banda ilimitado gratuito, SSL automático, protección DDoS básica, distribución en más de 300 puntos de presencia (PoP), deploy directo desde el repositorio GitHub (`main`). Latencia sub-20ms en Argentina, América Latina y Europa.
2. **GitHub Pages (Alternativa inmediata)**:
   - **Coste**: **$0 USD/mes** [Verificado: [docs.github.com/pages](https://docs.github.com/en/pages) · Octubre 2026].
   - **Beneficios**: Ya está en el repo (`joaquin-tabarcache/mefisto-crm`), se activa con dos clics en Settings → Pages. Límite de 100 GB/mes de ancho de banda (más que sobrado para miles de visitas a la demo).
3. **Dominio personalizado**:
   - Compra opcional de dominio (ej. `mefistocrm.com` o `.app`): **~$10 a $14 USD/año** (~$1/mes) [Verificado: [cloudflare.com/products/registrar](https://www.cloudflare.com/products/registrar/) · Octubre 2026]. Cero costo de hosting.

**Veredicto Estado Actual**: La demo no debe costarle al negocio ni un solo centavo mensual.

---

## 2. Camino a Producción en 3 Etapas

El error clásico en startups B2B es dimensionar la infraestructura del Día 1 como si fuéramos Salesforce con 50.000 requests por segundo. El camino a producción tiene que pagarse con ingresos, no con deuda técnica ni quema de caja.

### Etapa 0: Validación y Demo Pública (Semana 1 a 4)
- **Objetivo**: Conseguir feedback de potenciales compradores mostrando la maqueta viva sin fricción.
- **Servicios necesarios**:
  - Hosting estático: Cloudflare Pages ($0 USD/mes) [Verificado: [developers.cloudflare.com/pages/platform/pricing](https://developers.cloudflare.com/pages/platform/pricing/) · Octubre 2026].
  - Dominio propio: Registro anual prorrateado ($1 USD/mes) [Verificado: [cloudflare.com/products/registrar](https://www.cloudflare.com/products/registrar/) · Octubre 2026].
- **Proveedor**: Cloudflare + Registrador DNS (Cloudflare Registrar o Namecheap).
- **Coste estimado**: **$0 a $1 USD/mes**.
- **Qué NO hace falta todavía**: Absolutamente ningún backend, base de datos, Docker, Kubernetes, Redis, ni servicios de autenticación.

### Etapa 1: MVP Comercial con Primeros Clientes Reales (Mes 2 a 6 · 5 a 20 clientes, ~50–200 usuarios · Decisión D3)
- **Objetivo**: Convertir la demo en un sistema transaccional real donde 5 a 20 empresas carguen clientes, muevan deals y registren actividad diaria.
- **Servicios necesarios**:
  - **Frontend**: Cloudflare Pages ($0 USD/mes) [Verificado: [developers.cloudflare.com/pages/platform/pricing](https://developers.cloudflare.com/pages/platform/pricing/) · Octubre 2026].
  - **Backend API**: Monolito modular empaquetado en un solo contenedor Docker (Node.js/Fastify o Go).
    - Opción A (PaaS gestionado): Render Starter ($7 USD/mes) [Verificado: [render.com/pricing](https://render.com/pricing) · Octubre 2026] o Railway Hobby ($5/mes con crédito) / Pro ($20/mes) basado en consumo [Verificado: [railway.com/pricing](https://railway.com/pricing) · Octubre 2026].
    - Opción B (VPS austero): Hetzner Cloud CX23 (2 vCPU AMD x86, 4 GB RAM, 40 GB NVMe, 20 TB tráfico) (€5.99 ≈ $6.50 USD/mes) [Verificado: [hetzner.com/cloud](https://www.hetzner.com/cloud) · Octubre 2026].
  - **Base de Datos & Auth**: PostgreSQL 16 con Row-Level Security (RLS) en instancia compartida.
    - Supabase Pro (**$25.00 USD/mes**, incluye 8 GB storage, cómputo Micro 1GB RAM, backups diarios con 7 días de retención, pooler Supavisor y auth integrada para 100k MAU) [Verificado: [supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026] o Neon Serverless (~$12 a $19 USD/mes según consumo) [Verificado: [neon.tech/pricing](https://neon.tech/pricing) · Octubre 2026].
  - **Email Transaccional** (invitaciones, reseteo de contraseña): Resend Free (3.000 emails/mes gratis) [Verificado: [resend.com/pricing](https://resend.com/pricing) · Octubre 2026] o Amazon SES ($0.10 por 1.000 emails) [Verificado: [aws.amazon.com/ses/pricing](https://aws.amazon.com/ses/pricing/) · Octubre 2026] (~$0 a $1 USD/mes).
  - **Backups (Decisión D2)**: Backup diario automático en Supabase Pro + script automatizado (`pg_dump` con gzip cifrado) enviado a Cloudflare R2 ($0 USD/mes por debajo de 10 GB y sin cobro de egress) [Verificado: [cloudflare.com/developer-platform/products/r2](https://www.cloudflare.com/developer-platform/products/r2/) · Octubre 2026]. **NO se contratan los $100/mes de PITR**.
  - **Observabilidad básica**: Sentry Developer Free (5.000 eventos/mes) [Verificado: [sentry.io/pricing](https://sentry.io/pricing) · Octubre 2026] + Better Stack Uptime Free (monitoreo HTTP cada 60s) ($0 USD/mes) [Verificado: [betterstack.com/pricing](https://betterstack.com/pricing) · Octubre 2026].
- **Coste estimado**: **$32 a $35 USD/mes**.
- **Qué NO hace falta todavía**:
  - Ni Kafka ni RabbitMQ (el outbox corre dentro del mismo Postgres con `SKIP LOCKED`).
  - Ni Redis dedicado (Postgres maneja locks y sesiones; el tráfico de 50 usuarios no calienta la CPU).
  - Ni OpenTelemetry Collector / Jaeger / Prometheus / Grafana dedicados.
  - Ni Debezium ni microservicios.

### Etapa 2: Crecimiento y Tracción Comercial (Mes 6 a 18 · 50 a 500 clientes, ~500–5.000 usuarios · Margen de Escala)
- **Objetivo**: Soportar carga empresarial concurrente, alta disponibilidad básica (HA) y reportes analíticos agregados sin degradar el pipeline.
- **Servicios necesarios**:
  - **Frontend**: Cloudflare Pages con CDN activa y reglas de cache de borde ($0 USD/mes en Free; $20 USD/mes si se usa Cloudflare Pro para WAF avanzado) [Verificado: [cloudflare.com/plans](https://www.cloudflare.com/plans/) · Octubre 2026].
  - **Backend API**: Monolito modular escalado horizontalmente (2 a 3 réplicas sin estado detrás de balanceador de carga):
    - En Hetzner: 2x servidores CX23 (€5.99 c/u) o CPX21 + 1 Load Balancer (~$20 a $25 USD/mes total) [Verificado: [hetzner.com/cloud](https://www.hetzner.com/cloud) · Octubre 2026].
    - O en AWS (solo si un contrato corporativo lo exige): ECS Fargate (2 tareas de 0.5 vCPU / 1 GB RAM) + ALB (~$45 a $65 USD/mes) [Verificado: [aws.amazon.com/fargate/pricing](https://aws.amazon.com/fargate/pricing/) · Octubre 2026].
  - **Base de Datos**: PostgreSQL dedicado con disco NVMe rápido, conexión por PgBouncer/Supavisor:
    - Supabase Pro con upgrade de cómputo a Small/Medium ($35 a $65 USD/mes) [Verificado: [supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026] o Managed Postgres en Hetzner / AWS RDS db.t4g.medium (~$60 a $130 USD/mes) [Verificado: [aws.amazon.com/rds/postgresql/pricing](https://aws.amazon.com/rds/postgresql/pricing/) · Octubre 2026].
    - *Aclaración mandatoria (Decisión D4)*: El plan Team de Supabase ($599/mes), donde se ofrecen reportes de cumplimiento SOC2 Type II y SLA de uptime garantizado, **queda expresamente fuera del roadmap y del presupuesto**.
  - **Cache & Colas livianas**: Redis simple (Upstash Pay-as-you-go o instancia Valkey/Redis de 1 GB en el mismo host/cluster) (~$10 a $25 USD/mes) [Verificado: [upstash.com/pricing](https://upstash.com/pricing) · Octubre 2026].
  - **Email**: Resend Pro (50.000 emails/mes, $20 USD/mes) [Verificado: [resend.com/pricing](https://resend.com/pricing) · Octubre 2026] o Amazon SES (~$5 a $15 USD/mes).
  - **Storage de Adjuntos y Archivos**: Cloudflare R2 (cero cobro por egress, $0.015/GB-mes de disco) (~$1 a $5 USD/mes para decenas de GB) [Verificado: [cloudflare.com/developer-platform/products/r2](https://www.cloudflare.com/developer-platform/products/r2/) · Octubre 2026].
  - **Observabilidad**: Sentry Team ($26 USD/mes) [Verificado: [sentry.io/pricing](https://sentry.io/pricing) · Octubre 2026] + Better Stack Logs (~$25 USD/mes) [Verificado: [betterstack.com/pricing](https://betterstack.com/pricing) · Octubre 2026].
- **Coste estimado**: **$85 a $180 USD/mes** (en stack Supabase Pro / Hetzner / SaaS moderno) o **$350 a $550 USD/mes** (en AWS full enterprise).
- **Qué NO hace falta todavía**:
  - Microservicios separados (un monolito modular en Go o Fastify atiende 5.000 usuarios corporativos sin despeinarse en un servidor mediano).
  - Kafka distribuido (BullMQ o River en Postgres procesan decenas de miles de jobs/minuto con una fracción del costo).
  - Cluster de Kubernetes (EKS/GKE): el costo del plano de control ($73/mes solo por existir en EKS) más el overhead de ingeniería no tiene justificación operativa.

---

## 3. Tabla de Costes por Escenario

A continuación se detalla la matriz de costes mensuales proyectados para los 4 escenarios de negocio, ajustada con cotizaciones oficiales vigentes a **Octubre 2026**.  
*Nota de rigor FinOps*: Cada ítem está clasificado explícitamente como **[Verificado]** con su enlace directo a la lista de precios oficial del proveedor y fecha de consulta.

| Componente | Escenario A: Demo / Dev (0 clientes) | Escenario B: Primeros 5 clientes (~50 usuarios) [D3] | Escenario C: 50 clientes (~500 usuarios) [D3] | Escenario D: 500 clientes (~5.000 usuarios) [Margen] | Estado Verificación y Fuente |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hosting Frontend** | $0 (Cloudflare Pages) | $0 (Cloudflare Pages) | $0 (Cloudflare Pages) | $20 (Cloudflare Pro) | **[Verificado]** ([developers.cloudflare.com/pages/platform/pricing](https://developers.cloudflare.com/pages/platform/pricing/) · Octubre 2026) |
| **Hosting Backend** | $0 (No requerido) | $7 (Render Starter) o $6.50 (Hetzner CX23) | $14 (Render 2x Starter) o $20 (Hetzner 2x CX23 + LB) | $75 (Hetzner 3x CPX31 + LB) | **[Verificado]** ([render.com/pricing](https://render.com/pricing) y [hetzner.com/cloud](https://www.hetzner.com/cloud) · Octubre 2026) |
| **Base de Datos (Postgres)**| $0 (Local / Mock) | $25 (Supabase Pro) | $25 a $35 (Supabase Pro base o compute Small) | $65 a $110 (Supabase Pro compute Medium + storage) | **[Verificado]** ([supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026) |
| **Autenticación (IAM)** | $0 (No requerida) | $0 (Supabase Auth hasta 100k MAU) | $0 (Supabase Auth hasta 100k MAU) | $0 (5.000 usuarios cubiertos por los 100k MAU) | **[Verificado]** ([supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026) |
| **Email Transaccional** | $0 (Sin envíos) | $0 (Resend Free 3k/mes) | $20 (Resend Pro 50k/mes) o $1 (SES) | $45 (Resend Pro + add-on o SES) | **[Verificado]** ([resend.com/pricing](https://resend.com/pricing) · Octubre 2026) |
| **Observabilidad & Logs**| $0 (Consola local) | $0 (Sentry Free + Better Stack) | $26 (Sentry Team) + $0 (Better Stack Free) | $26 a $50 (Sentry Team + Logs) | **[Verificado]** ([sentry.io/pricing](https://sentry.io/pricing) y [betterstack.com/pricing](https://betterstack.com/pricing) · Octubre 2026) |
| **Backups & Storage** | $0 (Git) | $0 (Cloudflare R2 < 10GB gratis, $0 egress) | $1 (Cloudflare R2 ~20-50GB, $0 egress) | $10 a $15 (Cloudflare R2 ~500GB a 1TB) | **[Verificado]** ([cloudflare.com/developer-platform/products/r2](https://www.cloudflare.com/developer-platform/products/r2/) · Octubre 2026) |
| **CDN & Egress** | $0 (Cloudflare Free) | $0 (Cloudflare Free) | $0 (Cloudflare Free) | $0 (Cloudflare Free / R2 Zero Egress) | **[Verificado]** ([cloudflare.com/plans](https://www.cloudflare.com/plans/) · Octubre 2026) |
| **TOTAL MENSUAL (USD)** | **$0 USD/mes** | **$32 USD/mes** (rango: $31.50–$35) | **$86 USD/mes** (rango: $60–$110) | **$241 a $325 USD/mes** (rango: $220–$380) | **[Verificado en base y consumo]** |
| **Enterprise / Compliance** | **FUERA DE ROADMAP** | **FUERA DE ROADMAP** | **FUERA DE ROADMAP** | **FUERA DE ROADMAP** | **Decisión D4**: Sin SOC2, ISO 27001 ni Uptime SLA. Supabase Team ($599/mes) no se contrata. |

> **Comparativa de trampa AWS**: Si en lugar de este stack eficiente se implementara la arquitectura literal de `ARCHITECTURE.md` sobre AWS Enterprise (ECS Fargate + ALB + Multi-AZ RDS Postgres + ElastiCache Redis Cluster + MSK Kafka Serverless + NAT Gateways + CloudWatch):
> - Escenario B costaría **~$380 USD/mes** para 5 clientes (inviable y quema de capital).
> - Escenario D costaría **~$1.450 a $2.200 USD/mes**.  
> Nuestra propuesta ahorra más del **85% de caja mensual** preservando confiabilidad de producción.

### 3.1 Coste Detallado para el Horizonte Real del Dueño (5 a 50 Clientes · Decisión D3)

La directiva fijada por el dueño en la **Decisión D3** establece que el horizonte real de negocio para el primer semestre es de **5 a 50 clientes**. La tabla previa del Escenario D (500 clientes) representa exclusivamente un análisis de estrés técnico para garantizar que el software no deba reescribirse a futuro, pero **no representa un pronóstico de gasto a corto plazo**.

El desglose económico para la realidad de negocio del dueño arroja las siguientes cifras:

1. **Horizonte de Arranque: 5 clientes (~50 usuarios totales)**:
   * **Coste mensual consolidado**: **$32.00 USD/mes**.
   * **Desglose exacto**: Frontend $0 (Cloudflare Pages) + Backend $7 (Render Starter) + DB/Auth $25 (Supabase Pro) + Email $0 (Resend Free) + Observabilidad $0 (Sentry Free + Better Stack Free) + Backups $0 (Cloudflare R2 < 10 GB).
   * **Unit Economics (Coste unitario por cliente)**: **$6.40 USD / cliente / mes**. Si el plan SaaS se comercializa a $25–$50 USD/mes por usuario, el margen bruto de infraestructura supera el **95%**.

2. **Horizonte de Tracción: 50 clientes (~500 usuarios totales)**:
   * **Coste mensual consolidado**: **~$86.00 USD/mes** (rango: $60 a $110 USD/mes).
   * **Desglose exacto**: Frontend $0 (Cloudflare Pages) + Backend $14 a $20 (2 réplicas Render Starter o Hetzner CX23 con Load Balancer) + DB/Auth $25 a $35 (Supabase Pro con posible cómputo Small) + Email $20 (Resend Pro 50k emails) + Observabilidad $26 (Sentry Team) + Backups/Storage $1 (Cloudflare R2 ~50 GB).
   * **Unit Economics (Coste unitario por cliente)**: **$1.72 USD / cliente / mes**. A mayor volumen comercial, el costo unitario por empresa cliente disminuye más de un **70%**, reflejando la eficiencia del modelo multi-tenant de esquema compartido con Postgres RLS.

---

## 4. Identificación de Over-Engineering en ARCHITECTURE.md

`ARCHITECTURE.md` es un documento técnico impecable desde la teoría de diseño de sistemas enterprise, pero para una empresa que arranca es un manual de bancarrota operativa. Hay que separar con bisturí lo que es código limpio de lo que es infraestructura cara innecesaria.

### Lista de Over-Engineering a aplazar o reemplazar

1. **Debezium CDC + Kafka / RabbitMQ para Transactional Outbox (Secciones 2, 5 y 6)**
   - **Qué especifica**: Conector Debezium capturando el WAL de Postgres y publicando eventos a Apache Kafka para alimentar la proyección analítica.
   - **Coste y carga operativa**: Apache Kafka administrado (AWS MSK o Confluent) arranca en $150–$300 USD/mes. Kafka Connect / Debezium requiere instancias dedicadas y mantenimiento de esquemas Avro/Schema Registry. Tiempo de ingeniería: 15–20 horas/mes apagando incendios de offsets y particiones.
   - **Sustituto barato**: **Postgres Outbox Polling con `SKIP LOCKED`**. Un worker liviano dentro del backend ejecuta:
     ```sql
     SELECT id, event_type, payload FROM pipeline.outbox
     WHERE status = 'PENDING'
     ORDER BY created_at ASC
     LIMIT 50
     FOR UPDATE SKIP LOCKED;
     ```
     Procesa el evento, actualiza las proyecciones y marca `status = 'PROCESSED'`.
   - **Coste del sustituto**: **$0 USD extra**, 0 infraestructura adicional, entrega exactamente en orden y con cero lag perceptible para 500 clientes.

2. **Redis 7.2 Cluster para Distributed Locks (Redlock) y Rate Limiting (Sección 7.2)**
   - **Qué especifica**: Cluster de Redis con protocolo Redlock para evitar condiciones de carrera en transiciones de etapas de deals y rate limiting de tokens.
   - **Coste y carga operativa**: Redis Cluster administrado cuesta $60–$120 USD/mes. Redlock es notoriamente delicado ante pausas de GC y sincronización de relojes NTP.
   - **Sustituto barato**:
     - *Locks*: **Postgres Row-Level Locks nativos** (`SELECT ... FOR UPDATE` sobre la fila del deal). Está dentro de la misma transacción ACID de la base de datos. Es 100% atómico, inmune a fallos de red y cuesta $0.
     - *Rate Limiting*: Middleware en memoria en el servidor (Token Bucket) o las reglas automáticas de rate limiting de Cloudflare WAF ($0 en plan gratuito o $20 en Pro).
   - **Coste del sustituto**: **$0 USD**. Ahorro directo: ~$80 USD/mes.

3. **Pila de Observabilidad Propia (OpenTelemetry Collector + Jaeger/Tempo + Prometheus + Grafana dedicados) (Secciones 2 y 10)**
   - **Qué especifica**: Correr un agente OTel Collector al lado de la app, Tempo para trazas distribuidas, Prometheus para métricas y Grafana para dashboards.
   - **Coste y carga operativa**: Alojar esa pila requiere al menos 2 servidores pequeños o 1 mediano (mínimo 4 a 8 GB de RAM solo para tragar métricas y trazas), costando $40 a $80 USD/mes si es autogestionado, o cientos de dólares en Datadog/NewRelic.
   - **Sustituto barato**: Sentry (Developer plan gratis, luego Team a $26/mes) cubre captura de errores y trazas distribuidas APM esenciales. Los logs van en JSON a `stdout` y los recolecta el host (Better Stack Logs / Axiom Free tier de 50 GB/mes).
   - **Coste del sustituto**: **$0 a $26 USD/mes**.

4. **Desacople físico en Microservicios y API Gateway Envoy (Secciones 2, 5 y 9)**
   - **Qué especifica**: Separar IAM, Pipeline, Customer y Analytics en microservicios independientes con API Gateway Envoy en Fase 3.
   - **Coste y carga operativa**: Multiplica los despliegues, introduce latencia de red en cada llamada, obliga a implementar Sagas/transacciones distribuidas y requiere orquestación (Kubernetes).
   - **Sustituto barato**: **Modular Monolith permanente**. Mantener la separación de carpetas y esquemas (`iam`, `pipeline`, `customer`, `analytics`) dentro del mismo proceso. Un monolito bien optimizado en Go o Node puede procesar más de 10.000 requests por segundo en una máquina de $40/mes.

5. **PostgreSQL Read Replica para Analíticas en Etapas Iniciales (Sección 2)**
   - **Qué especifica**: Réplica de lectura dedicada exclusivamente a consultas del módulo de Analytics.
   - **Coste y carga operativa**: Duplica la factura de base de datos ($25 a $100 USD/mes extra).
   - **Sustituto barato**: Índices adecuados (GIN en `metadata`, BRIN en `created_at` tal como ya sugiere `ARCHITECTURE.md`) y Materialized Views refrescadas concurrentemente (`REFRESH MATERIALIZED VIEW CONCURRENTLY`). Con 50 o 500 clientes, las agregaciones tardan menos de 10ms en el mismo primario.

### Lo que SÍ es correcto y señal de seniority en ARCHITECTURE.md (No todo es humo)
No hay que tirar todo a la basura. Hay decisiones arquitectónicas de gran lucidez que deben mantenerse intactas:
- **Modular Monolith con Bounded Contexts**: Organizar el código por dominios aislados sin dependencias circulares da velocidad y orden sin costo de servidores.
- **Row-Level Security (RLS) en PostgreSQL**: Es la mejor decisión de todo el documento. Garantiza por motor que el Tenant A jamás lea datos del Tenant B sin tener que pagar una base de datos por cliente (lo que destruiría los márgenes).
- **Postgres como motor unificado**: Usar `JSONB` para metadata, `tsvector` para búsqueda de texto completo y BRIN indexes aprovecha las capacidades nativas de Postgres evitando incorporar motores pesados como Elasticsearch o MongoDB.
- **Idempotency-Key y CloudEvents**: Manejar claves de idempotencia en cabeceras HTTP y estandarizar eventos de dominio previene transacciones duplicadas sin costo de infraestructura.

---

## 5. Top 5 Palancas de Ahorro

Ordenadas de mayor a menor impacto en la cuenta bancaria del negocio:

### 1. Palanca "Postgres Maximizado": Eliminar Redis, Kafka y Elasticsearch
- **Impacto**: **$200 a $450 USD/mes de ahorro** + 20 horas de devops mensuales eliminadas.
- **Mecanismo concreto**:
  - En lugar de Kafka: tabla `pipeline.outbox` leída con `FOR UPDATE SKIP LOCKED`.
  - En lugar de Redis: locks con `SELECT ... FOR UPDATE` o `pg_advisory_lock()`; sesiones y tokens en tabla `iam.sessions` con índice hash.
  - En lugar de Elasticsearch: búsqueda de cuentas con `tsvector` y GIN index en `customer.accounts` (ya diseñado en `ARCHITECTURE.md`).

### 2. Palanca "Edge Cache Agresivo": Cloudflare delante de las lecturas públicas y semi-estáticas
- **Impacto**: **$100 a $250 USD/mes de ahorro** en cómputo de backend.
- **Mecanismo concreto**:
  - Servir el frontend 100% desde Cloudflare Pages (cache en el edge, 0 hits al servidor de origen).
  - Para endpoints de lectura que cambian poco (ej. configuración del pipeline, catálogos de pérdida, opciones de campos personalizados), configurar cabecera HTTP:
    `Cache-Control: private, max-age=60, stale-while-revalidate=300`.
  - Cloudflare absorbe el 85% de las solicitudes GET repetitivas. El backend solo procesa mutaciones reales (POST/PATCH) y lecturas frescas, permitiendo correr 50 clientes en un VPS de $7/mes.

### 3. Palanca "Monolito en VPS Económico" vs. "AWS Cloud Sprawl"
- **Impacto**: **$150 a $300 USD/mes de ahorro** inmediato en cómputo y red.
- **Mecanismo concreto**:
  - Alojar el backend en Hetzner Cloud (datacenter Falkenstein o Ashburn) o Render/Railway en lugar de AWS ECS/EKS.
  - En AWS, la arquitectura base mínima con ALB ($22/mes) + NAT Gateway ($32/mes base + $0.045/GB) + ECS tasks ($25/mes) cuesta ~$80 USD/mes antes de recibir un solo usuario [Verificado: [aws.amazon.com/vpc/pricing](https://aws.amazon.com/vpc/pricing/) · Octubre 2026].
  - En Hetzner, un VPS CX23 (2 vCPU AMD x86, 4 GB RAM, 40 GB NVMe) cuesta €5.99 (~$6.50 USD/mes) e incluye 20 TB de transferencia saliente libre [Verificado: [hetzner.com/cloud](https://www.hetzner.com/cloud) · Octubre 2026]. En Render, una instancia Starter cuesta $7 USD/mes [Verificado: [render.com/pricing](https://render.com/pricing) · Octubre 2026].

### 4. Palanca "Storage con Zero Egress": Cloudflare R2 vs. AWS S3
- **Impacto**: **$30 a $150 USD/mes de ahorro** y protección contra facturas sorpresa.
- **Mecanismo concreto**:
  - Los CRMs acumulan archivos adjuntos (propuestas PDF, contratos firmados, fotos de tarjetas de visita).
  - AWS S3 cobra $0.09 USD por GB descargado hacia internet [Verificado: [aws.amazon.com/s3/pricing](https://aws.amazon.com/s3/pricing/) · Octubre 2026]. Si 50 clientes descargan reportes y adjuntos acumulando 500 GB en un mes de auditoría, S3 cobra $45 USD solo de ancho de banda.
  - Cloudflare R2 tiene **$0 USD en cargos de egress**. El almacenamiento cuesta $0.015/GB/mes (primeros 10 GB gratis) [Verificado: [cloudflare.com/developer-platform/products/r2](https://www.cloudflare.com/developer-platform/products/r2/) · Octubre 2026].

### 5. Palanca "Autenticación Integrada": Supabase Auth / Local JWT vs. Auth0
- **Impacto**: **$35 a $240 USD/mes de ahorro**.
- **Mecanismo concreto**:
  - Auth0 tiene un tier gratuito con límites estrictos; en cuanto se requieren organizaciones multi-tenant o roles B2B personalizados, salta al plan B2B Professional que arranca en ~$130 a $240 USD/mes [Verificado: [auth0.com/pricing](https://auth0.com/pricing) · Octubre 2026].
  - Implementar la emisión de JWT con RS256 mediante librerías nativas del backend validado localmente en memoria sin llamadas externas, o usar Supabase Auth que incluye soporte multi-tenant y 100.000 usuarios activos mensuales (MAU) en su plan Pro de $25/mes [Verificado: [supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026].

---

## 6. Riesgos de Infraestructura y Mitigaciones Operativas

### 1. Riesgo de Proveedor-Latch-In (Vendor Lock-in)
- **El peligro**: Acoplar la lógica de negocio a servicios propietarios (ej. DynamoDB streams, Firebase Rules, AWS Cognito triggers). Si el proveedor duplica sus tarifas o cambia condiciones, migrar cuesta meses de desarrollo.
- **Mitigación**: Adherirse a estándares portables. Código empaquetado en contenedores Docker estándar de Linux (OCI compliant), base de datos PostgreSQL estándar (compatible con cualquier nube o VPS), y almacenamiento compatible con la API S3. Mover Mefisto de Railway a Hetzner o AWS debe ser cuestión de 2 horas de cambio de variables de entorno y migración de base de datos.

### 2. Riesgo de Errores de Configuración en Row-Level Security (RLS)
- **El peligro**: La fuga de información entre competidores es la muerte instantánea de un CRM B2B. Si un desarrollador omite `SET LOCAL app.current_tenant_id` en una conexión reciclada de PgBouncer, el Tenant B podría ver los deals del Tenant A.
- **Mitigación**:
  - Configurar todas las tablas con `ALTER TABLE ... FORCE ROW LEVEL SECURITY` (incluso el dueño de la tabla respeta las políticas).
  - Middleware transaccional obligatorio: cada request HTTP ejecuta la query dentro de una transacción que setea el tenant context:
    ```sql
    BEGIN;
    SELECT set_config('app.current_tenant_id', $1, true); -- true = local a la transacción
    -- operaciones de la app
    COMMIT;
    ```
    Al cerrarse la transacción, el valor se borra automáticamente.
  - Test de integración automatizado en CI/CD que ejecute un ataque simulado: intentar leer datos creados con Tenant A usando credenciales del Tenant B. Si devuelve algo distinto de vacío o 403, el build falla.

#### 3. El "Backup de Schrödinger" (Backups sin verificar y Decisión D2)
- **El peligro**: Creer que hay respaldos porque existe un cron de `pg_dump`, pero descubrir el día del desastre que el script fallaba por permisos, el disco estaba lleno o el dump restaurado da error de sintaxis.
- **Mitigación y Directiva D2**:
  - **SLA Operativo Real**: **RPO ≤ 24 horas, RTO ≤ 60 minutos** (Decisión D2 del dueño).
  - Snapshot diario automatizado provisto por Supabase Pro (7 días de retención).
  - Script secundario programado fuera de horario comercial (`pg_dump` con gzip cifrado GPG) enviado a un bucket privado en **Cloudflare R2** (retención de 30 días, aprovechando el free tier de 10 GB y $0 egress).
  - **Política de PITR ($100 USD/mes)**: **NO se contrata el add-on de PITR** en esta etapa. Se activará únicamente cuando exista un cliente corporativo que contractualmente lo requiera o cuando el negocio supere los $2.000 USD/mes de MRR (Fase 3).
  - **Prueba de restauración automatizada mensual**: Un workflow de GitHub Actions que corre el día 1 de cada mes: descarga el último backup de R2, levanta un contenedor efímero de Postgres, restaura el dump completo y ejecuta `SELECT count(*) FROM pipeline.deals;`. Si la query falla, alerta al equipo inmediatamente.

### 4. Límites de Plan Gratuito que Cortan en Producción (Free-Tier Cliff)
- **El peligro**: Usar tiers gratuitos que "pausan" el servicio tras días de inactividad (ej. Supabase Free pausa a los 7 días de no recibir tráfico web, o Render Free que apaga el contenedor tras 15 minutos de inactividad y tarda 50 segundos en despertar). Un prospecto de un cliente prueba el CRM, la app tarda 1 minuto en cargar o da 502, y se pierde la venta.
- **Mitigación**: Para producción comercial con clientes reales, **prohibido usar planes con sleep mode**. El piso mínimo de producción es un servicio siempre activo ($5 a $25 USD/mes). Los tiers gratuitos quedan relegados exclusivamente a desarrollo y staging.

### 5. Monitoreo Mínimo Contra Cortes Silenciosos
- **El peligro**: La base de datos agota las conexiones a las 2 AM, la API devuelve error 500 y nadie se entera hasta que un cliente llama enfurecido a las 10 AM.
- **Mitigación**:
  - Implementar un endpoint `/health` en el backend que ejecute una query trivial (`SELECT 1;`) verificando conectividad real con la base de datos.
  - Configurar **Better Stack Uptime** en plan gratuito [Verificado: [betterstack.com/pricing](https://betterstack.com/pricing) · Octubre 2026]:
    - Sondeo cada 60 segundos al endpoint `/health`.
    - Alerta configurada vía Webhook a un canal de Telegram o Slack del equipo y notificación push al teléfono móvil ante 2 fallos consecutivos (tiempo de detección < 2 minutos).
    - Coste: **$0 USD/mes**.

---

## 7. Veredicto y Recomendación de Stack

### Stack Recomendado para los Primeros 6 Meses (5 a 50 Clientes · Decisión D3)
Para iniciar la comercialización de Mefisto CRM con coste ultrbajo, máxima confiabilidad y cero fricción operativa:

1. **Frontend**: Cloudflare Pages sirviendo la maqueta estática actual conectada a la API vía `fetch()`.
   - Coste: **$0 USD/mes** [Verificado: [developers.cloudflare.com/pages/platform/pricing](https://developers.cloudflare.com/pages/platform/pricing/) · Octubre 2026].
2. **Backend**: Modular Monolith en un único contenedor Docker (Fastify / Node.js o Go) hosteado en **Render Starter** ($7 USD/mes) [Verificado: [render.com/pricing](https://render.com/pricing) · Octubre 2026] o **Hetzner Cloud CX23** (€5.99 ≈ $6.50 USD/mes) [Verificado: [hetzner.com/cloud](https://www.hetzner.com/cloud) · Octubre 2026].
   - Coste: **~$7.00 USD/mes**.
3. **Base de Datos & Auth**: **Supabase Pro Plan**.
   - Incluye PostgreSQL 16 dedicado con RLS forzado (8 GB espacio, 100k MAU auth, pooler Supavisor en puerto 6543, backups diarios automáticos con 7 días de retención).
   - Coste: **$25.00 USD/mes** [Verificado: [supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026].
4. **Email Transaccional**: **Resend Free Tier** (hasta 3.000 correos al mes en arranque; upgrade a Resend Pro por $20/mes al alcanzar 50 clientes).
   - Coste: **$0 USD/mes** en 5 clientes; **$20 USD/mes** en 50 clientes [Verificado: [resend.com/pricing](https://resend.com/pricing) · Octubre 2026].
5. **Observabilidad**: **Sentry Developer** (gratuito, alertas de errores JS en frontend y backend) + **Better Stack Uptime** (monitoreo HTTP cada 60s).
   - Coste: **$0 USD/mes** en 5 clientes; **$26 USD/mes** (Sentry Team) en 50 clientes [Verificado: [sentry.io/pricing](https://sentry.io/pricing) y [betterstack.com/pricing](https://betterstack.com/pricing) · Octubre 2026].
6. **Backups Secundarios**: Script nocturno `pg_dump` con gzip cifrado enviado a **Cloudflare R2**.
   - Coste: **$0 USD/mes** (almacenamiento < 10 GB y $0 egress) [Verificado: [cloudflare.com/developer-platform/products/r2](https://www.cloudflare.com/developer-platform/products/r2/) · Octubre 2026].

> **Coste Total Mensual Consolidado (Horizonte Real del Dueño):**  
> - **Con 5 clientes**: **$32.00 USD/mes** (~$6.40 / cliente / mes).  
> - **Con 50 clientes**: **~$86.00 USD/mes** (~$1.72 / cliente / mes).  
> Por el valor de una cena de equipo, el sistema opera con infraestructura de nivel productivo comercial, SSL, protección DDoS, backups y monitoreo 24/7 sin quemar caja en servicios sobredimensionados.

### Directivas Mandatorias de Gobierno FinOps (Decisiones D2 y D4)

* **Respaldo y PITR (Decisión D2)**: El producto opera con un **RPO de 24 horas**. **NO se compran los $100/mes del add-on de PITR**. La contratación de PITR queda condicionada al cierre del primer cliente corporativo que contractualmente lo requiera o a la superación de los $2.000 USD/mes de MRR en la Fase 3.
* **Prohibición de Venta de Cumplimiento (Decisión D4)**: **No se comercializa ni se promete en contratos comerciales ni en marketing certificaciones SOC2, ISO 27001 ni SLAs de uptime garantizado**. El plan Team de Supabase ($599/mes) donde comienzan estas garantías está terminantemente fuera del presupuesto y del roadmap comercial. Toda mención a un plan "Enterprise" con certificaciones formales se cataloga como fuera de roadmap.

### Puntos Exactos de Quiebre para Cambiar de Estrategia
No se escala infraestructura por suposiciones; se escala por métricas concretas de negocio y saturación de recursos:

1. **Cuándo incorporar Redis**:
   - *Métrica*: Cuando el backend supere las 100 peticiones por segundo concurrentes o la verificación de sesiones en Postgres represente más del 25% del tiempo de CPU de la base de datos.
   - *Acción*: Levantar una instancia pequeña de Redis/Valkey (128–256 MB en Upstash o en el mismo host) para cache de sesiones y rate limiting.
2. **Cuándo separar la Base de Datos a una instancia dedicada más grande**:
   - *Métrica*: Cuando el tamaño de los datos supere los 20 GB o las conexiones activas al pool alcancen el 80% sostenido durante el horario laboral.
   - *Acción*: Migrar a un cluster Postgres gestionado independiente (Crunchy Bridge o RDS) con réplica de lectura para analíticas.
3. **Cuándo pensar en Microservicios o Mensajería Asíncrona Externa (Kafka/RabbitMQ)**:
   - *Métrica*: **NUNCA antes de tener más de 10 ingenieros full-time trabajando en el código y una facturación mensual superior a $50.000 USD MRR.**  
   - Si un equipo de 3 personas intenta operar microservicios y Kafka, dedicará el 50% de su tiempo a arreglar la infraestructura en vez de vender software. El Monolito Modular con Postgres RLS aguanta perfectamente hasta 1.000 empresas cliente si el código está bien estructurado.
