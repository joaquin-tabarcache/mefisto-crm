# Mefisto CRM — Enterprise Sales & Capacity Platform

Plataforma CRM B2B moderna enfocada en el crecimiento de medianas empresas, gestión de clientes, estimación algorítmica de probabilidades, supervisión de capacidad comercial y soporte multi-empresa.

- **Frontend:** Aplicación SPA modular construida en `frontend/` con **React 19**, **TypeScript**, **Tailwind CSS v4** y **Vite**.
- **Estética Visual:** Fusión entre el estilo editorial de [`DESIGN_V2_HERMES.md`](DESIGN_V2_HERMES.md) (papel marfil, tinta negra, acento azul grabado, tipografía condensada) y herramientas SaaS modernas estilo Linear/Raycast/Stripe.
- **Arquitectura Backend Objetivo:** Documentada en [`ARCHITECTURE.md`](ARCHITECTURE.md) (Bounded Contexts, Hexagonal DDD, Event-Driven CQRS).
- **Control de Calidad & QA:** Arnés automatizado con Edge headless vía CDP en [`qa/README.md`](qa/README.md).
- **Manual Operativo de Agentes:** [`AGENTS.md`](AGENTS.md) con orquestación integrada vía Orca.

---

## 🚀 Cómo Iniciar la Aplicación

```powershell
# 1. Ingresar al directorio del frontend
cd frontend

# 2. Instalar dependencias (solo la primera vez)
npm install

# 3. Iniciar el servidor de desarrollo Vite
npm run dev
# Disponible en: http://localhost:5173/ o http://127.0.0.1:5173/
```

Para generar el bundle de producción optimizado:
```powershell
cd frontend
npm run build
```

---

## 📂 Estructura del Proyecto

```
Mefisto CRM/
├── frontend/                     # Aplicación SPA React 19 + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/           # Header (multi-tenant & roles), Navigation
│   │   │   ├── pipeline/         # #1 Kanban, deals, SLAs, probabilidades
│   │   │   ├── capacity/         # #2 Panel del gerente, carga por vendedor, forecasting
│   │   │   ├── customer360/      # #3 Cuentas, contactos con roles decisores
│   │   │   ├── playbook/         # #4 Manejo de objeciones y plantillas omnicanal
│   │   │   └── tasks/            # #5 Bitácora inmutable y tareas comerciales
│   │   ├── services/
│   │   │   ├── mockData.ts       # Datos maestros realistas (3 tenants, usuarios, deals)
│   │   │   └── storage.ts        # Motor de almacenamiento reactivo (IndexedDB / LocalStorage)
│   │   ├── types/
│   │   │   └── crm.ts            # Tipos de dominio y modelos empresariales
│   │   ├── App.tsx               # Componente raíz con tabs
│   │   ├── main.tsx              # Punto de entrada
│   │   └── index.css             # Tokens Hermes V2 y Tailwind CSS
│   ├── index.html                # Plantilla HTML y tipografías
│   ├── package.json              # Dependencias y scripts
│   └── vite.config.ts            # Configuración de compilación Vite
├── .agents/                      # Personalidades operativas de agentes
├── qa/                           # Arnés de pruebas CDP (qa-frontend.mjs)
├── ARCHITECTURE.md               # Especificación técnica de arquitectura backend
├── DESIGN_V2_HERMES.md           # Directriz de diseño vigente
├── AGENTS.md                     # Manual operativo de los agentes
└── README.md                     # Este archivo
```

---

## 🧩 Módulos Principales

1. **#1 Pipeline Comercial:** Tablero Kanban B2B con 6 etapas, SLAs de permanencia, scoring de probabilidad de cierre y registro obligatorio de motivos de pérdida.
2. **#2 Capacidad & Gerencia:** Supervisión ejecutiva de carga de trabajo comercial por empleado (evita burnout o fuga de leads) y forecasting blended (Ponderado, Commit y Cobertura de cuota).
3. **#3 Clientes 360:** Directorio de cuentas con índice de salud e identificación de decisores clave (*Decision Maker*, *Champion*, *Blocker*).
4. **#4 Playbook & Persuasión:** Guiones tácticos para rebatir objeciones y plantillas omnicanal con integración directa a WhatsApp Web y correo electrónico.
5. **#5 Actividades & Tareas:** Bitácora inmutable de interacciones y seguimiento de tareas diarias.
