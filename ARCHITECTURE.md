# Mefisto CRM — Enterprise Architecture Specification (v1.0.0)
**Document Owner**: Backend & Software Architecture Team (`mefisto-backend`)  
**Status**: APPROVED & ACTIVE  
**Classification**: Technical Blueprint & System Design Standard  

---

## 1. Executive Summary & Architectural Philosophy

Mefisto CRM is an enterprise-grade Customer Relationship Management platform engineered to unify high-velocity sales pipelines (Pipeline Context), customer 360 registries (Customer Context), and predictive analytical forecasting (Analytics & Reporting Context).

Designed under the synthesis of **Strategic Domain-Driven Design (DDD)**, **Hexagonal Architecture (Ports and Adapters)**, and **Event-Driven CQRS**, this architecture balances the rapid delivery requirements of early stages with a resilient, decoupled trajectory toward distributed microservices.

### Core Architectural Axioms
1. **Domain Isolation Over Framework Convenience**: Business invariants and domain logic reside at the inner core, completely decoupled from persistence, network, and delivery mechanisms.
2. **Defensive Boundary Enforcement**: Inter-module communication is strictly mediated via well-defined domain events and explicit contract interfaces. Cross-module database joins are forbidden.
3. **Pragmatic Evolution (Modular Monolith First)**: Operational complexity must be earned. The system starts as a single deployable artifact structured into strictly isolated internal modules, with zero-friction extraction paths for microservices when independent scaling or organizational autonomy dictates.
4. **Resilience & Zero Trust by Default**: Comprehensive defense-in-depth, least-privilege data access via PostgreSQL Row-Level Security (RLS), OAuth2/OIDC with fine-grained RBAC, and distributed tracing across all transactional workflows.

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

## 5. Modular Monolith to Microservices Evolution Strategy

Mefisto CRM starts as a **Modular Monolith** executed within a unified runtime container, eliminating distributed network overhead while enforcing clean boundaries.

```mermaid
flowchart LR
    subgraph Phase1["Phase 1: Strict Modular Monolith"]
        Runtime["Single Process Monolith"]
        DBSchema["PostgreSQL (Isolated Schemas: iam, pipeline, customer, analytics)"]
        InProcBus["In-Memory Mediator & Transactional Outbox"]
    end

    subgraph Phase2["Phase 2: Asynchronous Decoupling"]
        Runtime2["Monolith Runtime"]
        Kafka["External Broker (Kafka / RabbitMQ)"]
        AnalyticsWorker["Analytics Service (Read Engine Decoupled)"]
        DBSchema2["PostgreSQL + Isolated Read Database"]
    end

    subgraph Phase3["Phase 3: Targeted Microservices"]
        APIGW["API Gateway (Envoy)"]
        SVC_IAM["IAM Microservice"]
        SVC_Pipeline["Pipeline Microservice"]
        SVC_Customer["Customer Microservice"]
        SVC_Analytics["Analytics Microservice"]
    end

    Phase1 -->|High Analytical Load| Phase2
    Phase2 -->|Team Autonomy & Multi-Region Scale| Phase3
```

### Microservices Breakout Trigger Matrix

| Metric / Dimension | Phase 1: Modular Monolith | Phase 2: Async Extraction | Phase 3: Dedicated Microservice |
| :--- | :--- | :--- | :--- |
| **Team Topology** | 1–3 feature squads working on shared codebase | 4–6 squads; dedicated Data/Analytics squad | 7+ autonomous distributed engineering squads |
| **Throughput / Scale** | Up to 15,000 RPM aggregate load | 50,000+ RPM read-heavy analytical spikes | 100,000+ RPM on specific sub-domains |
| **Database Boundary** | Single DB instance, isolated logical schemas | Monolith DB + Dedicated Read DB for Analytics | Physical Database-per-Service |
| **Deployment Independence** | Unified blue/green container deployments | Pipeline & Core decoupled from analytical rollouts | Independent zero-downtime canary pipelines |

### Isolation Rules to Guarantee Future Extraction
1. **Schema Partitioning**: The single PostgreSQL database maintains strictly segregated logical schemas: `iam`, `pipeline`, `customer`, `activity`, and `analytics`. Foreign keys between schemas are strictly prohibited.
2. **Asynchronous Loose Coupling**: Cross-context state mutations occur exclusively through asynchronous domain events published via the Transactional Outbox pattern.
3. **No In-Memory Shared State**: Memory caches (Redis) use context-prefixed keyspaces (`mefisto:pipeline:*`, `mefisto:customer:*`).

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

## 7. Data Architecture & Storage Strategy (PostgreSQL + Redis)

### 7.1 PostgreSQL Multi-Tenant Database Architecture
Isolation is achieved using **Row-Level Security (RLS)** coupled with runtime session tenant claims, combining the operational simplicity of a shared database with the bulletproof security of multi-tenancy.

```sql
-- Logical Schema Definition
CREATE SCHEMA IF NOT EXISTS pipeline;
CREATE SCHEMA IF NOT EXISTS customer;
CREATE SCHEMA IF NOT EXISTS analytics;

-- Enforce UUID v7 or ULID for sortable identity keys
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==========================================================
-- PIPELINE SCHEMA: DEALS TABLE
-- ==========================================================
CREATE TABLE pipeline.deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    account_id UUID NOT NULL,
    title VARCHAR(255) NOT NULL,
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'EUR',
    stage VARCHAR(32) NOT NULL,
    win_probability SMALLINT NOT NULL CHECK (win_probability BETWEEN 0 AND 100),
    owner_id VARCHAR(64) NOT NULL,
    loss_reason VARCHAR(128) NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL
);

-- Row Level Security Configuration
ALTER TABLE pipeline.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.deals FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_deals ON pipeline.deals
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

-- High Performance Indexing Strategies
CREATE INDEX idx_deals_tenant_stage ON pipeline.deals(tenant_id, stage) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_tenant_owner ON pipeline.deals(tenant_id, owner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_created_at_brin ON pipeline.deals USING BRIN(created_at);
CREATE INDEX idx_deals_metadata_gin ON pipeline.deals USING GIN(metadata);

-- ==========================================================
-- CUSTOMER SCHEMA: ACCOUNTS WITH FULL-TEXT SEARCH
-- ==========================================================
CREATE TABLE customer.accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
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

ALTER TABLE customer.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer.accounts FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_accounts ON customer.accounts
    FOR ALL
    USING (tenant_id = current_setting('app.current_tenant_id', true))
    WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE INDEX idx_accounts_fts ON customer.accounts USING GIN(search_vector);
CREATE INDEX idx_accounts_tenant_domain ON customer.accounts(tenant_id, domain) WHERE deleted_at IS NULL;

-- ==========================================================
-- TRANSACTIONAL OUTBOX TABLE FOR AT-LEAST-ONCE DELIVERY
-- ==========================================================
CREATE TABLE pipeline.outbox (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(64) NOT NULL,
    aggregate_type VARCHAR(64) NOT NULL,
    aggregate_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(128) NOT NULL,
    payload JSONB NOT NULL,
    correlation_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ NULL,
    retry_count INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
);

CREATE INDEX idx_outbox_pending ON pipeline.outbox (created_at) WHERE status = 'PENDING';
```

### 7.2 Redis Tiering Architecture & Patterns
Redis (version 7.2+) serves as an ultra-fast tier handling sub-millisecond data needs across four functional patterns:

```mermaid
flowchart TD
    Redis["Redis 7.2 Multi-Functional Cluster"]
    
    Redis --> Pattern1["Pattern 1: L2 Cache (Cache-Aside)"]
    Redis --> Pattern2["Pattern 2: Distributed Locks (Redlock)"]
    Redis --> Pattern3["Pattern 3: Rate Limiting (Token Bucket)"]
    Redis --> Pattern4["Pattern 4: Pub/Sub & Ephemeral Pipelines"]

    Pattern1 --- P1Detail["TTL 15m, Cache Stampede Guard via Jitter"]
    Pattern2 --- P2Detail["Pipeline stage transition mutual exclusion"]
    Pattern3 --- P3Detail["Sliding Window Counter per API Client Token"]
    Pattern4 --- P4Detail["Real-time WebSocket Kanban deal broadcast"]
```

1. **Key Naming Convention**: `mefisto:{env}:{tenant_id}:{context}:{resource}:{id}`  
   *Example*: `mefisto:prod:ten_alturacapital:pipeline:deal_summary:del_01j98ab7z`
2. **Distributed Locking**: Stage transitions and currency ledger calculations acquire a distributed lock with 5-second auto-expiration to prevent race conditions during concurrent updates.
3. **Cache Invalidation Policy**: Event-driven invalidation. Modifying a deal triggers an outbox event, and consumer workers issue pipeline-targeted cache evictions (`DEL` or sliding TTL zeroing).

---

## 8. API Design & OpenAPI Contracts

Mefisto CRM exposes an enterprise-grade RESTful API built against the **OpenAPI 3.1.0** standard, utilizing JSON:API and RFC 7807 Problem Details for consistent error handling.

### Core HTTP Headers & Protocols
- `X-Correlation-ID`: End-to-end tracing identifier, generated at API Gateway if absent.
- `Idempotency-Key`: Mandatory for all state-mutating `POST` and `PATCH` operations. Results are cached in Redis for 24 hours.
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

### 9.1 JWT Token Claims Structure
Tokens are signed via asymmetric RS256 algorithms. Public keys are rotated via standard JWKS endpoints.

```json
{
  "iss": "https://auth.mefistocrm.com",
  "sub": "usr_99812401",
  "aud": "https://api.mefistocrm.internal",
  "tenant_id": "ten_alturacapital_0182",
  "email": "admin@alturacapital.com",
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

### 9.2 Role Hierarchy Matrix (Enterprise RBAC Roles)

| Role | Domain Title | Permissions & Scope |
| :--- | :--- | :--- |
| **Tenant Admin** | Super Administrator / Tenant Owner | Full tenant configuration, billing management, user provisioning, audit log retrieval, custom field schema definitions. |
| **Sales Director** | Sales Director / Pipeline Manager | Global pipeline access within tenant, quota assignment, analytics forecasting insight access, stage override authorities. |
| **Sales Representative** | Sales Representative / Account Exec | Read/write access restricted to owned accounts, assigned deals, and personal activity logs. |
| **Integration Service** | Integration / Service Principal | Scoped machine-to-machine access via Client Credentials grant (e.g. ERP sync, Telephony, WhatsApp/Email webhooks). |
| **Auditor / Observer** | Read-Only Auditor / Stakeholder | View-only permissions across deals, accounts, and aggregate financial metrics. Zero write access. |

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
1. **Circuit Breakers**: Outbound integrations (email dispatch, currency conversion APIs, external webhooks) run under circuit breaker policies (Threshold: 50% failures over 10s window $\rightarrow$ Open state for 30s $\rightarrow$ Half-open probe).
2. **Timeout Budgets**:
   - Inbound HTTP Requests: Max 5000ms.
   - Internal Database Queries: Statement timeout set to 2000ms.
   - Redis Queries: Max 200ms timeout with graceful degradation to database read-replicas.
3. **Dead Letter Queues (DLQ)**: Poison event messages retry 3 times with exponential backoff and randomized jitter before routing to `pipeline.events.dlq` for operator investigation.
4. **Graceful Degradation**: If the Analytics engine fails or falls behind, the core Kanban pipeline remains fully functional; analytical widgets gracefully display cached or estimated metrics.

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
**ACCEPTED**

#### Context
Mefisto CRM features two fundamentally distinct database access profiles:
1. **Pipeline Module**: High-frequency, transactional, low-latency writes (moving deals, logging activities, updating stages).
2. **Analytics & Reporting Module**: Heavy aggregation queries (sales funnels, historical conversion rates, win/loss probabilities, predictive velocity) requiring multi-table scans across large time horizons.
Running analytical aggregations directly against transactional OLTP tables causes lock contention, degraded write latency, and violates context boundaries.

#### Decision
We adopt **Command Query Responsibility Segregation (CQRS)**:
- The Write Model (Commands) processes mutations within the `pipeline` and `customer` schemas.
- Domain state changes emit Domain Events written atomically to an `outbox` table within the same ACID database transaction.
- An Outbox CDC Worker publishes events to an asynchronous message spine.
- The `analytics` context consumes these events to asynchronously populate pre-computed read projections and materialized views optimized for the frontend analytics panel.

#### Consequences
- **Positive**: Read queries in the analytics engine run sub-50ms without degrading transactional pipeline operations; analytical schemas can be refactored or moved to a dedicated OLAP/data lake without affecting core CRM mechanics.
- **Negative**: Introduces **eventual consistency** (p99 latency < 2 seconds from deal update to forecast dashboard refresh); operational overhead of maintaining an outbox worker and event transport.

---

### ADR-003: Row-Level Security (RLS) and Tenant Context Isolation in PostgreSQL

#### Status
**ACCEPTED**

#### Context
As a multi-tenant B2B CRM, Mefisto CRM handles proprietary and confidential sales pipeline data for clients such as Norte Logística, Altura Capital, Vital Health, and Núcleo Tech Systems. Accidental data leakage between competitors using the platform would be catastrophic. We evaluated three tenancy models:
1. Database-per-tenant: Highest isolation, but unsustainable operational overhead and migration costs for thousands of small-to-medium clients.
2. Application-filtered queries (`WHERE tenant_id = x` in every query): High risk of developer error or missed filter resulting in security breaches.
3. Schema-per-tenant: Complex schema management, migrations scale linearly with tenant count.

#### Decision
We mandate **PostgreSQL Row-Level Security (RLS)** in a shared database schema:
- Every table across all domains must include a `tenant_id` column.
- Policies are enforced at the database engine level via `FORCE ROW LEVEL SECURITY`.
- Application connection pools set the session context (`SET LOCAL app.current_tenant_id = '...'`) at the initiation of every transaction, extracted securely from the validated JWT token.

#### Consequences
- **Positive**: Mathematical guarantee against cross-tenant data leakage even in the event of an application-level SQL query omission; efficient resource utilization; single migration pipeline updates all tenants instantly.
- **Negative**: Requires connection pooling configurations (PgBouncer) in transaction mode; debugging queries directly via database GUI clients requires explicitly setting the tenant context session variable.

---

## 12. Verification & Architecture Conformance Checklist

To ensure ongoing architectural compliance during implementation, automated checks must enforce:
- [ ] **Dependency Rule Check**: Domain models must not import any modules from `infrastructure/`, `application/`, or external frameworks (`@nestjs`, `express`, `typeorm`, etc.).
- [ ] **Cross-Schema Query Check**: Zero SQL joins across logical database schemas (`pipeline.*` joined with `customer.*` must trigger a linter/build failure).
- [ ] **Outbox Pattern Check**: Every state-mutating command handler must produce an accompanying outbox event entry within the same database transaction.
- [ ] **RLS Validation**: Every newly created table must have `FORCE ROW LEVEL SECURITY` and a verified tenant isolation policy.
- [ ] **OpenAPI Sync**: Automated contract tests verifying API responses match the OpenAPI 3.1 specification via Dredd or Prism.
