# Mefisto CRM — Especificación de Arquitectura de Sistema (v1.1.0 — Revisión 2026-10)
**Document Owner**: Backend & Software Architecture Team (`mefisto-backend`)  
**Status**: APPROVED & ACTIVE  
**Classification**: Technical Blueprint & System Design Standard  

---

## 1. Executive Summary & Filosofía Arquitectónica

Mefisto CRM es una plataforma CRM B2B diseñada para unificar la gestión de pipelines de ventas de alta velocidad (Contexto Pipeline), el registro unificado de cuentas y contactos (Contexto Customer 360) y proyecciones analíticas de conversión (Contexto Analytics & Reporting).

Diseñado bajo la síntesis de **Domain-Driven Design Estratégico (DDD)**, **Arquitectura Hexagonal (Puertos y Adaptadores)** y **Event-Driven CQRS**, esta arquitectura balancea la velocidad de entrega en etapas tempranas con una separación estricta que permite evolucionar hacia microservicios distribuidos sin reescrituras de código ni acoplamiento oculto.

### Axiomas Arquitectónicos Fundamentales
1. **Aislamiento de Dominio**: Las reglas de negocio e invariantes residen en el núcleo interno, desacopladas de persistencia, frameworks web, transporte y mecanismos de red.
2. **Fronteras Defensivas**: La comunicación entre módulos se realiza exclusivamente mediante eventos de dominio y contratos explícitos. Los JOINs cruzados entre esquemas de base de datos están estrictamente prohibidos.
3. **Evolución Pragmática (Monolito Modular Primero)**: La complejidad operacional debe ganarse. El sistema inicia como un único artefacto desplegable compuesto por módulos aislados, garantizando un camino de extracción a microservicios limpio y sin fricción cuando la tracción del negocio o la autonomía de equipos lo justifiquen.
4. **Seguridad y Confianza Cero por Defecto**: Aislamiento estricto multitenant garantizado en el motor mediante Row-Level Security (RLS) en PostgreSQL, autenticación mediante OAuth2/OIDC con RBAC granular, y observabilidad estructurada en flujos transaccionales.

### 1.1 Horizonte Operativo y Dimensionamiento Real (Fase 1: Meses 1 a 6)

Alineado con las decisiones de producto consolidadas en `informes/DECISIONES-FASE2.md` (Decisión D3), el dimensionamiento de ingeniería se establece sobre un horizonte real de validación comercial temprana:

| Parámetro | Horizonte Actual (Fase 1: Meses 1–6) | Proyección Futura (Fase 2 / Escala) [Fuera de Horizonte] | Notas Técnicas y Supuestos |
| :--- | :--- | :--- | :--- |
| **Organizaciones (Tenants)** | **5 a 50 empresas** | 100 a 300+ empresas | Clientes B2B activos en la plataforma. |
| **Usuarios por Tenant** | **3 a 5 usuarios** | 5 a 10 usuarios | Directores de venta, ejecutivos comerciales y admins. |
| **Total Usuarios Registrados** | **15 a 250 usuarios** | 500 a 3.000 usuarios | Cuentas registradas en tabla centralizada `iam.users`. |
| **Usuarios Concurrentes Pico** | **10 a 40 usuarios** | 100 a 300 usuarios | Concurrencia simultánea en horario comercial (09:00 a 18:00). |
| **Cuentas por Tenant** | **100 a 300 empresas** | 500+ por tenant | Clientes gestionados en cartera por tenant. |
| **Deals Activos por Tenant** | **20 a 60 en pipeline** | 100 a 250 en pipeline | Oportunidades activas en el tablero Kanban. |
| **Actividades Diarias por Usuario** | **8 a 15 interacciones** | 15 a 30 interacciones | Llamadas, correos, notas, cambios de etapa en deals. |
| **Volumen Total Anual** | **~350.000 a 500.000 filas/año** | ~3.500.000 filas/año | Registros en tablas transaccionales y auditoría. |
| **Almacenamiento Anual** | **~300 a 500 MB/año** | ~2.0 a 3.0 GB/año | Datos y espacio de índices B-Tree en disco. |
| **Throughput Pico Estimado** | **20 a 80 req/min (1–2 req/s)** | 1.000 a 5.000 req/min | Carga soportada con margen holgado por instancia única. |

> [!IMPORTANT]
> **Definición de Alcance**: Cualquier arquitectura orientada a microservicios distribuidos, particionamiento de bases de datos por tenant o clusters de mensajería externa (Kafka/RabbitMQ) queda **formalmente fuera del horizonte actual**. Se opera bajo un monolito modular con base de datos única PostgreSQL gestionada (Supabase Pro $25/mes). El documento conserva el diseño de microservicios como guía de desacople a largo plazo, no como instrucción de implementación inmediata.

---

## 2. High-Level Architecture Overview

```mermaid
flowchart TD
    ClientSPA["Mefisto Web SPA / Mobile Client"] -->|HTTPS / W3C Trace Context| APIGW["API Gateway / Reverse Proxy (Envoy / NGINX)"]
    
    subgraph ModularMonolithRuntime["Mefisto Core — Modular Monolith Runtime"]
        APIGW -->|REST / OpenAPI 3.1| DrivingAdapters["Driving Adapters (HTTP Controllers, Webhooks, WS)"]
        
        subgraph PortsAndMediator["In-Memory Message Bus & Inbound Ports"]
            DrivingAdapters --> AppServices["Application Services / Command & Query Handlers"]
        end

        subgraph BoundedContexts["Isolated Bounded Contexts (Hexagonal Core)"]
            BC_IAM["IAM & Tenancy Context"]
            BC_Pipeline["Pipeline & Deals Context"]
            BC_Customer["Customer 360 Context"]
            BC_Activity["Activity & Engagements Context"]
            BC_Analytics["Analytics & Reporting Context"]
        end

        AppServices --> BoundedContexts
        
        subgraph DrivenAdapters["Driven Adapters (Outbound Ports Implementation)"]
            RepoAdapters["Persistence Adapters (SQLx / Prisma / EF Core)"]
            CacheAdapters["Cache & Lock Adapters (Redis client)"]
            OutboxPublisher["Transactional Outbox Producer"]
        end

        BoundedContexts --> DrivenAdapters
    end

    subgraph PersistenceAndCaching["Data Tier (Zero-Shared-Tables)"]
        RepoAdapters -->|Pool: PgBouncer| PostgresMaster[("PostgreSQL 16 Primary (Logical Schemas)")]
        PostgresMaster -.->|Streaming Replication| PostgresReplica[("PostgreSQL Read Replica")]
        CacheAdapters --> RedisCluster[("Redis 7.2 Cluster (L2 Cache / Distributed Locks / Rate Limiting)")]
    end

    subgraph AsyncEventPipeline["Asynchronous Event Spine"]
        PostgresMaster -->|WAL / Debezium CDC or Poller| OutboxCDC["Outbox Worker (At-Least-Once Delivery)"]
        OutboxCDC --> EventBus["Message Broker (Kafka / RabbitMQ / Cloud PubSub)"]
        EventBus --> AnalyticsConsumer["Analytics Projection Consumer"]
        AnalyticsConsumer -->|Materialized Read Views| PostgresReplica
    end

    subgraph ObservabilityStack["Observability & Telemetry"]
        ModularMonolithRuntime -.->|OTLP Traces, Metrics, Logs| Collector["OpenTelemetry Collector"]
        Collector --> PromGraf["Prometheus & Grafana"]
        Collector --> JaegerTempo["Tempo / Jaeger Tracing"]
    end
```

> [!NOTE]
> **Realización de Infraestructura en Horizonte Actual (Fase 1: 5–50 Tenants)**:
> - **Runtime**: Proceso unificado (Node.js/Fastify) conteniendo los 5 contextos modulares.
> - **Base de Datos**: Instancia única PostgreSQL 16 gestionada (Supabase Pro $25/mes) con Transaction Pooling (Supavisor en puerto 6543) y esquemas segregados (`iam`, `pipeline`, `customer`, `analytics`, `audit`).
> - **Redis y Broker Externo**: Diferidos. En esta fase, los bloqueos de concurrencia se realizan con `SELECT ... FOR UPDATE` nativo de Postgres, el rate limiting opera en memoria de proceso o Cloudflare WAF, y el transporte del Transactional Outbox opera mediante un worker interno con polling `FOR UPDATE SKIP LOCKED` (ver §5 y §7.2).

---

## 3. Domain-Driven Design (DDD) & Bounded Contexts

Mefisto CRM models its business domain around five distinct Bounded Contexts, preventing anemic data models and establishing clear ubiquitous languages (*Ubiquitous Language*).

```mermaid
classDiagram
    direction LR

    class IAMContext {
        +Tenant
        +User
        +Role
        +Permission
        +Session
    }

    class CustomerContext {
        <<Customer 360>>
        +Account
        +Contact
        +CustomerHealthScore
        +CustomFieldDefinition
    }

    class PipelineContext {
        <<Sales Pipeline>>
        +Pipeline
        +Stage (Prospección, Negociación, Propuesta, Cierre / Ganados)
        +Deal
        +DealValue
        +LossReason
    }

    class ActivityContext {
        <<Activity>>
        +Interaction
        +Note
        +ScheduledTask
        +AuditTrail
    }

    class AnalyticsContext {
        <<Analytics & Reporting>>
        +PipelineSnapshot
        +WinProbabilityScore
        +ForecastProjection
        +RevenueMetric
    }

    IAMContext --> CustomerContext : Upstream (Provides Auth & Tenant Identity)
    IAMContext --> PipelineContext : Upstream
    CustomerContext --> PipelineContext : Customer Reference (Id Only)
    PipelineContext --> ActivityContext : Entity Aggregate ID Link
    PipelineContext --> AnalyticsContext : Downstream via Domain Events
    CustomerContext --> AnalyticsContext : Downstream via Domain Events
```

### 3.1 Bounded Context Definitions

| Bounded Context | Ubiquitous Language Highlights | Core Responsibilities | Invariants & Business Rules |
| :--- | :--- | :--- | :--- |
| **Identity & Access Management (IAM)** | `Tenant`, `Principal`, `Admin` (SuperAdmin), `SalesDirector` (Manager), `SalesRep` (Agent), `PermissionScope` | Tenant isolation, authentication, session tokens, cryptographic verification, RBAC rules. | A user cannot access resources across multiple tenants without explicit multi-tenant token switching. |
| **Sales Pipeline & Deals** | `Pipeline`, `Stage`, `Deal`, `Proposal`, `Negotiation`, `ClosedWon`, `ClosedLost` | Lead progression, stage transitions, deal probability, pipeline velocity, SLA thresholds. | A deal cannot transition to *ClosedWon* without a verified currency value and an assigned active Account. Transition to *ClosedLost* mandates a structured `LossReason`. |
| **Customer 360** | `Account`, `Contact`, `Tier`, `LifecycleStage`, `AuditRecord` | Enterprise accounts, individual contacts, hierarchical ownership, profile deduplication. | An Account must maintain at least one Primary Contact. Tax/Corporate IDs must be unique per tenant. |
| **Activity & Engagements** | `Interaction`, `Touchpoint`, `ActivityFeed`, `Task` | Call logs, email sync, meeting notes, tasks, timeline aggregation across deals and accounts. | Interaction records are append-only. Edits produce an immutable audit trail entry. |
| **Analytics & Reporting** | `Forecast`, `WinProbability`, `VelocityIndex`, `Snapshot`, `ChurnRisk` | Historical sales velocity, analytical scoring projection, automated pipeline health indicators. | Read-model only. Rebuilt asynchronously via event streaming; never updates core domain transactional state directly. |

### 3.2 Context Mapping & Communication Contracts
- **IAM to Other Contexts**: *Shared Kernel* for Tenant & User Identity Types (Value Objects: `TenantId`, `UserId`).
- **Customer Context to Pipeline Context**: *Customer/Supplier* relationship. Pipeline references Customers strictly via immutable value identifiers (`AccountId`, `ContactId`). Direct relational database Foreign Keys across schema boundaries are disallowed.
- **Pipeline to Analytics Context**: *Published Language* via asynchronous Domain Events. Analytics consumes events through an **Anti-Corruption Layer (ACL)**, converting external domain events into normalized analytical projection models.

---

## 4. Architectural Style: Hexagonal Architecture (Ports and Adapters)

Every bounded context is encapsulated within a Hexagonal boundary. The business rules have zero knowledge of databases, web frameworks, network protocols, or third-party tools.

```
src/modules/pipeline/
├── domain/                         # Pure Business Logic (ZERO dependencies)
│   ├── model/
│   │   ├── deal.aggregate.ts       # Deal Aggregate Root
│   │   ├── stage.entity.ts         # Stage Entity
│   │   └── value-objects/
│   │       ├── deal-id.vo.ts
│   │       ├── monetary-value.vo.ts
│   │       └── stage-type.vo.ts    # Prospección, Negociación, Propuesta, Cierre / Ganados
│   ├── events/
│   │   ├── deal-created.event.ts
│   │   ├── deal-stage-moved.event.ts
│   │   └── deal-closed-won.event.ts
│   ├── exceptions/
│   │   └── invalid-stage-transition.error.ts
│   └── repositories/               # Driven Ports (Interfaces)
│       └── deal-repository.port.ts
├── application/                    # Use Cases & Orchestration
│   ├── commands/
│   │   ├── create-deal/
│   │   │   ├── create-deal.command.ts
│   │   │   └── create-deal.handler.ts
│   │   └── move-deal-stage/
│   │       ├── move-deal-stage.command.ts
│   │       └── move-deal-stage.handler.ts
│   ├── queries/
│   │   └── get-pipeline-summary/
│   ├── ports/
│   │   ├── inbound/                # Driving Ports
│   │   │   └── deal-service.port.ts
│   │   └── outbound/               # Driven Ports
│   │       ├── event-publisher.port.ts
│   │       ├── audit-logger.port.ts
│   │       └── notification-gateway.port.ts
│   └── dto/
│       ├── deal-response.dto.ts
│       └── move-deal-request.dto.ts
└── infrastructure/                 # Adapters (Implementations)
    ├── adapters/
    │   ├── primary/                # Driving Adapters
    │   │   ├── http/
    │   │   │   ├── deal.controller.ts
    │   │   │   └── requests/move-deal.http-schema.ts
    │   │   └── websocket/
    │   │       └── pipeline-realtime.gateway.ts
    │   └── secondary/              # Driven Adapters
    │       ├── persistence/
    │       │   ├── deal-postgres.repository.ts
    │       │   └── deal.orm-entity.ts
    │       ├── messaging/
    │       │   └── outbox-event-publisher.adapter.ts
    │       └── cache/
    │           └── deal-redis.cache.ts
```

### Dependency Inversion Rule
Dependencies flow **strictly inward**:  
`Infrastructure (Adapters)` $\rightarrow$ `Application (Use Cases / Ports)` $\rightarrow$ `Domain (Entities / Aggregates / Value Objects)`.  
Violations (such as importing an ORM entity or HTTP request directly into a Domain aggregate) are blocked at CI/CD via architectural linting rules (`eslint-plugin-boundaries` or `ArchUnit`).

---

## 5. Estrategia de Evolución: de Monolito Modular a Microservicios

Mefisto CRM se construye estrictamente como un **Monolito Modular** ejecutado dentro de un único proceso unificado. Esta decisión elimina la sobrecarga de red distribuida, simplifica radicalmente los despliegues y optimiza los costes operativos para el horizonte de 5 a 50 tenants.

```mermaid
flowchart LR
    subgraph Phase1["Fase 1: Monolito Modular (HORIZONTE ACTUAL)"]
        Runtime["Proceso Único (Node.js/Fastify)"]
        DBSchema["PostgreSQL 16 (Esquemas Lógicos: iam, pipeline, customer, analytics, audit)"]
        InProcBus["Mediador en Memoria + Outbox Poller (SKIP LOCKED)"]
        Locks["Locks Nativos: SELECT ... FOR UPDATE"]
    end

    subgraph Phase2["Fase 2: Desacople Asíncrono [Fuera de Horizonte Actual]"]
        Runtime2["Runtime Monolito"]
        Kafka["Broker Externo (RabbitMQ / Kafka)"]
        AnalyticsWorker["Servicio Analytics Independiente"]
        DBSchema2["PostgreSQL OLTP + Réplica/BD Dedicada Analytics"]
    end

    subgraph Phase3["Fase 3: Microservicios Distribuidos [Fuera de Horizonte Actual]"]
        APIGW["API Gateway (Envoy / Cloudflare)"]
        SVC_IAM["Microservicio IAM"]
        SVC_Pipeline["Microservicio Pipeline"]
        SVC_Customer["Microservicio Customer"]
        SVC_Analytics["Microservicio Analytics"]
    end

    Phase1 -.->|Disparador: Tráfico Analítico Saturando OLTP| Phase2
    Phase2 -.->|Disparador: Múltiples Squads Autónomos y Escala Regional| Phase3
```

### Matriz de Disparadores para Transición de Fase

| Dimensión / Métrica | Fase 1: Monolito Modular (Horizonte Actual) | Fase 2: Desacople Asíncrono [Fuera de Horizonte] | Fase 3: Microservicios [Fuera de Horizonte] |
| :--- | :--- | :--- | :--- |
| **Volumen de Tenants** | **5 a 50 organizaciones** (Meses 1–6) | 50 a 200 organizaciones | 200+ organizaciones |
| **Topología de Equipo** | **1–2 desarrolladores** en un único repositorio | 3–5 desarrolladores; división backend / analítica | Múltiples squads autónomos e independientes |
| **Throughput / Carga** | **50 a 500 RPM** agregadas (pico 1–2 req/s) | 5.000+ RPM con analíticas pesadas concurrentes | > 25.000 RPM en subdominios críticos |
| **Frontera de Persistencia** | **Instancia única PostgreSQL 16** (Supabase Pro $25/mo) con esquemas lógicos (`iam`, `pipeline`, `customer`, `analytics`) | BD Monolito OLTP + Instancia/Réplica dedicada para Analytics | Base de datos física independiente por microservicio |
| **Transporte de Outbox** | **Worker interno con polling `FOR UPDATE SKIP LOCKED`** sobre `pipeline.outbox` | Broker de mensajería externo (RabbitMQ o Apache Kafka) | Event Spine distribuido multi-región |
| **Concurrencia y Locks** | **`SELECT ... FOR UPDATE`** nativo a nivel de fila en Postgres | Redis distribuido (Redlock) si hay > 2 instancias | Lease distribuido coordinado en clúster |
| **Estrategia Despliegue** | **Despliegue unificado de artefacto único** | Despliegue independiente del motor analítico | Canaries y pipelines CI/CD autónomos por servicio |

### Reglas de Aislamiento para Garantizar Extracción Futura
1. **Particionamiento por Esquemas**: La base de datos única mantiene esquemas estrictamente separados: `iam`, `pipeline`, `customer`, `activity` y `analytics`. Las foreign keys entre esquemas están **estrictamente prohibidas**.
2. **Desacoplamiento Asíncrono**: Las mutaciones que trascienden contextos se propagan únicamente mediante eventos de dominio vía Transactional Outbox.
3. **Sustitutos Económicos de Infraestructura (Decisión D3)**:
   - **Sustituto de Redis**: Para el horizonte de 5 a 50 tenants, Redis queda **fuera del roadmap**. Los bloqueos de transición de etapa se realizan mediante `SELECT ... FOR UPDATE` en Postgres; el rate limiting se resuelve en memoria del proceso (`@fastify/rate-limit`) o reglas perimetrales en Cloudflare; las consultas leen directo de índices B-tree de PostgreSQL en < 15ms.
     *Métrica disparadora para incorporar Redis*: Despliegue de > 2 instancias de backend concurrentes que requieran coordinación compartida, o latencia de contención transaccional en Postgres p95 > 50ms.
   - **Sustituto de Kafka / RabbitMQ y Debezium**: Los brokers externos quedan **fuera del roadmap**. Se mantiene el patrón **Transactional Outbox** intacto, pero el transporte se resuelve mediante un worker de polling interno utilizando `SELECT ... FOR UPDATE SKIP LOCKED` sobre `pipeline.outbox`.
     *Métrica disparadora para incorporar Broker Externo*: Volumen sostenido de eventos > 1.000 eventos/segundo, o consumo de CPU en Postgres por polling del outbox > 15%.

---

## 6. Event-Driven Architecture & CQRS for Analytics

Transactional sales workflows (Write Model) prioritize strict ACID consistency, whereas sales performance reporting, forecasting, and conversion funnels (Read Model) require high-throughput, denormalized querying.

```mermaid
sequenceDiagram
    autonumber
    actor SalesDir as Sales Director (User)
    participant API as Pipeline HTTP Adapter
    participant CmdHandler as MoveDealStage Command Handler
    participant Aggregate as Deal Aggregate Root
    participant DB as PostgreSQL (pipeline schema)
    participant Outbox as Transactional Outbox Table
    participant CDC as Outbox Worker (Debezium/Worker)
    participant Broker as Event Broker (RabbitMQ/Kafka)
    participant AnalyticsSub as Analytics Projection Consumer
    participant ReadDB as PostgreSQL (analytics schema)
    participant Redis as Redis L2 Cache

    SalesDir->>API: PATCH /api/v1/deals/{id}/stage { "newStage": "CLOSED_WON" }
    API->>CmdHandler: Execute(MoveDealStageCommand)
    CmdHandler->>Aggregate: TransitionToStage(Stage.CLOSED_WON)
    Aggregate->>Aggregate: ValidateInvariants()
    Aggregate-->>CmdHandler: Return DealMovedStageDomainEvent
    
    rect rgb(20, 25, 35)
        Note over CmdHandler,Outbox: Atomic Transaction (Single DB Commit)
        CmdHandler->>DB: UPDATE pipeline.deals SET stage = 'CLOSED_WON'...
        CmdHandler->>Outbox: INSERT INTO pipeline.outbox (event_type, payload, correlation_id)
    end

    CmdHandler-->>API: Command Acknowledged (200 OK)
    API-->>SalesDir: Updated Deal Representation

    CDC->>Outbox: Read uncommitted outbox rows
    CDC->>Broker: Publish 'DealStageMovedEvent'
    CDC->>Outbox: Mark row as PUBLISHED

    Broker->>AnalyticsSub: Consume 'DealStageMovedEvent'
    AnalyticsSub->>ReadDB: UPSERT INTO analytics.pipeline_funnel_summary
    AnalyticsSub->>Redis: Invalidate keys: 'mefisto:prod:ten_alturacapital_0182:analytics:forecast:*'
```

> [!NOTE]
> **Transporte en Fase 1 (Decisión D3)**:
> En el diagrama de secuencia superior, los pasos 332 a 336 muestran la arquitectura meta con broker distribuido (Fase 2/3). En la **Fase 1 operativa (5–50 tenants)**, no existen ni Debezium CDC ni broker externo (Kafka/RabbitMQ). El transporte se resuelve íntegramente dentro del proceso monolito:
> 1. Un worker en segundo plano ejecuta cada 2 segundos:
>    `SELECT id, payload FROM pipeline.outbox WHERE status = 'PENDING' ORDER BY created_at LIMIT 50 FOR UPDATE SKIP LOCKED`.
> 2. El worker invoca directamente el handler del contexto `Analytics` en el mismo proceso.
> 3. El handler proyecta y actualiza la fila en `analytics.pipeline_funnel_summary` y `analytics.activity_daily_summaries`.
> 4. La transacción finaliza marcando la fila del outbox como `status = 'PUBLISHED'`.
> El formato del payload cumple de forma estricta el estándar CloudEvents 1.0 (detallado abajo), garantizando que cuando se conecte un broker en Fase 2, ningún contrato ni schema sufra modificaciones.

### Event Schema Standard (CloudEvents 1.0 Compliant)

```json
{
  "specversion": "1.0",
  "id": "e89c3b88-5c21-4f01-9f93-c46b5a3bb45f",
  "source": "/mefisto/pipeline",
  "type": "com.mefisto.pipeline.deal.stage-moved",
  "datacontenttype": "application/json",
  "time": "2026-10-04T15:30:00.000Z",
  "tenantid": "ten_alturacapital_0182",
  "correlationid": "req_88192a0e-bc44-42b1",
  "data": {
    "dealId": "del_01j98ab7z",
    "previousStage": "NEGOTIATION",
    "newStage": "CLOSED_WON",
    "monetaryValue": {
      "amount": 75000.00,
      "currency": "EUR"
    },
    "ownerId": "usr_salesrep_04",
    "closedAt": "2026-10-04T15:29:58.120Z",
    "metadata": {
      "clientName": "Altura Capital",
      "timeInFunnelDays": 14.5,
      "competitorDisplaced": "Centinela Analytics"
    }
  }
}
```

---

## 7. Arquitectura de Datos y Estrategia de Persistencia (PostgreSQL Multi-Tenant)

### 7.1 Arquitectura de Base de Datos Multi-Tenant en PostgreSQL

El aislamiento de datos se garantiza mediante **Row-Level Security (RLS)** a nivel de motor en PostgreSQL 16, combinado con la inyección de la identidad del tenant (`app.current_tenant_id`) en cada transacción. Esto ofrece la rentabilidad de una base de datos compartida ($25/mes en Supabase Pro) con el rigor de aislamiento de bases físicas separadas.

#### Estándar de Identidad: Adopción Unificada de UUID v4
Se adopta **UUID v4 generado nativamente mediante `gen_random_uuid()`** como estándar homogéneo para todas las claves primarias e identificadores del sistema:
- **Compatibilidad Operativa**: En PostgreSQL 16, `gen_random_uuid()` es una función nativa del motor (vía `pgcrypto` o catálogo interno). No requiere compilar ni gestionar extensiones externas de terceros en C (como `pg_uuidv7`), asegurando compatibilidad inmediata y sin fricción con entornos PaaS gestionados (Supabase Pro).
- **Análisis de Fragmentación B-Tree**: Para el horizonte operativo real de 5 a 50 tenants (~350.000 a 500.000 filas/año acumuladas entre todos los contextos), el tamaño en disco de los índices B-Tree es de apenas unas decenas de megabytes y reside íntegramente en la memoria de trabajo de PostgreSQL (`shared_buffers`). La fragmentación teórica de UUID v4 es completamente imperceptible (< 5 ms en lecturas indexadas). Si el volumen superase los 500 tenants y millones de filas anuales (Fase 3), se evaluará la migración a UUID v7 nativo (disponible en PostgreSQL 17+) o su generación en la capa de aplicación, sin alterar el tipo de datos `UUID` de las columnas.

```sql
-- ============================================================================
-- MEFISTO CRM — ESQUEMA DE BASE DE DATOS MULTI-TENANT (PostgreSQL 16+)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Esquemas lógicos por Bounded Context
CREATE SCHEMA IF NOT EXISTS iam;
CREATE SCHEMA IF NOT EXISTS customer;
CREATE SCHEMA IF NOT EXISTS pipeline;
CREATE SCHEMA IF NOT EXISTS analytics;
CREATE SCHEMA IF NOT EXISTS audit;

-- ============================================================================
-- 1. CONTEXTO IAM (IDENTIDAD, ORGANIZACIONES Y ROLES)
-- ============================================================================

-- Organizaciones / Tenants
CREATE TABLE iam.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(64) UNIQUE NOT NULL,
    legal_name VARCHAR(255) NOT NULL,
    tax_id VARCHAR(64) NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Usuarios registrados en la plataforma
CREATE TABLE iam.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Membresías de usuario en organizaciones (RBAC multi-tenant)
CREATE TABLE iam.memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    role VARCHAR(32) NOT NULL CHECK (role IN ('TENANT_ADMIN', 'SALES_DIRECTOR', 'SALES_REP', 'AUDITOR')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_memberships_tenant_user UNIQUE (tenant_id, user_id)
);

CREATE INDEX idx_memberships_user ON iam.memberships(user_id);
CREATE INDEX idx_memberships_tenant ON iam.memberships(tenant_id);

-- Sesiones y Refresh Tokens
CREATE TABLE iam.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    refresh_token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_tenant ON iam.sessions(user_id, tenant_id) WHERE revoked_at IS NULL;

-- ============================================================================
-- 2. CONTEXTO CUSTOMER 360 (CUENTAS)
-- ============================================================================

CREATE TABLE customer.accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) NULL,
    industry VARCHAR(100) NULL,
    tier VARCHAR(32) NOT NULL DEFAULT 'STANDARD',
    search_vector TSVECTOR GENERATED ALWAYS AS (
        to_tsvector('english', coalesce(name, '') || ' ' || coalesce(domain, '') || ' ' || coalesce(industry, ''))
    ) STORED,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX idx_accounts_tenant_domain ON customer.accounts(tenant_id, domain) WHERE deleted_at IS NULL;
CREATE INDEX idx_accounts_fts ON customer.accounts USING GIN(search_vector);

-- ============================================================================
-- 3. CONTEXTO PIPELINE (OPORTUNIDADES Y TRANSACTIONAL OUTBOX)
-- ============================================================================

CREATE TABLE pipeline.deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    account_id UUID NOT NULL, -- Referencia lógica a customer.accounts(id) SIN Foreign Key física
    title VARCHAR(255) NOT NULL,
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'EUR',
    stage VARCHAR(32) NOT NULL CHECK (stage IN ('PROSPECCION', 'NEGOCIACION', 'PROPUESTA', 'CIERRE_GANADO', 'CIERRE_PERDIDO')),
    win_probability SMALLINT NOT NULL CHECK (win_probability BETWEEN 0 AND 100),
    owner_id UUID NOT NULL,   -- Referencia lógica a iam.users(id) SIN Foreign Key física
    loss_reason VARCHAR(128) NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX idx_deals_tenant_stage ON pipeline.deals(tenant_id, stage) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_tenant_owner ON pipeline.deals(tenant_id, owner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_tenant_account ON pipeline.deals(tenant_id, account_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_created_at_brin ON pipeline.deals USING BRIN(created_at);
CREATE INDEX idx_deals_metadata_gin ON pipeline.deals USING GIN(metadata);

-- Tabla de Transactional Outbox (Eventos de Dominio pendientes de publicación)
CREATE TABLE pipeline.outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    aggregate_type VARCHAR(64) NOT NULL,
    aggregate_id UUID NOT NULL,
    event_type VARCHAR(128) NOT NULL,
    payload JSONB NOT NULL,
    correlation_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ NULL,
    retry_count INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
);

CREATE INDEX idx_outbox_pending ON pipeline.outbox (created_at) WHERE status = 'PENDING';

-- ============================================================================
-- 4. CONTEXTO ANALYTICS & REPORTING (PROYECCIONES Y AGREGADOS DE LECTURA)
-- ============================================================================

-- Agregados diarios por usuario para Heatmap de actividad y reportes comerciales
CREATE TABLE analytics.activity_daily_summaries (
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL, -- Referencia lógica a iam.users(id)
    summary_date DATE NOT NULL,
    call_count INT NOT NULL DEFAULT 0,
    meeting_count INT NOT NULL DEFAULT 0,
    email_count INT NOT NULL DEFAULT 0,
    note_count INT NOT NULL DEFAULT 0,
    deals_moved_count INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (tenant_id, user_id, summary_date)
);

CREATE INDEX idx_analytics_activity_tenant_date ON analytics.activity_daily_summaries(tenant_id, summary_date DESC);

-- Resumen mensual de funnel y proyecciones de conversión por etapa
CREATE TABLE analytics.pipeline_funnel_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    period_date DATE NOT NULL,
    stage VARCHAR(32) NOT NULL,
    deal_count INT NOT NULL DEFAULT 0,
    total_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    currency CHAR(3) NOT NULL DEFAULT 'EUR',
    avg_days_in_stage NUMERIC(5, 1) NOT NULL DEFAULT 0.0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_pipeline_funnel_tenant_period_stage UNIQUE (tenant_id, period_date, stage)
);

CREATE INDEX idx_pipeline_funnel_tenant_period ON analytics.pipeline_funnel_summary(tenant_id, period_date DESC);

-- ============================================================================
-- 5. POLÍTICAS DE ROW LEVEL SECURITY (RLS) OBLIGATORIAS
-- ============================================================================

ALTER TABLE iam.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE iam.memberships FORCE ROW LEVEL SECURITY;

ALTER TABLE iam.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE iam.sessions FORCE ROW LEVEL SECURITY;

ALTER TABLE customer.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer.accounts FORCE ROW LEVEL SECURITY;

ALTER TABLE pipeline.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.deals FORCE ROW LEVEL SECURITY;

ALTER TABLE pipeline.outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.outbox FORCE ROW LEVEL SECURITY;

ALTER TABLE analytics.activity_daily_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.activity_daily_summaries FORCE ROW LEVEL SECURITY;

ALTER TABLE analytics.pipeline_funnel_summary ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics.pipeline_funnel_summary FORCE ROW LEVEL SECURITY;

-- Políticas de aislamiento estricto
CREATE POLICY tenant_isolation_memberships ON iam.memberships
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_sessions ON iam.sessions
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_accounts ON customer.accounts
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_deals ON pipeline.deals
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_outbox ON pipeline.outbox
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_activity_summaries ON analytics.activity_daily_summaries
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_funnel_summary ON analytics.pipeline_funnel_summary
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
```

#### Integridad Referencial entre Esquemas: Tradeoff Asumido y Salvaguardas

Las columnas `pipeline.deals.account_id` y `pipeline.deals.owner_id` hacen referencia a entidades maestras (`customer.accounts.id` e `iam.users.id` respectivamente) pero **no cuentan con restricciones Foreign Key físicas en la base de datos**.

1. **Tradeoff Asumido**:
   - *Por qué se prohíben FKs entre esquemas*: Conforme al principio DDD de Bounded Contexts y el ADR-001, cada módulo es propietario soberano de sus datos. Establecer constraints DDL entre esquemas acoplaría los metadatos de PostgreSQL, bloquearía la capacidad de extraer módulos a bases de datos independientes en el futuro y generaría bloqueos cruzados en migraciones DDL.
   - *Riesgo asumido*: El motor de base de datos no rechaza automáticamente escrituras con identificadores inválidos ni propaga borrados en cascada.
2. **Salvaguardas e Invariantes en la Capa de Aplicación**:
   - **Validación en Application Services**: Toda operación de creación o actualización de deal invoca puertos de consulta de lectura (`AccountExistencePort`, `UserExistencePort`) que verifican que el `account_id` y `owner_id` existan y pertenezcan al mismo `tenant_id` antes de emitir la transacción SQL.
   - **Prohibición Estricta de Borrado Físico (Hard Delete)**: Tanto `customer.accounts` como `iam.users` implementan borrado lógico mediante la columna `deleted_at`. El comando `DELETE FROM customer.accounts` está expresamente prohibido en producción. Las cuentas desactivadas pasan a `deleted_at = NOW()`; los deals históricos conservan su referencia intacta sin apuntar a registros inexistentes.
3. **Consulta de Detección de Huérfanos (Reconciliación Automatizada)**:
   Un proceso automatizado de auditoría ejecuta periódicamente las siguientes consultas para alertar si existen deals desvinculados:
   ```sql
   -- 1. Detección de deals con cuenta inexistente
   SELECT d.id AS deal_id, d.tenant_id, d.account_id, d.title
   FROM pipeline.deals d
   LEFT JOIN customer.accounts a ON d.tenant_id = a.tenant_id AND d.account_id = a.id
   WHERE a.id IS NULL AND d.deleted_at IS NULL;

   -- 2. Detección de deals con propietario inexistente
   SELECT d.id AS deal_id, d.tenant_id, d.owner_id, d.title
   FROM pipeline.deals d
   LEFT JOIN iam.users u ON d.owner_id = u.id
   WHERE u.id IS NULL AND d.deleted_at IS NULL;
   ```
4. **Impacto en Caso de Incumplimiento**:
   Si una cuenta fuese borrada físicamente sin estas salvaguardas, la interfaz de usuario fallaría al intentar renderizar el nombre de la empresa en la tarjeta Kanban (`Cannot read property 'name' of undefined`), y las proyecciones de analíticas generarían sumatorias financieras atribuidas a identidades vacías.

---

### 7.2 Concurrencia, Caching y Sustitutos de Infraestructura (Decisión D3)

Para el horizonte de 5 a 50 tenants, **Redis y los brokers externos (Kafka/RabbitMQ) quedan formalmente fuera del roadmap**. Se implementan sustitutos nativos económicos sobre PostgreSQL y memoria del proceso:

| Función Original | Componente Diferido | Sustituto Operativo en Fase 1 | Métrica Disparadora para Adopción Futura |
| :--- | :--- | :--- | :--- |
| **Bloqueo de Transición de Etapas** | Redis (Redlock) | **`SELECT ... FOR UPDATE` nativo de PostgreSQL** a nivel de fila dentro de la transacción de etapa. | > 2 instancias horizontales concurrentes o contención transaccional en Postgres con p95 > 50 ms. |
| **Rate Limiting de API** | Redis (Token Bucket) | **Rate limiter en memoria de proceso** (`@fastify/rate-limit` con almacenamiento LRU en RAM) o reglas de Cloudflare WAF en el edge (120 req/min). | Múltiples nodos de aplicación que requieran un límite de cuota global sincronizado. |
| **Caché de Lecturas (L2)** | Redis (Cache-Aside) | **Consultas directas indexadas en PostgreSQL 16**. Con < 100k filas, las lecturas indexadas tardan < 15ms y residen en memoria caché de Postgres. | Latencia de lectura en base de datos p95 > 40 ms bajo carga sostenida. |
| **Transporte de Eventos Asíncronos** | Kafka / RabbitMQ + Debezium | **Poller de Transactional Outbox con `FOR UPDATE SKIP LOCKED`** sobre `pipeline.outbox`. | Volumen sostenido > 1.000 eventos/s o consumo de CPU en Postgres por polling > 15%. |

#### Implementación del Bloqueo de Transición con `SELECT ... FOR UPDATE`
```sql
-- Transición segura de etapa de deal con exclusión mutua nativa
BEGIN;
SELECT set_config('app.current_tenant_id', :tenant_id, true);

-- Bloqueo pesimista de fila: evita carreras entre dos ejecutivos moviendo el mismo deal
SELECT id, stage, amount, win_probability 
FROM pipeline.deals 
WHERE id = :deal_id 
FOR UPDATE;

-- Actualización atómica de etapa
UPDATE pipeline.deals 
SET stage = :target_stage, updated_at = NOW() 
WHERE id = :deal_id;

-- Registro atómico en el Transactional Outbox dentro de la misma transacción
INSERT INTO pipeline.outbox (tenant_id, aggregate_type, aggregate_id, event_type, payload, correlation_id)
VALUES (:tenant_id, 'DEAL', :deal_id, 'com.mefisto.pipeline.deal.stage-moved', :cloudevent_json, :correlation_id);

COMMIT;
```

#### Implementación del Poller de Outbox con `SKIP LOCKED`
```sql
-- Worker asíncrono: procesa hasta 50 eventos pendientes sin bloquear otros workers
WITH pending_batch AS (
    SELECT id 
    FROM pipeline.outbox
    WHERE status = 'PENDING'
    ORDER BY created_at ASC
    LIMIT 50
    FOR UPDATE SKIP LOCKED
)
UPDATE pipeline.outbox o
SET status = 'PROCESSING', processed_at = NOW()
FROM pending_batch b
WHERE o.id = b.id
RETURNING o.id, o.tenant_id, o.event_type, o.payload;
```

---

## 8. API Design & OpenAPI Contracts

Mefisto CRM exposes an enterprise-grade RESTful API built against the **OpenAPI 3.1.0** standard, utilizing JSON:API and RFC 7807 Problem Details for consistent error handling.

### Core HTTP Headers & Protocols
- `X-Correlation-ID`: End-to-end tracing identifier, generated at API Gateway if absent.
- `Idempotency-Key`: Mandatory for all state-mutating `POST` and `PATCH` operations. En Fase 1 se persiste en PostgreSQL / memoria del proceso por 24 horas; en fases futuras con Redis se almacena con TTL de 24h.
- `X-Tenant-Context`: Validated against signed JWT claims.
- `Content-Type`: `application/json`

### OpenAPI 3.1 Contract Specification

```yaml
openapi: 3.1.0
info:
  title: Mefisto CRM Core API — Sales Pipeline
  version: 1.0.0
  description: Public API specification for Deal management and Stage movement in Mefisto CRM.
servers:
  - url: https://api.mefistocrm.internal/v1
    description: Production Gateway
paths:
  /deals/{dealId}/stage:
    patch:
      summary: Transition Deal to a new pipeline stage
      operationId: transitionDealStage
      security:
        - OAuth2Bearer:
            - deals:write
      parameters:
        - name: dealId
          in: path
          required: true
          schema:
            type: string
            format: uuid
        - name: X-Correlation-ID
          in: header
          required: false
          schema:
            type: string
        - name: Idempotency-Key
          in: header
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StageTransitionRequest'
      responses:
        '200':
          description: Deal stage transitioned successfully.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/DealResponse'
        '400':
          description: Invalid stage transition or missing required fields.
          content:
            application/problem+json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
        '403':
          description: Forbidden - Insufficient RBAC permissions.
        '409':
          description: Conflict - Concurrent transition lock active.
        '429':
          description: Rate limit exceeded.

components:
  securitySchemes:
    OAuth2Bearer:
      type: oauth2
      flows:
        authorizationCode:
          authorizationUrl: https://auth.mefistocrm.com/oauth/authorize
          tokenUrl: https://auth.mefistocrm.com/oauth/token
          scopes:
            deals:read: Read pipeline deals
            deals:write: Create and transition pipeline deals

  schemas:
    StageTransitionRequest:
      type: object
      required:
        - targetStage
      properties:
        targetStage:
          type: string
          enum: [PROSPECCION, NEGOCIACION, PROPUESTA, CIERRE_GANADO, CIERRE_PERDIDO]
        lossReason:
          type: string
          nullable: true
          description: Required if targetStage is CIERRE_PERDIDO.
        closedNotes:
          type: string
          maxLength: 1000

    DealResponse:
      type: object
      required:
        - id
        - tenantId
        - title
        - stage
        - amount
        - currency
        - updatedAt
      properties:
        id:
          type: string
          format: uuid
        tenantId:
          type: string
        title:
          type: string
        stage:
          type: string
        amount:
          type: number
          format: double
        currency:
          type: string
          example: EUR
        updatedAt:
          type: string
          format: date-time

    ProblemDetails:
      type: object
      required:
        - type
        - title
        - status
        - detail
      properties:
        type:
          type: string
          format: uri
        title:
          type: string
        status:
          type: integer
        detail:
          type: string
        instance:
          type: string
```

---

## 9. Authentication & Authorization (OAuth2 + RBAC)

Mefisto CRM employs an enterprise-grade Identity Federation and Role-Based Access Control model designed for multi-tenant isolation.

```mermaid
flowchart TD
    User([User / Browser SPA]) -->|1. Auth Code Flow + PKCE| AuthServer["OAuth2 / OIDC Authorization Server"]
    AuthServer -->|2. Mint Signed JWT + Tenant Claims| User
    User -->|3. API Request + Bearer Token| APIGateway["API Gateway / Envoy"]
    
    subgraph TokenValidation["Gateway & Context Pipeline"]
        APIGateway -->|4. Validate Signature & Expiration| JWTValidator["RS256 JWT Validator"]
        JWTValidator -->|5. Extract Claims| ClaimsExtractor["Claims (sub, tenant_id, roles, scopes)"]
    end
    
    subgraph RBACEnforcement["Module Guard & Execution"]
        ClaimsExtractor --> RBACGuard{"RBAC Policy Engine"}
        RBACGuard -->|Authorized| DBConnection["DB Connection Pool"]
        DBConnection -->|SET LOCAL app.current_tenant_id| PostgresRLS["PostgreSQL RLS Execution"]
        RBACGuard -->|Forbidden 403| ErrorResponse["RFC 7807 Error Response"]
    end
```

### 9.1 Mapeo de JWT Claims con el Modelo de Identidad (`iam.*`)
Los tokens de acceso son JWTs firmados mediante RS256/EdDSA con una ventana de vida corta (15 minutos). Sus claims se mapean de forma unívoca con las tablas de identidad del esquema `iam` (definidas en §7.1):

```json
{
  "iss": "https://auth.mefistocrm.com",
  "sub": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  "aud": "https://api.mefistocrm.internal",
  "tenant_id": "b1eebc99-9c0b-4ef8-bb6d-6bb9bd380b22",
  "email": "director@alturacapital.com",
  "roles": ["SALES_DIRECTOR"],
  "permissions": [
    "deals:read",
    "deals:write",
    "deals:transition",
    "analytics:read_forecasts",
    "accounts:read"
  ],
  "exp": 1791129600,
  "iat": 1791126000
}
```

- `sub`: Identificador UUID del usuario, correspondiente a `iam.users.id`.
- `tenant_id`: Identificador UUID de la organización activa, correspondiente a `iam.organizations.id`. El usuario debe contar con un registro activo en `iam.memberships` para dicho par `(tenant_id, user_id)`.
- `roles`: Roles asignados al usuario en la organización activa, extraídos de `iam.memberships.role`.
- **Inyección en Conexión SQL**: Tras validar la firma y expiración del JWT en el API Gateway / Auth Guard, la transacción toma una conexión del pool y ejecuta:
  ```sql
  SELECT set_config('app.current_tenant_id', claims.tenant_id, true);
  ```
  El tercer parámetro (`is_local = true`) garantiza que al cerrarse la transacción (`COMMIT` o `ROLLBACK`), la variable se destruye automáticamente, impidiendo la contaminación cruzada en el pooler transaccional (Supavisor / PgBouncer).

### 9.2 Role Hierarchy Matrix (Roles RBAC de Negocio)

Los roles corresponden a la restricción `CHECK (role IN ('TENANT_ADMIN', 'SALES_DIRECTOR', 'SALES_REP', 'AUDITOR'))` en `iam.memberships`:

| Role | Título de Dominio | Permisos y Alcance de Datos |
| :--- | :--- | :--- |
| **TENANT_ADMIN** | Super Administrador / Propietario de Organización | Configuración de tenant, gestión de miembros/usuarios, auditoría y parametrización de etapas. |
| **SALES_DIRECTOR** | Director Comercial / Pipeline Manager | Visibilidad global del pipeline del tenant, reasignación de deals, acceso a proyecciones analíticas y forecast. |
| **SALES_REP** | Ejecutivo Comercial / Vendedor | Lectura/escritura restringida a sus deals asignados (`owner_id = user_id`), cuentas asociadas y actividades propias. |
| **AUDITOR** | Auditor / Observador | Acceso de solo lectura transversal a deals, métricas y reportes del tenant. Cero permisos de mutación. |

---

## 10. Observability, Telemetry & Reliability Engineering

Mefisto CRM enforces full-stack observability following the **Three Pillars (Logs, Metrics, Traces)** and site-reliability patterns.

```mermaid
flowchart LR
    Service["Mefisto Application Runtime"] -->|W3C Trace Context| Traces["Distributed Traces (OTLP / Tempo)"]
    Service -->|Structured JSON| Logs["Centralized Logs (Elasticsearch / Loki)"]
    Service -->|Prometheus /metrics| Metrics["Time Series Metrics (Prometheus / Grafana)"]

    subgraph SLODashboard["Golden Signals & SLO Dashboard"]
        Traces --> P95["Latency (p95 < 200ms)"]
        Logs --> Errors["Error Budget (HTTP 5xx < 0.1%)"]
        Metrics --> Traffic["Throughput & Saturation (CPU, DB Pool)"]
    end
```

### 10.1 Structured Logging Standard (Logstash/JSON)
Every log line must include contextual diagnostic data. Raw text logging is rejected.

```json
{
  "timestamp": "2026-10-04T15:32:01.402Z",
  "level": "WARN",
  "message": "High pipeline stage residency detected for deal aggregate",
  "context": {
    "module": "pipeline",
    "tenant_id": "ten_alturacapital_0182",
    "user_id": "usr_salesrep_04",
    "correlation_id": "req_88192a0e-bc44-42b1",
    "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
    "span_id": "00f067aa0ba902b7",
    "deal_id": "del_01j98ab7z",
    "days_in_current_stage": 42
  }
}
```

### 10.2 Reliability Engineering & Fault Tolerance
1. **Circuit Breakers**: Integraciones salientes (disparo de correos transaccionales, webhooks externos de notificación) operan bajo políticas de circuit breaker (umbral: 50% de fallos en ventana de 10s $\rightarrow$ estado Open por 30s $\rightarrow$ probe Half-open).
2. **Timeout Budgets**:
   - Peticiones HTTP Inbound: Máximo 5.000 ms.
   - Consultas a Base de Datos (PostgreSQL): `statement_timeout` configurado a 2.000 ms a nivel de sesión transaccional.
   - Worker Asíncrono de Outbox: Intervalo de polling de 2.000 ms; timeout de ejecución de batch de 5.000 ms.
3. **Dead Letter Queues (DLQ)**: Los eventos envenenados del outbox se reintentan hasta 3 veces con retroceso exponencial (`retry_count >= 3`). Al agotarse los reintentos, el registro pasa a `status = 'FAILED'` en `pipeline.outbox` para análisis del operador, sin detener el procesamiento del resto del lote.
4. **Degradación Elegante**: Si la proyección analítica experimenta demoras o fallos, el pipeline Kanban transaccional continúa operando con normalidad; los widgets de reporte visualizan métricas cacheadas en memoria o estimaciones del último corte.

### 10.3 Estrategia de Respaldo, RPO y Recuperación ante Desastres (Decisión D2)

Para mantener los costes de infraestructura dentro del límite de $25.00 USD/mes de la Fase 1, se ajusta el objetivo de recuperación a un modelo pragmático y sostenible:

- **RPO (Recovery Point Objective) Operativo**: **24 horas** (pérdida máxima admisible en el peor escenario de desastre total).
- **RTO (Recovery Time Objective) Operativo**: **≤ 2 horas** (tiempo estimado para levantar una nueva instancia y restaurar el snapshot).
- **Mecanismos de Respaldo Activos**:
  1. *Backup Diario Automatizado*: Incluido en el plan Supabase Pro ($25/mes) con ventana de retención rotativa de 7 días.
  2. *Backup Lógico Diario Exportado*: Tarea automatizada programada (`cronjob` diario a las 03:00 UTC) que ejecuta `pg_dump` con compresión `zstd` y lo transfiere a un bucket de almacenamiento de objetos independiente (Cloudflare R2, coste marginal ~$0.00–$1.00/mes).
- **Criterio Disparador para la Contratación de PITR**:
  > [!IMPORTANT]
  > La activación del add-on de **Point-in-Time Recovery (PITR de Supabase, coste adicional de $100.00 USD/mes)** para garantizar un RPO ≤ 5 minutos queda **expresamente congelada** hasta la entrada del **primer cliente de pago en producción (Fase 3)** cuyo contrato o volumen de ventas exija formalmente retención continua de WALs.

### 10.4 Marco de Cumplimiento Normativo y Exclusión de SLAs Comerciales (Decisión D4)

Mefisto CRM se comercializa en tiers Starter y Pro para equipos de ventas comerciales:

> [!WARNING]
> **Exclusión Explícita de Certificaciones y SLAs Contractuales**:
> 1. **Sin Certificación SOC2 ni ISO 27001**: Las certificaciones formales de seguridad (SOC2 Type I/II e ISO/IEC 27001) quedan **TERMINANTEMENTE FUERA DEL ROADMAP ACTUAL**. Ningún material comercial, propuesta técnica o documentación puede afirmar o sugerir que el sistema cuenta con dichas certificaciones.
> 2. **Sin SLA de Uptime Garantizado**: No se comercializa ni se suscribe ningún acuerdo contractual de nivel de servicio con penalizaciones financieras por indisponibilidad (SLA de uptime 99.9%).
> 3. **Disparador para su Consideración**: Estas certificaciones y compromisos contractuales de disponibilidad se evaluarán exclusivamente cuando prospectos calificados del segmento Enterprise financien contractualmente la transición hacia el plan Supabase Team ($599/mes mínimo) más los costes de auditoría externa y consultoría de cumplimiento (~$20.000 a $50.000 USD).

---

## 11. Architectural Decision Records (ADRs)

---

### ADR-001: Adoption of Modular Monolith with Schema Separation over Initial Microservices

#### Status
**ACCEPTED**

#### Context
Early-stage architectural planning for Mefisto CRM faced pressure to deploy independent microservices immediately to satisfy anticipated scale. However, premature distributed systems introduce network latency, distributed transaction overhead (2PC/Sagas), dual-deploy complexities, and substantial devops toil for a core engineering team. We need an architecture that supports high engineering velocity now, while preventing architectural rot and ensuring clean boundaries for future extraction.

#### Decision
We will build Mefisto CRM as a **Modular Monolith** in a single deployable runtime, organized into strictly decoupled Bounded Contexts. To ensure absolute data isolation:
- A single PostgreSQL cluster will be used, but each bounded context is assigned an isolated database schema (`iam`, `pipeline`, `customer`, `analytics`).
- Foreign keys between distinct schemas are **strictly forbidden**.
- Inter-module communication within the process occurs via an in-memory mediator pattern or asynchronous domain events.
- Direct module-to-module internal table queries are strictly blocked.

#### Consequences
- **Positive**: Simplified single-artifact continuous deployment; fast local developer feedback loops; zero distributed network latency for internal transactions; straightforward atomic outbox commits.
- **Negative**: Requires strict discipline and automated architectural linting to prevent developers from bypassing module boundaries; runtime scaling is unified across all modules until specific modules are extracted.

---

### ADR-002: CQRS with Transactional Outbox Pattern for Analytics Read Projections

#### Status
**ACCEPTED (Implementation Amended by ADR-004)**

#### Context
Mefisto CRM features two fundamentally distinct database access profiles:
1. **Pipeline Module**: High-frequency, transactional, low-latency writes (moving deals, logging activities, updating stages).
2. **Analytics & Reporting Module**: Heavy aggregation queries (sales funnels, historical conversion rates, win/loss probabilities, predictive velocity) requiring multi-table scans across large time horizons.
Running analytical aggregations directly against transactional OLTP tables causes lock contention, degraded write latency, and violates context boundaries.

#### Decision
We adopt **Command Query Responsibility Segregation (CQRS)**:
- The Write Model (Commands) processes mutations within the `pipeline` and `customer` schemas.
- Domain state changes emit Domain Events written atomically to an `outbox` table within the same ACID database transaction.
- An Outbox Worker processes events to feed the read projections.
- The `analytics` context consumes these events to asynchronously populate pre-computed read projections and materialized views optimized for the frontend analytics panel.

#### Implementation Amendment (Revisión 2026-10 — Decisión D3)
Para el horizonte de 5 a 50 tenants (Fase 1), el patrón Transactional Outbox y el contrato CloudEvents se preservan íntegramente. No obstante, conforme a lo establecido en **ADR-004**, el transporte se simplifica: en lugar de un clúster externo de Kafka/RabbitMQ con CDC (Debezium), un worker asíncrono interno en el proceso del monolito ejecuta polling con `SELECT ... FOR UPDATE SKIP LOCKED` sobre `pipeline.outbox` y proyecta directamente sobre el esquema `analytics` en la misma base de datos PostgreSQL.

#### Consequences
- **Positive**: Read queries in the analytics engine run sub-50ms without degrading transactional pipeline operations; analytical schemas can be refactored or moved to a dedicated OLAP/data lake without affecting core CRM mechanics.
- **Negative**: Introduces **eventual consistency** (p99 latency < 2 seconds from deal update to forecast dashboard refresh); operational overhead of maintaining an outbox worker.

---

### ADR-003: Row-Level Security (RLS) and Tenant Context Isolation in PostgreSQL

#### Status
**ACCEPTED**

#### Context
As a multi-tenant B2B CRM, Mefisto CRM handles proprietary and confidential sales pipeline data for clients such as Norte Logística, Altura Capital, Vital Health, and Núcleo Tech Systems. Accidental data leakage between competitors using the platform would be catastrophic. We evaluated three tenancy models:
1. Database-per-tenant: Highest isolation, but unsustainable operational overhead and migration costs for small-to-medium clients.
2. Application-filtered queries (`WHERE tenant_id = x` in every query): High risk of developer error or missed filter resulting in security breaches.
3. Schema-per-tenant: Complex schema management, migrations scale linearly with tenant count.

#### Decision
We mandate **PostgreSQL Row-Level Security (RLS)** in a shared database schema:
- Every table across all domains must include a `tenant_id` column of type `UUID`.
- Policies are enforced at the database engine level via `FORCE ROW LEVEL SECURITY`.
- Application connection pools set the session context (`SET LOCAL app.current_tenant_id = '...'`) at the initiation of every transaction, extracted securely from the validated JWT token.

#### Consequences
- **Positive**: Mathematical guarantee against cross-tenant data leakage even in the event of an application-level SQL query omission; efficient resource utilization; single migration pipeline updates all tenants instantly.
- **Negative**: Requires connection pooling configurations (Supavisor / PgBouncer) in transaction mode; debugging queries directly via database GUI clients requires explicitly setting the tenant context session variable.

---

### ADR-004: Adopción de Mecanismos Nativos de PostgreSQL (FOR UPDATE SKIP LOCKED y SELECT FOR UPDATE) en Sustitución de Redis y Broker Externo para Fase 1

#### Status
**ACCEPTED**

#### Context
La Decisión D3 (`informes/DECISIONES-FASE2.md`) fija un horizonte operativo de 5 a 50 tenants en 6 meses y un presupuesto de infraestructura acotado a $25.00 USD/mes (Supabase Pro). La especificación original prescribía Redis 7.2 (para locks distribuidos Redlock, rate limiting y caché L2) y un clúster de mensajería externa (Kafka/RabbitMQ con Debezium CDC) para el transporte del Transactional Outbox.
Esta infraestructura externa representaría un coste adicional de $80–$150/mes y una carga de mantenimiento distribuido injustificada para un equipo de 1–2 ingenieros gestionando un volumen estimado de ~350.000 filas anuales y picos de 1–2 req/s.

#### Decision
Diferir la adopción de Redis y brokers de mensajería externos, sustituyéndolos por primitivas nativas de PostgreSQL 16 y memoria de proceso:
1. **Exclusión Mutua en Etapas**: Se utiliza `SELECT ... FOR UPDATE` a nivel de fila dentro de la transacción SQL del deal, garantizando consistencia ACID sin Redis.
2. **Rate Limiting**: Se gestiona en memoria del proceso monolito (`@fastify/rate-limit` con almacén LRU) o en el edge mediante reglas de Cloudflare WAF.
3. **Transporte de Outbox**: Se preserva la tabla `pipeline.outbox` y el payload CloudEvents 1.0, pero el transporte se ejecuta mediante un worker asíncrono interno con polling `SELECT ... FOR UPDATE SKIP LOCKED` cada 2 segundos.
4. **Caché L2**: Se descarta; el optimizador de PostgreSQL 16 con índices compuestos resuelve lecturas en < 15 ms desde memoria compartida.

#### Criterios de Disparo para Incorporar Componentes Dedicados
- **Redis**: Se incorporará si el monolito escala a > 2 instancias horizontales concurrentes que requieran coordinación distribuida, o si la contención de locks en Postgres genera latencia p95 > 50 ms.
- **Kafka / RabbitMQ**: Se incorporará si el volumen de eventos supera 1.000 eventos/s de forma sostenida, o si el consumo de CPU de Postgres por polling de outbox supera el 15%.

#### Consequences
- **Positivas**: Cero coste adicional de infraestructura ($25/mes fijos); reducción radical de puntos únicos de fallo; testing local simplificado sin dependencias de Docker complejas; el contrato CloudEvents y la tabla Outbox quedan intactos para una transición transparente a broker externo en Fase 2.
- **Negativas**: Capacidad de throughput acotada a ~1.000 eventos/s (suficiente para 10x la carga de Fase 1); el polling de outbox consume ciclos de conexión en el pooler de base de datos.

---

## 12. Verification & Architecture Conformance Checklist

To ensure ongoing architectural compliance during implementation, automated checks must enforce:
- [ ] **Dependency Rule Check**: Domain models must not import any modules from `infrastructure/`, `application/`, or external frameworks (`@nestjs`, `express`, `typeorm`, etc.).
- [ ] **Cross-Schema Query Check**: Zero SQL joins across logical database schemas (`pipeline.*` joined with `customer.*` or `iam.*` must trigger a linter/build failure).
- [ ] **Cross-Schema Orphan Detection Check**: Ejecución periódica de queries de reconciliación para auditar que no existan deals huérfanos sin cuenta o sin propietario asignado.
- [ ] **Outbox Pattern Check**: Every state-mutating command handler must produce an accompanying outbox event entry within the same database transaction.
- [ ] **RLS Validation**: Every newly created table must have `FORCE ROW LEVEL SECURITY` and a verified tenant isolation policy using `app.current_tenant_id`.
- [ ] **OpenAPI Sync**: Automated contract tests verifying API responses match the OpenAPI 3.1 specification via Dredd or Prism.
- [ ] **RPO & Backup Verification Drill**: Verificación mensual automatizada de restauración del backup diario de PostgreSQL en instancia efímera garantizando RTO ≤ 2 horas y RPO de 24 horas.

---

## 13. Revisión 2026-10 (Historial de Decisiones y Ajustes de Arquitectura)

La siguiente tabla resume los ajustes técnicos aplicados en esta revisión para alinear la arquitectura con las decisiones de producto consolidadas en `informes/DECISIONES-FASE2.md`:

| Componente / Área | Modificación Aplicada | Motivo Técnico / Negocio (Fase 1 $\rightarrow$ Fase 2) |
| :--- | :--- | :--- |
| **Volumetría y Escala (§1.1, §5)** | Ajustado a horizonte real de 5–50 tenants en 6 meses (~350k–500k filas/año, ~300–500 MB/año). | Corrección del sobredimensionamiento teórico de Fase 1; alineación con validación comercial (Decisión D3). |
| **Evolución Modular (§5)** | Monolito modular en un único proceso como estándar operativo; microservicios diferidos. | Eliminar sobrecostes de red distribuida y devops prematuro para equipo de 1–2 desarrolladores (Decisión D3). |
| **Esquema Identity (§7.1)** | Definición formal DDL de `iam.organizations`, `iam.users`, `iam.memberships` y `iam.sessions`. | Subsanar omisión de tablas de identidad requeridas para dar soporte a la autenticación y RBAC de §9. |
| **Esquema Analytics (§7.1)** | Definición formal DDL de `analytics.activity_daily_summaries` y `analytics.pipeline_funnel_summary`. | Subsanar esquema no definido en versión previa para soportar proyecciones del Heatmap y Reportes. |
| **Integridad Referencial (§7.1)** | Documentación explícita del tradeoff sin FKs entre esquemas, soft-delete mandatorio y queries de huérfanos. | Respetar fronteras DDD entre contextos mitigando la consistencia mediante validación y reconciliación. |
| **Identificadores UUID (§7.1)** | Estandarización homogénea en UUID v4 nativo con `gen_random_uuid()` de PostgreSQL 16. | Eliminar dependencias de extensiones externas C (`pg_uuidv7`) en Supabase Pro; impacto nulo a 50 tenants. |
| **Sustitución de Redis (§5, §7.2)** | Reemplazo por `SELECT ... FOR UPDATE` nativo en Postgres y rate limiting en memoria/Cloudflare. | Evitar infra de Redis innecesaria; locks a nivel de fila resuelven concurrencia sin costos extra (Decisión D3). |
| **Sustitución de Broker (§5, §7.2)** | Transporte de Outbox operado con worker interno y polling `FOR UPDATE SKIP LOCKED`. | Preservar patrón Outbox y CloudEvents eliminando Debezium/Kafka para volumen de Fase 1 (Decisión D3). |
| **RPO y Recuperación (§10.3)** | Ajuste de RPO a 24h con backup diario en Supabase Pro ($25/mo) + dump a R2. | PITR de Supabase ($100/mo) congelado hasta el primer cliente de pago en producción (Decisión D2). |
| **Cumplimiento y SLAs (§10.4)** | Exclusión expresa de certificaciones SOC2, ISO 27001 y acuerdos de uptime SLA contractuales. | Tiers comerciales Starter/Pro no comercializan ni financian auditorías ni SLAs corporativos (Decisión D4). |
| **Registro ADR-004 (§11)** | Adopción formal de mecanismos nativos de Postgres 16 en sustitución de Redis y Kafka. | Documentar el contexto, decisión y disparadores métricos del modelo operativo de bajo coste. |
