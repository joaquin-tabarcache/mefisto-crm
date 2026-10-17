# Roadmap de Producto — Mefisto CRM (Edición PyME Argentina)

Este documento detalla la hoja de ruta de módulos de prioridad media y futura planificados luego de completar los módulos operativos de **Fase 5** (Importador/Exportador CSV-Excel, Generador de Presupuestos PDF con IVA, Paleta Global `Ctrl+K`, Analítica de Motivos de Pérdida y Adjuntos locales).

---

## 1. Catálogo de Productos y Servicios Bimonetario (ARS / USD)
- **Impacto comercial:** Alto. Permite armar presupuestos seleccionando ítems predefinidos con precios en dólares (convertidos automáticamente a pesos según la cotización en vivo del **Dólar Oficial del Banco Nación**) o listas de precios directas en ARS.
- **Esfuerzo técnico:** Medio (1 sprint).
- **Dependencias:** `dolarBnaService.ts`, `QuoteGeneratorModal.tsx` y tabla `products` en `dexieDb.ts`.

## 2. Sincronización con WhatsApp Cloud API (Meta Business)
- **Impacto comercial:** Muy alto. Evoluciona el disparo actual por `wa.me` hacia una bandeja compartida donde los mensajes enviados y recibidos quedan registrados automáticamente en el historial de contactos de cada cuenta.
- **Esfuerzo técnico:** Alto (2 sprints + verificación de cuenta Meta Business).
- **Dependencias:** Adaptador backend (`Supabase` / `PostgreSQL` con Webhooks entrantes).

## 3. Modo Offline Completo con PWA (`vite-plugin-pwa`)
- **Impacto comercial:** Medio-Alto. Vendedores que visitan plantas industriales o zonas sin señal pueden consultar fichas de clientes, cargar pedidos y registrar notas en IndexedDB, sincronizando al recuperar conectividad.
- **Esfuerzo técnico:** Bajo-Medio (3-5 días).
- **Dependencias:** `dexieDb.ts` (ya implementado) + Service Worker Workbox.

## 4. Facturación Electrónica ARCA (ex AFIP) y Cobros con Mercado Pago
- **Impacto comercial:** Alto para pymes que buscan pasar del presupuesto aprobado a la emisión de Factura A / B electrónica (CAE) y link de pago en un solo paso.
- **Esfuerzo técnico:** Alto (2 sprints).
- **Dependencias:** Validación de CUIT y condición de IVA (ya implementadas en `cuitValidator.ts`), certificados digitales WSAA / WSFEv1 de ARCA.
