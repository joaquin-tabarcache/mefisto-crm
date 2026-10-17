# Mefisto CRM — Gestión Comercial y Capacidad para Pymes Argentinas

Plataforma CRM B2B diseñada específicamente para equipos de ventas, dueños y gerentes de **pymes argentinas**. Combina lenguaje claro y cercano (español rioplatense), integración directa con **WhatsApp**, cotización en vivo del **Dólar Oficial del Banco Nación (BNA)**, validaciones fiscales de **ARCA (CUIT / IVA)**, presupuestos en PDF e importación/exportación de planillas **Excel / CSV**.

---

## ✨ Características Principales (Fases 1 a 6)

1. **Base Técnica Sólida & Persistencia Local (Fase 1):**
   - Capa de repositorio tipada (`CrmRepository`) con persistencia en **IndexedDB (Dexie)** y estado reactivo con **Zustand** (`crmStore.ts`).
   - Validación de esquemas en tiempo de ejecución con **Zod** (`schemas.ts`) y migraciones automáticas.
   - Rutas compartibles con `react-router-dom` (`/hoy`, `/ventas`, `/equipo`, `/cuentas`, `/cuentas/:id`, `/guias`, `/tareas`) y protección por rol (`Gerencia` vs `Ventas`).
   - Primitivas accesibles **Radix UI / shadcn** (`Dialog`, `Sheet`, `Popover`, `Tooltip`, `Command` / `cmdk`) y notificaciones con **Sonner**.
   - Drag & drop accesible a 60 fps con `@dnd-kit/core` + menú táctil *"Mover a…"* pensado para celular.

2. **Español Rioplatense & Formatos de Negocio Argentinos (Fase 2):**
   - Glosario íntegro en `es-AR.ts` con voseo respetuoso (*"Sumar negocio"*, *"Anotar un contacto"*, *"Quien decide"*).
   - Validación de **CUIT** con dígito verificador módulo 11 (`cuitValidator.ts`) y normalización de teléfonos móviles argentinos `+54 9 ...` (`phoneUtils.ts`).
   - Cotización en vivo del **Dólar Oficial del Banco Nación Argentina (BNA)** (`dolarBnaService.ts`) mediante scraping del sitio oficial `bna.com.ar` y fallback a `DolarApi`, con conversión bimonetaria automática (`ARS` / `USD`).

3. **Diseño Editorial "Libro Mayor Pyme" & Motion Graphics (Fase 3):**
   - Paleta de alto contraste verificada con **Axe WCAG AA/AAA** (`--paper #F4F2EB`, `--ink #111318`, `--blue #1D2CE0` en claro; `--paper #0F1218`, `--ink #F3F1EA`, `--blue #8DA2FF` en oscuro).
   - Tipografías autohospedadas (`@fontsource/inter` y `@fontsource/oswald`) con cifras tabulares (`tabular-nums`).
   - **Gráficos Comerciales con Motion Graphics (`CrmMotionCharts.tsx`):**
     - *Termómetro de Objetivo Mensual*: velocímetro semicircular SVG de gran formato con trazado progresivo (`animate-stroke-draw`) y barra multicapa de cobertura.
     - *Flujo del Embudo por Etapa*: barras horizontales animadas (`transform: scaleX`) con volumen en USD equivalente y alertas de demora.
     - *Analítica de Motivos de Pérdida*: desglose porcentual y monetario por causa de descarte y efectividad de cierre.

4. **Experiencia Operativa Móvil y Escritorio (Fase 4):**
   - Pantalla **Hoy** (`/hoy`): resumen diario con tareas urgentes/vencidas (completables en 1 toque con botón *Deshacer*), negocios frenados con disparo directo a WhatsApp y gráficos de avance.
   - Carga de negocio en menos de 30 segundos (`NewDealModal.tsx`) con creación rápida de empresa in-situ y guardado automático de borrador.

5. **Módulos de Valor para Pymes (Fase 5):**
   - **Importador y Exportador Excel / CSV (`BackupModal.tsx`):** basado en `PapaParse`, con vista previa y validación fila por fila.
   - **Generador de Presupuestos en PDF (`QuoteGeneratorModal.tsx`):** cálculo de **IVA (21%, 10,5%, 0%)**, validez de oferta, impresión/descarga en PDF con membrete y envío de resumen por WhatsApp.
   - **Búsqueda Rápida Global (`Ctrl+K` / `GlobalCommandPalette.tsx`):** acceso instantáneo a negocios, empresas, secciones y sincronización del dólar BNA.
   - **Notas con Autoguardado y Archivos Adjuntos Locales (`Customer360View.tsx`):** adjuntos de PDFs, constancias de CUIT y órdenes de compra por cuenta.

---

## 🚀 Cómo Iniciar y Verificar el Proyecto

```powershell
# 1. Ingresar al directorio del frontend
cd frontend

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor de desarrollo Vite (http://localhost:5173/)
npm run dev
```

### Scripts de Calidad y Verificación (`frontend/package.json`)

```powershell
cd frontend
npx tsc -b          # Verificación estricta de tipos TypeScript 5.7
npm run lint        # ESLint 9 + typescript-eslint + jsx-a11y
npm test            # Suite de tests unitarios con Vitest (28 tests)
npm run build       # Compilación de producción con Vite 6
```

---

## 📂 Estructura Principal

```
Mefisto CRM/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/           # Header, Navigation, BackupModal (CSV/JSON), GlobalCommandPalette, CrmMotionCharts
│   │   │   ├── today/            # Pantalla "Hoy" (inicio operativo diario)
│   │   │   ├── pipeline/         # Embudo Kanban/Lista, DealCard, DealDetailModal, NewDealModal, QuoteGeneratorModal
│   │   │   ├── capacity/         # Capacidad y metas (Gerencia) + analítica de pérdidas
│   │   │   ├── customer360/      # Cuentas y contactos (Master-Detail, CUIT, notas y adjuntos)
│   │   │   ├── playbook/         # Guías de venta en 4 pasos y plantillas con variables en vivo
│   │   │   ├── tasks/            # Actividades y tareas con carga rápida en lenguaje natural
│   │   │   └── ui/               # Primitivas accesibles Radix / shadcn
│   │   ├── i18n/                 # Diccionario tipado español rioplatense (es-AR.ts)
│   │   ├── services/             # Dexie IndexedDB, repositorio, dolarBnaService.ts, storage.ts
│   │   ├── store/                # Estado global Zustand (crmStore.ts)
│   │   ├── types/                # Esquemas Zod y tipos inferidos (schemas.ts, crm.ts)
│   │   └── utils/                # Validadores de CUIT, teléfonos +54 9, fechas y métricas de negocio
├── docs/
│   └── ROADMAP.md                # Hoja de ruta de módulos futuros (Catálogo, WhatsApp Cloud API, PWA, ARCA)
├── qa/                           # Arnés de pruebas automatizadas CDP (qa-frontend.mjs)
├── ARCHITECTURE.md               # Especificación de arquitectura backend y adaptador Supabase/PostgreSQL
└── README.md                     # Este documento
```
