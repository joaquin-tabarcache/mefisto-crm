# INFORME 01 — Diseño de Capa de Datos Multi-Tenant: Estrategia de Persistencia, Aislamiento y Costes para Mefisto CRM

**Autor**: Database Architecture, Reliability & Identity Engineering Team  
**Fecha**: 2026-10-04  
**Destinatario**: Dirección y Equipo de Producto  
**Estado**: Dictamen Técnico y Blueprint de Persistencia  
**Archivo**: `informes/01-data-layer.md`

---

## 1. Requisitos y Dimensionamiento Cuantitativo (Volumetría y SLAs)

Para diseñar una arquitectura de datos que no queme presupuesto ni colapse a las 3 de la mañana, no podemos trabajar en el aire. Partimos de números concretos modelados para un SaaS B2B de gestión comercial.

> [!NOTE]
> **Supuesto explícito y Decisión D3**: Conforme a la Decisión D3 del dueño del producto, el **horizonte real comercial para los primeros 6 meses es de 5 a 50 clientes activos** (50 a 500 usuarios totales). La volumetría detallada a continuación para 100 a 300 tenants se presenta y mantiene deliberadamente como **margen de seguridad técnica y prueba de estrés de capacidad**, no como pronóstico de demanda de corto plazo.

### 1.1 Modelo de Crecimiento y Volumetría

| Parámetro | Horizonte Real Inicial (Mes 1–6) [D3] | Margen de Capacidad (Mes 12–18) | Notas y Supuestos de Negocio |
| :--- | :--- | :--- | :--- |
| **Organizaciones (Tenants)** | **5 a 50 empresas** (Foco real) | 100 a 300 empresas (Margen) | Clientes B2B activos en la plataforma. |
| **Usuarios por Tenant** | 5 a 10 usuarios | 5 a 10 usuarios | Directores de venta, ejecutivos comerciales y admins. |
| **Total Usuarios Registrados** | **50 a 500 usuarios** | 500 a 3.000 usuarios | Total de cuentas en tabla centralizada. |
| **Cuentas / Empresas gestionadas** | 100 a 200 por tenant | 500 por tenant | Base de clientes/leads que cada tenant registra. |
| **Contactos por Tenant** | 200 a 400 por tenant | 1.200 por tenant | ~2 a 3 personas de contacto por empresa cliente. |
| **Deals Activos por Tenant** | 20 a 50 en pipeline | 100 a 250 en pipeline | Oportunidades activas en el tablero Kanban. |
| **Deals Históricos Anuales** | ~100 a 200 por tenant | ~600 por tenant | Deals cerrados (ganados / perdidos) acumulados/año. |
| **Actividades diarias por usuario** | 5 a 15 interacciones | 10 a 25 interacciones | Llamadas, correos, notas, cambio de etapa de deal. |

### 1.2 Cálculo de Filas y Almacenamiento Anual

Calculamos la generación anual de registros para un escenario consolidado de **100 tenants activos** (empleado como límite de estrés operativo):

1. **`organizations`, `users`, `memberships`**: ~1.500 filas totales (< 1 MB).
2. **`companies` (cuentas cliente)**: 100 tenants × 300 cuentas = **30.000 filas/año** (~15 MB).
3. **`contacts`**: 100 tenants × 600 contactos = **60.000 filas/año** (~25 MB).
4. **`deals`**: 100 tenants × 400 deals/año = **40.000 filas/año** (~30 MB con metadata JSONB).
5. **`activities` (interacciones comerciales)**:  
   100 tenants × 5 usuarios × 10 actividades/día × 250 días hábiles = **1.250.000 filas/año** (~350 MB con textos y metadatos).
6. **`audit_log` (trazabilidad inmutable de mutaciones)**:  
   Aproximadamente 1.5 a 2 mutaciones por actividad + cambios de estado de deals = **2.000.000 filas/año** (~600 MB con payloads JSONB).
7. **`activity_daily_summaries` (agregados para heatmap y reportes)**:  
   100 tenants × 5 usuarios × 365 días = **182.500 filas/año** (~35 MB).

* **Volumen total de filas generadas al año (Escenario 100 tenants)**: **~3.560.000 filas/año**.
* **Volumen para el horizonte real (5 a 50 tenants)**: **~180.000 a 1.800.000 filas/año** (~150 a 900 MB de disco).
* **Volumen de disco estimado (datos + índices B-tree/GIN)**: **~1.5 a 2.5 GB/año** a 100 tenants (y < 1 GB en el horizonte real).  
  *Conclusión de capacidad*: En un CRM B2B de este tamaño, el problema NO es el almacenamiento masivo (terabytes), sino la **concurrencia de transacciones cortas, el aislamiento estricto y la latencia en lecturas indexadas**.

### 1.3 Perfil de Tráfico, Concurrencia y SLAs

* **Usuarios concurrentes pico**: 10 a 25 usuarios simultáneos en horizonte real (hasta 80 en prueba de margen).
* **Ratio Lectura vs. Escritura**: **85% Lectura / 15% Escritura**.  
  *Lecturas*: Carga de tablero Kanban, visualización de contactos, búsqueda por texto libre, refresco de métricas en dashboard.  
  *Escrituras*: Transición de etapa en deal, adición de notas de llamada, creación de contacto.
* **SLAs de Latencia Objetivo**:
  * Carga de Pipeline Kanban (`GET /api/v1/deals`): **p95 < 45 ms**; **p99 < 100 ms**.
  * Búsqueda y listado de Contactos/Cuentas: **p95 < 40 ms**; **p99 < 90 ms**.
  * Reportes agregados y Heatmap de actividad: **p95 < 120 ms** (sirviéndose desde vistas precalculadas o tablas agregadas).
  * Transición de deal y registro de actividad: **p95 < 80 ms** (incluyendo commit de auditoría).
* **SLA de Disponibilidad y Recuperación (Alineado con D2 y D4)**:
  * **Disponibilidad de servicio**: Objetivo interno de diseño **99.9%** (máximo 43 minutos de caída mensual no programada). *Nota mandatoria (Decisión D4)*: Este es un objetivo técnico interno de buenas prácticas; **NO se comercializa ni se promete contractualmente un SLA formal de uptime garantizado** a clientes en ninguna pieza comercial.
  * **RPO (Recovery Point Objective)**: **≤ 24 horas** (Decisión D2). Resuelto mediante backup diario automático provisto por Supabase Pro ($25/mes, 7 días de retención) complementado con backup lógico diario automatizado mediante `pg_dump` cifrado y archivado en Cloudflare R2 (~$0-1/mes). **NO se contratan los $100/mes del add-on de PITR** en esta fase.
  * **RTO (Recovery Time Objective)**: **≤ 60 minutos** (tiempo de restauración de servicio probado ante fallo de infraestructura a partir del último snapshot diario).

---

## 2. Comparativa de Modelos de Aislamiento Multi-Tenant

El artículo de referencia (*"Multi-Tenant Architecture: A Complete Guide"* de Taki en dev.to) presenta la taxonomía clásica de 3 niveles, pero comete simplificaciones graves que llevan a errores de arquitectura en producción. Desarmamos los tres patrones con foco en costos y operación real.

### 2.1 Matriz Comparativa

| Criterio | 1. Base de Datos por Tenant | 2. Esquemas Separados (Schema-per-tenant) | 3. Esquema Compartido + `tenant_id` + RLS |
| :--- | :--- | :--- | :--- |
| **Coste de Infraestructura** | **Altísimo**. Multiplica instancias, CPU ociosa y memoria base por cada cliente. | **Medio / Alto**. Catálogo de PostgreSQL se infla; memoria compartida pero overhead de metadatos. | **Mínimo**. Una sola base de datos optimizada; cero costo marginal por cada nuevo tenant. |
| **Aislamiento de Datos** | **Físico absoluto**. Bases separadas; es imposible el leak por error de software. | **Lógico medio**. Schemas separados en el mismo cluster de PostgreSQL. | **Lógico criptográfico/motor**. Garantizado por Row-Level Security en el kernel de PostgreSQL. |
| **Efecto Noisy Neighbor** | **Bajo**. Un tenant pesado satura solo su propia base (si son instancias separadas). | **Alto**. Un tenant con queries pesadas bloquea CPU, I/O y locks de todo el cluster. | **Controlable**. Se mitiga con índices compuestos `(tenant_id, ...)`, timeouts de queries y rate limits. |
| **Gestión de Migraciones** | **Un infierno operativo**. Correr 300 DDLs en 300 bases. Fallos a mitad de camino y schema drift asegurado. | **Pésimo**. Ejecutar migraciones en 300 esquemas satura memoria y bloquea el catálogo de Postgres. | **Óptimo y Atómico**. Una sola migración DDL actualiza toda la plataforma bajo una transacción ACID. |
| **Backups y PITR** | Granular por cliente muy simple, pero gestionar 300 pipelines de backup es inmanejable. | Complejo: pg_dump selectivo por schema es lento y no tiene PITR granular nativo por schema. | **Sólido**. Backup global WAL continuo (PITR de cluster) + export lógico puntual para clientes que se van. |
| **Límite de Tenants** | Rápido cuello de botella en costes y límites de conexiones del pooler. | PostgreSQL degrada severamente su optimizador pasando los ~500–1.000 esquemas. | **Escala a decenas de miles** de tenants sin degradación de catálogo. |
| **Tenant "Monstruo"** | Fácil de dimensionar: se le agranda la instancia a él solo. | Complejo de mover sin downtime. | **Estrategia clara**: Se puede extraer a una base dedicada mediante migración lógica de sus filas. |

### 2.2 Desmontando los Errores del Artículo de Referencia

El artículo de referencia comete tres negligencias técnicas que en un CRM comercial no podemos tolerar:

1. **La falacia de "Easier Migrations" en bases separadas**: El artículo sostiene que tener bases de datos separadas hace que las migraciones sean "más fáciles". En el mundo real, coordinar 300 bases de datos significa escribir orquestadores para aplicar migraciones secuenciales o en paralelo. Si la migración falla en el cliente número 147 por un lock inesperado, te queda la plataforma en un estado de **schema drift** partido a la mitad. En esquema compartido con RLS, la migración es un único script DDL atómico: o pasan todos, o no pasa ninguno.
2. **Seguridad ingenua vía `req.headers['x-tenant-id']`**: El autor propone un middleware en NestJS que lee `x-tenant-id` directo del encabezado HTTP y le pega a la base. Esto es una **vulnerabilidad crítica de seguridad (IDOR masivo)**. El `tenant_id` jamás se toma de un header no confiable; se extrae exclusivamente del JWT o sesión validada criptográficamente en el servidor.
3. **El mito del `WHERE tenant_id = x` como estrategia suficiente**: Confiar el aislamiento únicamente en que ningún programador se olvide del `WHERE tenant_id = :id` en un join complejo o subquery es una bomba de tiempo. Tarde o temprano alguien introduce un bug y un cliente ve los deals confidenciales de su competidor directo. El aislamiento tiene que vivir **en el motor de base de datos** mediante políticas RLS enforced.

---

## 3. Recomendación Defendida

> [!IMPORTANT]
> **Recomendación definitiva**: Implementar **Esquema Compartido con Columna `tenant_id` blindado por PostgreSQL Row-Level Security (RLS)** obligatorio a nivel de motor, alimentado mediante variables de sesión transaccionales (`SET LOCAL`).

### Por qué esta decisión (en 5 líneas):
1. **Cero costo marginal de infraestructura**: Sumar un nuevo tenant cuesta exactamente 0 USD adicionales; aprovecha el 100% de la memoria y cache de PostgreSQL sin desperdicio.
2. **Mantenimiento operativo unificado**: Las migraciones de esquema son instantáneas, atómicas y se despliegan en un solo paso sin riesgo de versiones desfasadas entre empresas.
3. **Imposibilidad matemática de filtración accidental**: Aun si el código de backend comete un bug omitiendo el filtro de tenant, el kernel de PostgreSQL rechaza devolver o modificar filas ajenas.
4. **Eficiencia total de conexiones**: Permite utilizar un pooler transaccional (PgBouncer o Supavisor) compartiendo un pool pequeño de conexiones reales entre miles de usuarios.
5. **Ruta de escape garantizada**: Si el día de mañana un tenant corporativo exige aislamiento físico o se convierte en un gigante, sus datos se exportan a una base dedicada filtrando por su UUID sin rehacer el modelo de dominio.

### Mecanismo de Seguridad RLS en PostgreSQL: `SET LOCAL` y `set_config`

Para evitar que las conexiones reutilizadas en un pooler transaccional (como PgBouncer en transaction mode) mantengan el contexto del cliente anterior, el `tenant_id` se inyecta **únicamente dentro de una transacción local activa** con el flag `is_local = true`:

```sql
-- 1. Iniciar transacción en la conexión tomada del pool
BEGIN;

-- 2. Fijar el tenant_id autenticado SOLO para la duración de esta transacción
-- El tercer parámetro 'true' indica 'is_local', garantizando que al hacer COMMIT o ROLLBACK
-- la variable se destruye automáticamente, impidiendo la contaminación cruzada entre requests.
SELECT set_config('app.tenant_id', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', true);

-- 3. La consulta de la aplicación se ejecuta automáticamente filtrada y validada por RLS
SELECT id, title, amount, stage FROM pipeline.deals WHERE stage = 'NEGOTIATION';

-- 4. Fin de la transacción: la conexión vuelve limpia al pool
COMMIT;
```

---

## 4. Esquema SQL Concreto y Ejecutable para Mefisto CRM

El siguiente DDL es 100% PostgreSQL 16+ ejecutable, respeta los Bounded Contexts y las convenciones de nomenclatura de negocio establecidas en `ARCHITECTURE.md`.

```sql
-- ============================================================================
-- MEFISTO CRM — CORE MULTI-TENANT DATABASE SCHEMA (PostgreSQL 16+)
-- ============================================================================

-- Extensiones necesarias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Schemas lógicos por Bounded Context
CREATE SCHEMA IF NOT EXISTS iam;
CREATE SCHEMA IF NOT EXISTS crm;
CREATE SCHEMA IF NOT EXISTS pipeline;
CREATE SCHEMA IF NOT EXISTS audit;

-- ============================================================================
-- 1. CONTEXTO IAM & ORGANIZACIONES (TENANTS)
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

-- Usuarios globales (un usuario puede pertenecer a más de un tenant)
CREATE TABLE iam.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    mfa_enabled BOOLEAN NOT NULL DEFAULT false,
    mfa_secret VARCHAR(128) NULL,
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

-- Sesiones y Refresh Tokens con rotación
CREATE TABLE iam.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    refresh_token_hash VARCHAR(64) NOT NULL, -- SHA-256 del token emitido
    user_agent TEXT NULL,
    ip_address INET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_tenant ON iam.sessions(user_id, tenant_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_sessions_refresh_hash ON iam.sessions(refresh_token_hash);

-- ============================================================================
-- 2. CONTEXTO CRM: EMPRESAS (CUENTAS) Y CONTACTOS
-- ============================================================================

-- Cuentas de clientes / Empresas gestionadas
CREATE TABLE crm.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    name VARCHAR(255) NOT NULL,
    industry VARCHAR(100) NULL,
    tax_id VARCHAR(64) NULL,
    website VARCHAR(255) NULL,
    assigned_user_id UUID NULL REFERENCES iam.users(id) ON DELETE SET NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL,
    CONSTRAINT uq_companies_tenant_tax_id UNIQUE (tenant_id, tax_id)
);

CREATE INDEX idx_companies_tenant ON crm.companies(tenant_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_companies_tenant_assigned ON crm.companies(tenant_id, assigned_user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_companies_metadata_gin ON crm.companies USING GIN(metadata);

-- Personas de contacto vinculadas a empresas
CREATE TABLE crm.contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    company_id UUID NOT NULL REFERENCES crm.companies(id) ON DELETE RESTRICT,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NULL,
    phone VARCHAR(64) NULL,
    position VARCHAR(128) NULL,
    is_primary BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL,
    CONSTRAINT uq_contacts_tenant_email UNIQUE (tenant_id, email)
);

CREATE INDEX idx_contacts_tenant_company ON crm.contacts(tenant_id, company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_contacts_tenant_email ON crm.contacts(tenant_id, email) WHERE deleted_at IS NULL;

-- ============================================================================
-- 3. CONTEXTO PIPELINE: ETAPAS, DEALS Y ACTIVIDADES
-- ============================================================================

-- Etapas de venta configurables por tenant
CREATE TABLE pipeline.deal_stages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    name VARCHAR(64) NOT NULL,
    stage_order INT NOT NULL,
    default_probability SMALLINT NOT NULL CHECK (default_probability BETWEEN 0 AND 100),
    is_terminal_won BOOLEAN NOT NULL DEFAULT false,
    is_terminal_lost BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_deal_stages_tenant_order UNIQUE (tenant_id, stage_order)
);

CREATE INDEX idx_deal_stages_tenant ON pipeline.deal_stages(tenant_id, stage_order);

-- Oportunidades comerciales (Deals)
CREATE TABLE pipeline.deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    company_id UUID NOT NULL REFERENCES crm.companies(id) ON DELETE RESTRICT,
    primary_contact_id UUID NULL REFERENCES crm.contacts(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00 CHECK (amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'EUR',
    stage_id UUID NOT NULL REFERENCES pipeline.deal_stages(id) ON DELETE RESTRICT,
    assigned_user_id UUID NOT NULL REFERENCES iam.users(id) ON DELETE RESTRICT,
    loss_reason VARCHAR(255) NULL,
    expected_close_date DATE NULL,
    closed_at TIMESTAMPTZ NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL
);

CREATE INDEX idx_deals_tenant_stage ON pipeline.deals(tenant_id, stage_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_tenant_assigned ON pipeline.deals(tenant_id, assigned_user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_tenant_company ON pipeline.deals(tenant_id, company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_deals_created_at_brin ON pipeline.deals USING BRIN(created_at);

-- Interacciones y actividades comerciales (Llamadas, emails, reuniones, notas)
CREATE TABLE pipeline.activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    deal_id UUID NULL REFERENCES pipeline.deals(id) ON DELETE CASCADE,
    company_id UUID NULL REFERENCES crm.companies(id) ON DELETE CASCADE,
    contact_id UUID NULL REFERENCES crm.contacts(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES iam.users(id) ON DELETE RESTRICT,
    activity_type VARCHAR(32) NOT NULL CHECK (activity_type IN ('CALL', 'MEETING', 'EMAIL', 'NOTE', 'TASK')),
    subject VARCHAR(255) NOT NULL,
    notes TEXT NULL,
    activity_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activities_tenant_deal ON pipeline.activities(tenant_id, deal_id, activity_date DESC);
CREATE INDEX idx_activities_tenant_user_date ON pipeline.activities(tenant_id, user_id, activity_date DESC);

-- Agregados diarios para alimentar el Heatmap y Reportes con p95 < 20ms
CREATE TABLE pipeline.activity_daily_summaries (
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES iam.users(id) ON DELETE CASCADE,
    summary_date DATE NOT NULL,
    call_count INT NOT NULL DEFAULT 0,
    meeting_count INT NOT NULL DEFAULT 0,
    email_count INT NOT NULL DEFAULT 0,
    note_count INT NOT NULL DEFAULT 0,
    deals_moved_count INT NOT NULL DEFAULT 0,
    PRIMARY KEY (tenant_id, user_id, summary_date)
);

CREATE INDEX idx_activity_summaries_tenant_date ON pipeline.activity_daily_summaries(tenant_id, summary_date DESC);

-- ============================================================================
-- 4. CONTEXTO AUDITORÍA: REGISTRO INMUTABLE DE ACCIONES
-- ============================================================================

CREATE TABLE audit.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES iam.organizations(id) ON DELETE RESTRICT,
    user_id UUID NULL REFERENCES iam.users(id) ON DELETE SET NULL,
    correlation_id VARCHAR(64) NOT NULL,
    table_name VARCHAR(64) NOT NULL,
    record_id UUID NOT NULL,
    action VARCHAR(16) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    old_data JSONB NULL,
    new_data JSONB NULL,
    client_ip INET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Particionable por tiempo o indexado con BRIN para ahorro masivo de espacio
CREATE INDEX idx_audit_log_tenant_date ON audit.audit_log(tenant_id, created_at DESC);
CREATE INDEX idx_audit_log_created_at_brin ON audit.audit_log USING BRIN(created_at);

-- ============================================================================
-- 5. POLÍTICAS DE ROW LEVEL SECURITY (RLS) FORZADAS
-- ============================================================================

-- Habilitar y forzar RLS en todas las tablas con datos de tenant
-- El comando FORCE es mandatorio para que aplique incluso al owner de la tabla
ALTER TABLE iam.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE iam.memberships FORCE ROW LEVEL SECURITY;

ALTER TABLE crm.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm.companies FORCE ROW LEVEL SECURITY;

ALTER TABLE crm.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm.contacts FORCE ROW LEVEL SECURITY;

ALTER TABLE pipeline.deal_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.deal_stages FORCE ROW LEVEL SECURITY;

ALTER TABLE pipeline.deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.deals FORCE ROW LEVEL SECURITY;

ALTER TABLE pipeline.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.activities FORCE ROW LEVEL SECURITY;

ALTER TABLE pipeline.activity_daily_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline.activity_daily_summaries FORCE ROW LEVEL SECURITY;

ALTER TABLE audit.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.audit_log FORCE ROW LEVEL SECURITY;

-- Políticas de aislamiento
CREATE POLICY tenant_isolation_memberships ON iam.memberships
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_companies ON crm.companies
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_contacts ON crm.contacts
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_stages ON pipeline.deal_stages
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_deals ON pipeline.deals
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_activities ON pipeline.activities
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_summaries ON pipeline.activity_daily_summaries
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

CREATE POLICY tenant_isolation_audit ON audit.audit_log
    FOR ALL
    USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
    WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

-- ============================================================================
-- 6. ROL DE APLICACIÓN RESTRINGIDO (SIN BYPASSRLS)
-- ============================================================================
-- Este rol es el que usa la aplicación web para conectarse. No es superuser.
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mefisto_app') THEN
        CREATE ROLE mefisto_app WITH LOGIN PASSWORD 'CAMBIAR_EN_PRODUCCION_SECRET';
    END IF;
END $$;

GRANT USAGE ON SCHEMA iam, crm, pipeline, audit TO mefisto_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA crm, pipeline TO mefisto_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON iam.memberships, iam.sessions TO mefisto_app;
GRANT SELECT ON iam.organizations, iam.users TO mefisto_app;
GRANT SELECT, INSERT ON audit.audit_log TO mefisto_app; -- audit_log es append-only: sin UPDATE ni DELETE
```

---

## 5. Arquitectura de Seguridad Integral

La seguridad en un CRM B2B no es un conjunto de eslóganes: es una cadena técnica donde el eslabón más débil determina la vulnerabilidad de todo el sistema.

```mermaid
flowchart TD
    subgraph ClientLayer["1. Capa Cliente"]
        Browser["Navegador Web / SPA"]
    end

    subgraph EdgeAuthLayer["2. Gateway & Autenticación"]
        APIGW["Fastify / Node API Gateway"]
        AuthModule["Auth Guard (JWT / Refresh Session)"]
        Browser -->|Cookie HttpOnly SameSite=Lax| APIGW
        APIGW --> AuthModule
    end

    subgraph PoolerLayer["3. Pooler Transaccional"]
        PgBouncer["PgBouncer / Supavisor (Port 6543)"]
        AuthModule -->|BEGIN + SET LOCAL app.tenant_id| PgBouncer
    end

    subgraph DatabaseLayer["4. Motor PostgreSQL 16"]
        PostgresEngine["Kernel PostgreSQL"]
        RLSEngine{"Motor RLS (FORCE)"}
        PgBouncer --> PostgresEngine
        PostgresEngine --> RLSEngine
        RLSEngine -->|Filtra automáticamente| Tables[("Tablas de Negocio")]
    end
```

### 5.1 Aislamiento de Tenants y Pooler Transaccional
* **El Peligro de Contaminación de Pool**: En arquitecturas serverless o microservicios donde las conexiones se reciclan rápidamente, si ejecutas `SET app.tenant_id = '...'` a secas, la variable se mantiene viva en la conexión física. Si el siguiente request de otro tenant recibe esa conexión, ocurre una catástrofe de datos.
* **La Regla Mandatoria**: Usar **Transaction Pooling**. Todo query a la base de datos corre dentro de un bloque `BEGIN ... COMMIT` donde la primera sentencia es:
  ```sql
  SELECT set_config('app.tenant_id', :tenant_uuid, true);
  ```
  El tercer parámetro (`is_local = true`) obliga a PostgreSQL a resetear el valor ni bien concluye la transacción. Si el backend no envía el tenant, `current_setting('app.tenant_id', true)` devuelve `NULL`, y RLS bloquea todas las filas devolviendo cero resultados.

### 5.2 Control de Accesos Basado en Roles (RBAC)
Los roles residen en `iam.memberships` y se validan en dos capas:
1. **Capa Middleware API**: Verifica que el rol del usuario tenga permisos antes de invocar la lógica de negocio (ej. `SALES_REP` no puede invocar el endpoint de exportación masiva ni cambiar configuración de etapas).
2. **Capa Dominio / Datos**: Las consultas de lectura para `SALES_REP` agregan la cláusula de asignación (`assigned_user_id = :current_user_id`) para resguardar la privacidad de cuentas entre pares si la organización así lo configura.

### 5.3 Hashing de Contraseñas y Autenticación Phishing-Resistant
* **Algoritmo Mandatorio**: **Argon2id** (RFC 9106), configurado con:
  * Memoria (`m`): 64 MB (65536 KiB).
  * Iteraciones (`t`): 3 pasadas.
  * Paralelismo (`p`): 4 hilos.
* **Fallback Legado**: Si la librería del runtime no dispone de Argon2id compilado nativo, se permite **bcrypt** con factor de coste de trabajo (work factor) **`cost = 12`**.
* **Prohibición Expresa**: Rechazado cualquier esquema MD5, SHA-256 plano, o SHA-512 sin sal ni estiramiento de clave.

### 5.4 Autenticación Multifactor (MFA)
* Soporte nativo para **TOTP** (Time-based One-Time Passwords, RFC 6238) vía apps como Google Authenticator o 1Password.
* Soporte a través de **WebAuthn / Passkeys** (FIDO2): almacena `credential_id`, `public_key` y `sign_count`. Si un request presenta un `sign_count` menor o igual al registrado anteriormente para esa credencial, se detecta un clonado del token físico y la sesión se bloquea de inmediato.

### 5.5 Ciclo de Vida de Sesiones y Rotación de Refresh Tokens
* **Tokens de Acceso (Access Token)**: JWT firmado con clave asimétrica RS256/EdDSA, con tiempo de expiración ultra-corto (**15 minutos**). Reduce al mínimo la ventana de exposición en caso de intercepción.
* **Tokens de Refresco (Refresh Token)**: UUID v4 aleatorio de alta entropía. Se persiste en `iam.sessions` como hash SHA-256 (nunca en texto plano).
* **Detección de Reúso de Token**: Cuando el cliente solicita un nuevo access token, el refresh token actual se invalida y se genera uno nuevo (rotación estricta). Si un token ya invalidado vuelve a ser presentado, el sistema asume que fue robado, revoca de inmediato **toda la familia de sesiones activas del usuario** y genera un evento de alerta en el audit log.
* **Almacenamiento en Cliente**: En navegadores web, los tokens se almacenan en cookies `HttpOnly; Secure; SameSite=Lax`. Está terminantemente prohibido guardar JWTs o tokens en `localStorage` o `sessionStorage` para neutralizar ataques XSS.

### 5.6 Auditoría Inmutable (`audit.audit_log`)
* La tabla `audit.audit_log` es de naturaleza append-only.
* El rol de base de datos de la aplicación (`mefisto_app`) solo posee permisos de `INSERT` y `SELECT` sobre esta tabla; tiene revocado explícitamente cualquier permiso de `UPDATE` o `DELETE`.
* Registra: UUID del tenant, ID de usuario, IP, correlation ID, acción realizada, timestamp y el snapshot diferencial en JSONB (`old_data` vs `new_data`).

### 5.7 Estrategia de Backups y Política de PITR (Point-in-Time Recovery)
* **Objetivo Operativo Real**: **RPO ≤ 24 h, RTO ≤ 60 min** (Conforme a Decisión D2).
* **Backups Diarios Administrados**: Snapshot físico diario automático provisto por la plataforma (Supabase Pro, $25/mes) con ventana de retención rodante de **7 días**.
* **Backup Lógico Secundario Propio**: Script cron automatizado ejecutado fuera de horario pico que genera un dump lógico completo (`pg_dump -Fc` con gzip y cifrado simétrico GPG) y lo envía a un bucket privado en **Cloudflare R2** (aprovechando el free tier de 10 GB y coste de egress de $0/GB; coste real ~$0 a $1 USD/mes) con retención de 30 días.
* **Política y Criterio de Contratación de PITR ($100 USD/mes)**:  
  Conforme a la **Decisión D2 del dueño**, **NO se contrata el add-on de PITR de $100/mes** en las fases iniciales para evitar quemar caja antes de validar tracción.  
  *Criterio de activación explícito*: El add-on de PITR se contratará únicamente ante uno de dos disparadores:
  1. La firma del primer contrato con un cliente corporativo que exija formalmente en su pliego de seguridad un RPO < 5 minutos.
  2. Al alcanzar una facturación mensual recurrente (MRR) superior a **$2.000 USD/mes**, momento en el cual el add-on de PITR pasa a ser el primer upgrade de infraestructura a evaluar en la Fase 3.
* **Restore Drills (La regla de oro del DBRE)**:  
  *"Un backup que nunca se probó restaurar no es un backup; es un archivo con esperanzas."*  
  Se programa un job automatizado mensual que levanta una instancia efímera de PostgreSQL, restaura el último backup lógico descargado de Cloudflare R2 y ejecuta una batería de pruebas de integridad (conteos de filas, consistencia de esquemas y validación de políticas RLS). Si el drill falla o supera los 60 minutos de RTO, se dispara una alerta P1 al equipo de ingeniería.

### 5.8 Cifrado en Tránsito y en Reposo
* **En Tránsito**: TLS 1.3 forzado en todas las conexiones (Navegador $\rightarrow$ API Gateway y API Gateway $\rightarrow$ PostgreSQL). Ciphers modernos autorizados (`TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`).
* **En Reposo**: Cifrado a nivel de bloque en el volumen de almacenamiento subyacente (LUKS / AES-256) y cifrado del bucket de backups en reposo mediante claves gestionadas con rotación anual.

### 5.9 Análisis de Impacto: ¿Qué pasa si se filtra el `service_role` o la connection string?
* **Escenario de Pesadilla**: Si un atacante roba una connection string con privilegios de `superuser` o `BYPASSRLS` (como la connection string administrativa por defecto que entregan algunos proveedores PaaS), el atacante puede ignorar RLS por completo y vaciar la base de todos los tenants.
* **Mitigación Concreta**:
  1. **Principio de Mínimo Privilegio**: La API pública jamás corre con el usuario admin/service-role. Corre con el usuario `mefisto_app` que NO tiene `BYPASSRLS`.
  2. **`FORCE ROW LEVEL SECURITY`**: Las tablas tienen la directiva `FORCE`, lo que impide que incluso el dueño de las tablas se salte las políticas a menos que sea superuser explícito.
  3. **Aislamiento de Red**: La base de datos no expone el puerto 5432 a Internet abierto; solo acepta conexiones desde la red privada (VPC peering, WireGuard o IP allowlist estricta de los servidores de aplicación).
  4. **Rotación Rápida de Secretos**: Procedimiento documentado para cambiar las credenciales de base de datos en menos de 5 minutos mediante variables de entorno en el orquestador de contenedores.

---

## 6. Opciones de Proveedor y Análisis de Costes Reales en USD

Analizamos las opciones reales del mercado evaluadas para el perfil de carga de Mefisto CRM, contemplando tanto el horizonte real del dueño (5 a 50 clientes en los primeros 6 meses, Decisión D3) como el margen de estrés técnico a escala superior (100 a 300 tenants).

> [!NOTE]
> Cada cifra ha sido verificada accediendo a las páginas de precios oficiales de los proveedores con fecha **Octubre 2026**. Se documenta la URL pública de cada servicio, los límites exactos de los planes y las condiciones de aislamiento y recuperación.

### 6.1 Tabla Comparativa de Proveedores de Persistencia

| Proveedor / Servicio | Plan Evaluado | Coste Mensual Base (USD) | Límites Relevantes del Plan | RLS Disponible | PITR Incluido | Coste Estimado a 10x | Estado Verificación y Fuente |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Supabase** | Pro Plan | **$25.00 / mes** | Cómputo Micro (1 GB RAM, 2-core shared); 8 GB disco; 100k MAUs auth; Supavisor pooler (puerto 6543). Giga extra: $0.125/GB. | **Sí** (Nativo Postgres 16) | Backup diario automático (retención 7 días). PITR continuo es add-on de $100/mo (NO contratado, D2). | **$65 a $110 / mes** (upgrade a Small compute + storage extra) | **[Verificado]** ([supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026) |
| **Neon Serverless** | Launch Plan (Usage-based) | **~$12 a $19 / mes** ($0 base fee) | Cómputo $0.106/CU-hora (hasta 16 CU / 64 GB RAM); storage $0.35/GB-mes; scale-to-zero tras 5 min; PgBouncer integrado; 10 branches incluidas ($0.002/branch-hr extra). | **Sí** (Nativo Postgres 16) | **Sí** (History retention configurable hasta 7 días a $0.20/GB-mes por volumen de cambios). | **~$80 a $140 / mes** (mayor actividad de CU continua) | **[Verificado]** ([neon.tech/pricing](https://neon.tech/pricing) · Octubre 2026) |
| **Render** | Workspace Pro / Hobby + Postgres Flexible | **~$14 a $32 / mes** | Web Service Starter $7/mo; Workspace Pro $25/mo/seat (o Hobby $0/mo); Postgres compute por hora + storage $0.30/GB-mes. | **Sí** (Nativo Postgres) | **Sí** (PITR incluido en todas las instancias pagas: 3 días en Hobby, 7 días en Pro+). | **~$70 a $120 / mes** (Postgres Pro 4GB RAM + storage) | **[Verificado]** ([render.com/pricing](https://render.com/pricing) · Octubre 2026) |
| **Railway** | Pro Plan ($20 crédito) / Hobby ($5 crédito) | **~$15 a $30 / mes** (por consumo) | Facturación por segundo: vCPU $20/mes, RAM $10/GB-mes, storage $0.15/GB-mes, egress $0.05/GB. Postgres corre 24/7. | **Sí** (Contenedor Postgres) | **NO nativo en un clic** (requiere plugins, scripts o réplica externa). | **~$80 a $140 / mes** | **[Verificado]** ([railway.com/pricing](https://railway.com/pricing) · Octubre 2026) |
| **Hetzner Cloud** (Self-Hosted) | VPS CX23 + Backups | **~$7.70 / mes** (€5.99 VPS + €1.20 backup) | 2 vCPU AMD x86, 4 GB RAM, 40 GB NVMe, 20 TB tráfico. Backup automático diario (recargo del 20%, 7 slots). 100% autogestionado. | **Sí** (PostgreSQL estándar instalado) | Requiere configuración manual de herramientas como `pgBackRest` / `WAL-G`. | **~$20 a $30 / mes** (VPS CPX31 de 8 GB RAM) | **[Verificado]** ([hetzner.com/cloud](https://www.hetzner.com/cloud) · Octubre 2026) |
| **Turso / libSQL** | Developer Plan (o Starter Free) | **$4.99 / mes** | Hasta 1.000 bases SQLite separadas; 5 GB storage; arquitectura Database-per-tenant. | **NO aplica / NO soporta RLS** (aislamiento solo por archivo SQLite físico). | Snapshot por base de datos; sin PITR continuo estilo WAL. | **~$29 a $45 / mes** | **[Verificado]** ([turso.tech/pricing](https://turso.tech/pricing) · Octubre 2026) |
| **PlanetScale** | Base Cluster (Postgres GA) | **$5 a $39 / mes** | Postgres en GA (desde sept 2025; no es beta). Sin free tier. Entry-level single node $5/mo (10 GB storage); cluster HA productivo ~$39/mo. | **Sí** (PostgreSQL 17/18) | Backups automáticos y database branching instantáneo incluidos. | **~$120 a $220 / mes** | **[Verificado]** ([planetscale.com/pricing](https://planetscale.com/pricing) · Octubre 2026) |
| **SQLite Local** (con Litestream) | En disco de contenedor | **$0.00 / mes** | Bloqueo de un solo escritor (single writer); inviable para concurrencia web B2B. | **NO** (sin RLS nativo ni roles) | Replicación continua WAL vía Litestream a Cloudflare R2 (~$0-1/mo). | Inviable para alta concurrencia concurrente. | **[Verificado]** ([litestream.io](https://litestream.io/) · Octubre 2026) |

### 6.2 Análisis de Costes para el Horizonte Real del Dueño (5 a 50 Clientes · Decisión D3)

Conforme a la directiva comercial establecida por el dueño del producto en la **Decisión D3**, la plataforma no debe planificar desembolsos para 300 tenants antes de validar el mercado. El dimensionamiento real a 6 meses es:

* **Escenario Inicial: 5 clientes (~50 usuarios totales)**:
  * **Base de Datos y Auth**: **$25.00 USD/mes** (Supabase Pro).
  * Consumo real: < 200 MB de disco (incluidos dentro de los 8 GB base sin cargo extra).
  * Volumen de usuarios: 50 MAUs (dentro de los 100.000 MAUs incluidos de Supabase Auth).
  * Pooler transaccional Supavisor: incluido sin costo adicional.
  * **Coste mensual efectivo**: **$25.00 USD/mes**.

* **Escenario Tracción: 50 clientes (~500 usuarios totales)**:
  * **Base de Datos y Auth**: **$25.00 a $35.00 USD/mes** (Supabase Pro).
  * Consumo real: ~1 GB de disco acumulado anual (cubierto íntegramente por los 8 GB base).
  * Volumen de usuarios: 500 MAUs (apenas 0.5% del límite de 100.000 MAUs incluidos).
  * En caso de requerir mayor holgura de memoria ante picos de tráfico en horario comercial, se puede escalar la instancia de cómputo a Small (2 GB RAM) por +$10 USD/mes.
  * **Coste mensual efectivo**: **$25.00 a $35.00 USD/mes**.

* **Aclaración FinOps de rigor**: El escenario de 100 a 300 tenants proyectado en el Punto 1.1 representa un **margen de estrés de capacidad** para verificar que la arquitectura técnica no colapse, pero **no constituye el pronóstico de coste operativo para el semestre 1**.

---

## 7. Recomendación de Proveedor

### Ganador: Supabase Pro — **$25.00 USD/mes** [Verificado: [supabase.com/pricing](https://supabase.com/pricing) · Octubre 2026]

La recomendación no se basa en modas, sino en la economía de ingeniería para un equipo enfocado en producto:
1. **Paquete Todo-en-Uno**: Por 25 dólares fijos al mes obtienes PostgreSQL 16 con RLS nativo, el pooler transaccional **Supavisor** ya configurado y operando en el puerto 6543 (requisito vital para nuestro patrón `SET LOCAL`), y un motor de autenticación completo (100.000 usuarios activos mensuales, soporte OAuth2/PKCE, MFA y rotación de tokens).
2. **Ahorro masivo en horas de desarrollo**: Construir a mano la infraestructura de autenticación, el pooler PgBouncer y los scripts de backup insumiría al menos 3 a 4 semanas de trabajo de un ingeniero senior (miles de dólares en costo de oportunidad).
3. **Escalabilidad predecible y suficiente**: El plan incluye 8 GB de base de datos (suficiente para más de 3 años en el horizonte real de 5 a 50 clientes). El giga extra cuesta apenas **$0.125/mes**.
4. **Política de Respaldo y Decisión D2**: Incluye backup diario con 7 días de retención. Complementado con un dump lógico diario a Cloudflare R2 vía cron (~$0-1/mes), satisface plenamente el RPO operativo de 24 horas. **Se posterga la contratación del add-on de PITR ($100/mes)** hasta contar con clientes corporativos o presupuesto de Fase 3.
5. **Cumplimiento y Decisión D4 (SOC2 / Uptime SLA fuera de roadmap)**: El plan Team de Supabase ($599/mes), donde el proveedor provee reportes de SOC2 Type II, HIPAA y SLA formal de disponibilidad del 99.9%, **queda terminantemente fuera del presupuesto y del roadmap inicial**. Mefisto CRM no comercializará certificaciones SOC2 ni SLAs de uptime contractualmente garantizados en esta etapa.

### Segundo Mejor: Neon Serverless (Launch) — **~$12 a $19 USD/mes** [Verificado: [neon.tech/pricing](https://neon.tech/pricing) · Octubre 2026]

Si el objetivo primordial del negocio fuera recortar cada centavo inmediato:
* Neon cobra estrictamente por consumo real de cómputo ($0.106 por Compute Unit/hora) y $0.35 por GB de almacenamiento. En horarios de inactividad nocturna o fines de semana, la base escala a cero, reduciendo la factura a entre **$12 y $19 USD/mes**.
* Ofrece branching de bases de datos para desarrollo/staging, Postgres RLS nativo e History retention de hasta 7 días ($0.20/GB-mes).
* *Desventaja crítica frente a Supabase*: Requiere que nosotros desarrollemos y mantengamos el servicio de autenticación y sesiones en nuestro propio backend, sumando código, tiempo de ingeniería y superficie de ataque al proyecto. Los ~$6 a $13 USD/mes de diferencia no compensan el costo de desarrollo.

*(Nota sobre Hetzner a ~$7.70/mes [€5.99 VPS + €1.20 backup, verificado en hetzner.com/cloud]: Descartado como recomendación principal para la persistencia. Aunque el servidor VPS es sumamente económico, el coste oculto en horas de ingeniería para mantener parches de seguridad del sistema operativo, replicación manual y monitoreo de alta disponibilidad supera con creces los $17 de diferencia con Supabase).*

---

## 8. Camino de Migración desde la Demo Estática

La demo actual en `app.js` maneja datos mock en memoria (12 clientes y 8 deals). La transición a la base real debe ejecutarse en pasos incrementales sin romper la capacidad de la maqueta de seguir funcionando en modo local o de demostración comercial.

```mermaid
flowchart LR
    A["Paso 1: Interfaz de Repositorio (app.js)"] --> B["Paso 2: Backend API + Seed Idempotente"]
    B --> C["Paso 3: Modo Dual (Demo / Live)"]
    C --> D["Paso 4: Migraciones Online Expand-Contract"]
```

### 8.1 Paso 1: Abstracción de Repositorio en Frontend
* En el frontend actual, las funciones manipulan directamente los arrays globales `dealsData` y `clientsData`.
* Se crea una capa de abstracción `ApiClient` / `DataRepository`:
  ```javascript
  // Interfaz de contrato
  const DataService = {
    async getDeals() { /* fetch a API si hay sesión, o array mock si está en modo demo */ },
    async moveDealStage(dealId, newStage) { /* PATCH a API con token o mutación local */ }
  };
  ```
* **Qué sigue estático**: El frontend puede seguir alojándose gratis en Cloudflare Pages. Si el usuario entra a `mefisto.com/demo`, el sistema usa los datos mock locales en memoria sin tocar ningún servidor; si inicia sesión con usuario y contraseña, se conecta a la API en producción.

### 8.2 Paso 2: Backend Mínimo y Seed Idempotente
* Se despliega el backend modular (Node.js/Fastify) con los endpoints REST `/api/v1/deals`, `/api/v1/companies`, `/api/v1/contacts`.
* Se corre un script de **Seed Idempotente** (`seed.sql` / `seed.ts`) que toma exactamente los 12 clientes y 8 deals de `app.js`, crea una organización semilla (`slug: 'mefisto-demo'`) y puebla la base de datos vinculando los registros a ese `tenant_id`.

### 8.3 Paso 3: Estrategia de Migraciones Reversibles sin Downtime (Expand-Contract)
Cuando la plataforma esté en producción con clientes pagando, **está terminantemente prohibido bloquear tablas**. Todo cambio de esquema sigue el protocolo del Database Reliability Engineer (DBRE):

1. **Regla de Lock Timeout**: Todo script de migración debe iniciar fijando un timeout corto de bloqueo:
   ```sql
   SET LOCAL lock_timeout = '1s';
   SET LOCAL statement_timeout = '5s';
   ```
   Si la migración no obtiene el lock en 1 segundo (porque hay tráfico activo), se cancela de inmediato y reintenta fuera de hora pico, en lugar de encolar y colapsar la base de datos.
2. **Fase Expand (Agregar sin romper)**:
   * Nuevas columnas se agregan siempre como `NULL` o con un valor por defecto constante:
     ```sql
     -- En PostgreSQL 11+, agregar columna con DEFAULT constante es solo cambio de metadatos (0 ms)
     ALTER TABLE pipeline.deals ADD COLUMN priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM';
     ```
   * Nuevos índices se crean **SIEMPRE de forma concurrente** fuera de transacciones:
     ```sql
     CREATE INDEX CONCURRENTLY idx_deals_priority ON pipeline.deals(tenant_id, priority);
     ```
3. **Fase Backfill**: Si hay que computar datos para filas históricas, se hace mediante updates en lotes pequeños (chunks de 1.000 filas) con pausas intermedias para no saturar los buffers ni disparar el lag de replicación.
4. **Fase Contract (Limpiar lo viejo)**: Solo después de que el nuevo código de la aplicación está desplegado y verificado en producción, un segundo release retira las columnas o restricciones antiguas.
5. **Reversibilidad**: Toda migración tiene su script gemelo `down.sql` probado en staging antes de tocar producción.

---

## 9. Los 5 Riesgos Principales y sus Mitigaciones Concretas

| # | Riesgo Técnico / Operativo | Severidad | Mitigación Técnica Concreta |
| :-: | :--- | :---: | :--- |
| **1** | **Fuga de datos entre tenants por omisión de filtro en la aplicación** (un desarrollador escribe un query complejo y se olvida de poner `WHERE tenant_id = ...`). | **CRÍTICA** | **PostgreSQL Row-Level Security forzado (`FORCE ROW LEVEL SECURITY`)**. El filtro vive en el kernel del motor de persistencia. Si el query no coincide con el `tenant_id` fijado en la sesión por `set_config`, PostgreSQL devuelve cero filas, haciendo imposible la filtración accidental por descuido en la app. |
| **2** | **Contaminación cruzada de `tenant_id` en el Connection Pooler** (la conexión vuelve al pool con el `tenant_id` de la empresa anterior y atiende al siguiente request). | **CRÍTICA** | **Uso obligatorio de `is_local = true` en `set_config` + Transaction Pooling**. La invocación obligatoria es `SELECT set_config('app.tenant_id', :id, true);` dentro de un bloque `BEGIN ... COMMIT`. Al cerrarse la transacción, el parámetro se destruye automáticamente, impidiendo que el siguiente request herede el estado del tenant previo. |
| **3** | **Noisy Neighbor: Un tenant gigante satura CPU, IOPS o conexiones del cluster**. | **ALTA** | **Triple barrera de aislamiento**: 1) `statement_timeout` estricto de 3.000 ms a nivel de rol de base de datos para abortar queries desbocadas. 2) Rate limiting en el API Gateway por tenant (máximo 120 req/min por usuario). 3) Índices compuestos que inician con `tenant_id`, garantizando que el escaneo se reduzca exclusivamente al subconjunto del tenant sin degradar la memoria compartida. |
| **4** | **Bloqueo catastrófico de tablas (Table Lock Storm) durante un deploy**. | **ALTA** | **Política DDL con `lock_timeout = '1s'` y `CREATE INDEX CONCURRENTLY`**. Toda migración sigue el patrón expand-contract. Si una sentencia DDL no adquiere el lock en 1 segundo, aborta limpiamente sin acumular pedidos en cola que volteen el backend. |
| **5** | **Pérdida de datos por fallo catastrófico sin backup verificado** (el proveedor falla o hay borrado masivo accidental y el backup no restaura). | **ALTA** | **Estrategia RPO ≤ 24 h con Restore Drills mensuales obligatorios** (Decisión D2). Snapshot diario administrado de Supabase Pro (7 días retención) + export lógico diario automatizado (`pg_dump` cifrado) hacia Cloudflare R2 sin costo de egress. Ejecución mensual automatizada de un simulacro de restauración en base efímera midiendo el RTO real (< 60 min). Adicionalmente, soft-delete con columna `deleted_at` en entidades críticas para recuperación instantánea ante errores operativos de usuarios. |

---

## 10. Resumen Ejecutivo y Próximos Pasos

1. **Aceptación del Blueprint**: Queda establecido el esquema de **Base Compartida + Row-Level Security (RLS)** como estándar de persistencia para Mefisto CRM, armonizado con las decisiones tomadas en `ARCHITECTURE.md`.
2. **Elección de Infraestructura**: Contratar **Supabase Pro ($25 USD/mes)** en la Fase 1 comercial. Permite resolver base de datos, pooler transaccional, autenticación corporativa y backups con un único coste fijo predecible y bajo.
3. **Acción Inmediata**: Al momento de construir la API, ejecutar el DDL especificado en la Sección 4 utilizando el usuario restringido `mefisto_app` y el patrón de inyección de contexto `SET LOCAL`.
