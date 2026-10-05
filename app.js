/**
 * MEFISTO CRM — Motor de Interacción V2 (Hermes Landing Direction)
 * Vanilla JS sin dependencias externas ni build step.
 * Vocabulario 100% negocio: Pipeline, Clientes, Reportes.
 * Micro-interacciones bencho.dev: Theme switch, Card Tilt 3D, Slide-to-confirm, Inline confirm, Heatmap.
 */

// ============================================================================
// 1. DATOS MOCK DE NEGOCIO (12 Clientes, 8 Deals iniciales)
// ============================================================================

const MOCK_CLIENTS = [
  {
    id: "cli-1",
    name: "Norte Logística",
    sector: "Transporte Intermodal & Carga",
    contact: "Elena Vidal",
    status: "negociacion",
    dealsCount: 1,
    totalValue: 48000,
    email: "elena@nortelogistica.com",
    city: "Bilbao",
    notes: "Cuenta estratégica en fase de negociación avanzada para digitalización de rutas marítimas y terrestres."
  },
  {
    id: "cli-2",
    name: "Altura Capital",
    sector: "Banca Privada & Inversión",
    contact: "Alejandro Vargas",
    status: "activo",
    dealsCount: 1,
    totalValue: 120000,
    email: "a.vargas@alturacapital.com",
    city: "Madrid",
    notes: "Firma de inversión líder con acuerdo en etapa de revisión legal final para core transaccional."
  },
  {
    id: "cli-3",
    name: "Vital Health",
    sector: "Farmacéutica & Salud",
    contact: "Dra. Irene Casas",
    status: "activo",
    dealsCount: 0,
    totalValue: 65000,
    email: "i.casas@vitalhealth.com",
    city: "Valencia",
    notes: "Cliente corporativo con contratos recurrentes de suministro clínico e investigación."
  },
  {
    id: "cli-4",
    name: "Veloz Distribución",
    sector: "Logística de Última Milla",
    contact: "Nicolás Esteve",
    status: "ganado",
    dealsCount: 1,
    totalValue: 92000,
    email: "n.esteve@velozdistribucion.com",
    city: "Zaragoza",
    notes: "Contrato marco a 36 meses cerrado y en plena ejecución operativa con flota metropolitana."
  },
  {
    id: "cli-5",
    name: "Forja Industrias",
    sector: "Manufactura Pesada & Metalurgia",
    contact: "Damián Ferrer",
    status: "negociacion",
    dealsCount: 1,
    totalValue: 74000,
    email: "d.ferrer@forjaindustrias.com",
    city: "Vigo",
    notes: "Negociando alcance técnico y garantías de SLA para modernización de software industrial."
  },
  {
    id: "cli-6",
    name: "Núcleo Tech Systems",
    sector: "Infraestructura Cloud & SaaS",
    contact: "Sofía Cordero",
    status: "activo",
    dealsCount: 1,
    totalValue: 110000,
    email: "sofia@nucleotech.io",
    city: "Barcelona",
    notes: "Propuesta de integración multi-región validada por el comité de compras."
  },
  {
    id: "cli-7",
    name: "Atlántica Marítima",
    sector: "Flete Naviero & Astilleros",
    contact: "Andrés Méndez",
    status: "prospeccion",
    dealsCount: 1,
    totalValue: 85000,
    email: "a.mendez@atlanticamaritima.com",
    city: "Cádiz",
    notes: "Evaluación preliminar de sensores telemáticos para optimización de consumo de combustible."
  },
  {
    id: "cli-8",
    name: "Centinela Analytics",
    sector: "Ciberseguridad Corporativa",
    contact: "Teresa Delgado",
    status: "ganado",
    dealsCount: 1,
    totalValue: 55000,
    email: "t.delgado@centinela-sec.com",
    city: "Sevilla",
    notes: "Contrato de monitoreo 24/7 ganado y activo con índice de renovación superior al 95%."
  },
  {
    id: "cli-9",
    name: "Viñedos del Sur",
    sector: "Agroindustria & Bebidas",
    contact: "Bruno Mena",
    status: "inactivo",
    dealsCount: 0,
    totalValue: 0,
    email: "b.mena@vinedosdelsur.com",
    city: "La Rioja",
    notes: "Cuenta en pausa por temporada de producción agrícola. Reapertura prevista para el próximo trimestre."
  },
  {
    id: "cli-10",
    name: "Solara Energy",
    sector: "Energías Renovables",
    contact: "Adrián Soler",
    status: "prospeccion",
    dealsCount: 1,
    totalValue: 32000,
    email: "a.soler@solaraenergy.eu",
    city: "Almería",
    notes: "Propuesta preliminar de monitoreo de parques fotovoltaicos pendiente de aprobación financiera."
  },
  {
    id: "cli-11",
    name: "Trama Arquitectura",
    sector: "Ingeniería Estructural & Diseño",
    contact: "Iván Rodes",
    status: "inactivo",
    dealsCount: 0,
    totalValue: 0,
    email: "i.rodes@trama-arq.com",
    city: "Granada",
    notes: "Proyectos pausados temporalmente por reestructuración interna del consorcio constructor."
  },
  {
    id: "cli-12",
    name: "Terra AgroTech",
    sector: "Biotecnología Agrícola",
    contact: "Carla Navarro",
    status: "activo",
    dealsCount: 0,
    totalValue: 40000,
    email: "c.navarro@terraagrotech.com",
    city: "Murcia",
    notes: "Implementación de telemetría de riego y sensores de suelo con alta eficiencia probada."
  }
];

const MOCK_DEALS = [
  {
    id: "deal-1",
    clientId: "cli-7",
    clientName: "Atlántica Marítima",
    title: "Despliegue Sensórica Portuaria",
    value: 85000,
    stage: "prospeccion",
    probability: 35,
    lead: "Andrés Méndez",
    notes: "Presentación inicial del proyecto completada. Interés alto en telemetría de flotas."
  },
  {
    id: "deal-2",
    clientId: "cli-10",
    clientName: "Solara Energy",
    title: "Modernización Red Solara I",
    value: 32000,
    stage: "prospeccion",
    probability: 25,
    lead: "Adrián Soler",
    notes: "Estudio de viabilidad técnica entregado. Esperando validación presupuestaria de planta."
  },
  {
    id: "deal-3",
    clientId: "cli-5",
    clientName: "Forja Industrias",
    title: "ERP Industrial Cloud",
    value: 74000,
    stage: "negociacion",
    probability: 60,
    lead: "Damián Ferrer",
    notes: "Negociando condiciones de licenciamiento concurrente y cronograma de despliegue en fábrica."
  },
  {
    id: "deal-4",
    clientId: "cli-1",
    clientName: "Norte Logística",
    title: "Plataforma Logística Intermodal",
    value: 48000,
    stage: "negociacion",
    probability: 75,
    lead: "Elena Vidal",
    notes: "Propuesta económica en mesa de comité. Alta alineación con requerimientos operativos."
  },
  {
    id: "deal-5",
    clientId: "cli-2",
    clientName: "Altura Capital",
    title: "Core Bancario Transaccional",
    value: 120000,
    stage: "propuesta",
    probability: 90,
    lead: "Alejandro Vargas",
    notes: "Dictamen legal favorable. Última ronda de revisión contractual antes de la firma definitiva."
  },
  {
    id: "deal-6",
    clientId: "cli-6",
    clientName: "Núcleo Tech Systems",
    title: "Infraestructura Cloud Empresarial",
    value: 110000,
    stage: "propuesta",
    probability: 85,
    lead: "Sofía Cordero",
    notes: "Aprobada por el equipo técnico directivo. En espera de emisión de orden de compra formal."
  },
  {
    id: "deal-7",
    clientId: "cli-4",
    clientName: "Veloz Distribución",
    title: "Hub Logístico Central",
    value: 92000,
    stage: "ganados",
    probability: 100,
    lead: "Nicolás Esteve",
    notes: "Contrato firmado y primer pago recibido. Despliegue en producción completado."
  },
  {
    id: "deal-8",
    clientId: "cli-8",
    clientName: "Centinela Analytics",
    title: "Suite Ciberseguridad Corporativa",
    value: 55000,
    stage: "ganados",
    probability: 100,
    lead: "Teresa Delgado",
    notes: "Cierre exitoso a 3 años. Cobertura activa en monitoreo de seguridad y respuesta a incidentes."
  }
];

const STAGES = [
  { key: "prospeccion", name: "Prospección" },
  { key: "negociacion", name: "Negociación" },
  { key: "propuesta",   name: "Propuesta" },
  { key: "ganados",     name: "Cierre / Ganados" }
];

// ============================================================================
// 2. GESTOR DE ESTADO REACTIVO
// ============================================================================

class CRMState {
  constructor() {
    this.clients = [...MOCK_CLIENTS];
    this.deals = [...MOCK_DEALS];
    this.searchQuery = "";
    this.statusFilter = "todos";
    this.draggedDealId = null;
    this.activeModalDealId = null;
  }

  moveDeal(dealId, targetStage) {
    const deal = this.deals.find(d => d.id === dealId);
    if (!deal) return false;

    deal.stage = targetStage;
    if (targetStage === "ganados") {
      deal.probability = 100;
    } else if (deal.probability === 100) {
      deal.probability = 75;
    }
    return true;
  }

  getMetrics() {
    const activeDeals = this.deals.filter(d => d.stage !== "ganados");
    const wonDeals = this.deals.filter(d => d.stage === "ganados");

    const mrr = Math.round(this.deals.reduce((acc, d) => acc + (d.value * (d.probability / 100) * 0.12), 0));
    const totalPipeline = this.deals.reduce((acc, d) => acc + d.value, 0);
    const winRate = this.deals.length > 0 ? ((wonDeals.length / this.deals.length) * 100).toFixed(1) : "0.0";

    return {
      mrr,
      activeCount: activeDeals.length,
      wonCount: wonDeals.length,
      totalPipeline,
      winRate
    };
  }

  getFilteredClients() {
    return this.clients.filter(client => {
      const q = this.searchQuery.toLowerCase();
      const matchesSearch = 
        client.name.toLowerCase().includes(q) ||
        client.contact.toLowerCase().includes(q) ||
        client.sector.toLowerCase().includes(q) ||
        client.city.toLowerCase().includes(q);

      const matchesStatus = 
        this.statusFilter === "todos" || client.status.toLowerCase() === this.statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }
}

const state = new CRMState();

// ============================================================================
// 3. UTILIDADES FORMATO & TOASTS (V2 HERMES)
// ============================================================================

function formatCurrency(amount) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0
  }).format(amount);
}

function showToast(message, type = "info") {
  const shelf = document.getElementById("toast-shelf");
  if (!shelf) return;

  const toast = document.createElement("div");
  toast.className = "toast-msg";
  toast.setAttribute("role", "status");
  toast.innerHTML = `<span style="color: var(--blue); font-weight: 700;">●</span> <span>${message}</span>`;

  shelf.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = "opacity 0.25s ease, transform 0.25s ease";
    toast.style.opacity = "0";
    toast.style.transform = "translateX(40px)";
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

// ============================================================================
// 4. MICRO-INTERACCIÓN #1: SWITCH CLARO / OSCURO (PALETTE / PRESS)
// ============================================================================

function setupThemeToggle() {
  const themeToggleBtn = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("theme-icon-sun");
  const moonIcon = document.getElementById("theme-icon-moon");

  // Leer preferencia guardada o del sistema operativo
  const savedTheme = localStorage.getItem("mefisto-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    if (theme === "dark") {
      sunIcon.style.display = "none";
      moonIcon.style.display = "block";
    } else {
      sunIcon.style.display = "block";
      moonIcon.style.display = "none";
    }
    localStorage.setItem("mefisto-theme", theme);
  }

  applyTheme(initialTheme);

  themeToggleBtn?.addEventListener("click", () => {
    const currentTheme = document.documentElement.getAttribute("data-theme");
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    showToast(`Tema ${nextTheme === 'dark' ? 'oscuro' : 'claro'} activado`);
  });
}

// ============================================================================
// 5. RENDERIZADO HERO & MÉTRICAS
// ============================================================================

function renderMetrics() {
  const metrics = state.getMetrics();
  
  const mrrEl = document.getElementById("mrr-metric");
  const activeEl = document.getElementById("active-deals-metric");
  const winEl = document.getElementById("win-rate-metric");
  const sumEl = document.getElementById("pipeline-total-sum");

  if (mrrEl) mrrEl.textContent = formatCurrency(metrics.mrr);
  if (activeEl) activeEl.textContent = `${metrics.activeCount}`;
  if (winEl) winEl.textContent = `${metrics.winRate}%`;
  if (sumEl) sumEl.textContent = `Pipeline Total: ${formatCurrency(metrics.totalPipeline)}`;
}

// ============================================================================
// 7. RENDERIZADO #1 PIPELINE (KANBAN)
// ============================================================================

function renderKanban() {
  STAGES.forEach(stageDef => {
    const container = document.getElementById(`cards-${stageDef.key}`);
    const countBadge = document.getElementById(`count-${stageDef.key}`);
    const valBadge = document.getElementById(`val-${stageDef.key}`);
    if (!container) return;

    const stageDeals = state.deals.filter(d => d.stage === stageDef.key);
    const stageSum = stageDeals.reduce((sum, d) => sum + d.value, 0);

    if (countBadge) countBadge.textContent = stageDeals.length;
    if (valBadge) valBadge.textContent = formatCurrency(stageSum);

    container.innerHTML = "";

    if (stageDeals.length === 0) {
      container.innerHTML = `
        <div style="padding: 2.5rem 1rem; text-align: center; color: var(--muted); font-size: 0.78rem;">
          Sin oportunidades en esta etapa
        </div>
      `;
      return;
    }

    stageDeals.forEach(deal => {
      const card = document.createElement("article");
      card.className = "deal-card";
      card.setAttribute("draggable", "true");
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "listitem");
      card.setAttribute("aria-label", `${deal.title} de ${deal.clientName} por ${formatCurrency(deal.value)}`);
      card.dataset.dealId = deal.id;

      const currentIdx = STAGES.findIndex(s => s.key === deal.stage);
      const canPrev = currentIdx > 0;
      const canNext = currentIdx < STAGES.length - 1;
      const prevStage = canPrev ? STAGES[currentIdx - 1] : null;
      const nextStage = canNext ? STAGES[currentIdx + 1] : null;

      card.innerHTML = `
        <div class="deal-card-client">${deal.clientName}</div>
        <h4 class="deal-card-name">${deal.title}</h4>
        
        <div class="deal-card-bottom">
          <span class="deal-card-val">${formatCurrency(deal.value)}</span>
          <span class="deal-card-prob">${deal.probability}% prob.</span>
        </div>

        <div class="deal-card-actions">
          <div style="display: flex; gap: 4px;">
            ${canPrev ? `<button class="nav-arrow-btn" data-action="prev" data-deal-id="${deal.id}" title="Mover a ${prevStage.name}" aria-label="Mover a ${prevStage.name}">◀</button>` : ''}
            ${canNext ? `<button class="nav-arrow-btn" data-action="next" data-deal-id="${deal.id}" title="Avanzar a ${nextStage.name}" aria-label="Avanzar a ${nextStage.name}">▶</button>` : ''}
          </div>
          <button class="card-view-btn" data-deal-id="${deal.id}">Detalle</button>
        </div>
      `;

      // Drag & Drop nativo
      card.addEventListener("dragstart", (e) => {
        state.draggedDealId = deal.id;
        card.classList.add("is-dragging");
        e.dataTransfer.setData("text/plain", deal.id);
        e.dataTransfer.effectAllowed = "move";
      });

      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
        state.draggedDealId = null;
        document.querySelectorAll(".kanban-col").forEach(c => c.classList.remove("drag-over"));
      });

      // Apertura de modal de detalle
      const viewBtn = card.querySelector(".card-view-btn");
      viewBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        openDealModal(deal.id);
      });

      // Navegación por botones accesibles
      const prevBtn = card.querySelector('[data-action="prev"]');
      if (prevBtn) {
        prevBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.moveDeal(deal.id, prevStage.key);
          showToast(`"${deal.title}" movido a ${prevStage.name}`);
          refreshAllViews();
        });
      }

      const nextBtn = card.querySelector('[data-action="next"]');
      if (nextBtn) {
        nextBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.moveDeal(deal.id, nextStage.key);
          showToast(`"${deal.title}" avanzado a ${nextStage.name}`);
          refreshAllViews();
        });
      }

      container.appendChild(card);
    });
  });
}

function setupKanbanDropZones() {
  const columns = document.querySelectorAll(".kanban-col");

  columns.forEach(col => {
    const stageKey = col.dataset.stage;

    col.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      col.classList.add("drag-over");
    });

    col.addEventListener("dragleave", (e) => {
      if (!col.contains(e.relatedTarget)) {
        col.classList.remove("drag-over");
      }
    });

    col.addEventListener("drop", (e) => {
      e.preventDefault();
      col.classList.remove("drag-over");

      const dealId = e.dataTransfer.getData("text/plain") || state.draggedDealId;
      if (!dealId) return;

      const deal = state.deals.find(d => d.id === dealId);
      if (deal) {
        if (deal.stage !== stageKey) {
          state.moveDeal(dealId, stageKey);
          const stageObj = STAGES.find(s => s.key === stageKey);
          showToast(`Deal movido a ${stageObj.name}`);
          refreshAllViews();
        }
      }
    });
  });
}

// ============================================================================
// 8. RENDERIZADO #2 CLIENTES (TABLA + INLINE CONFIRM)
// ============================================================================

function getStatusBadge(status) {
  const map = {
    activo:      { label: "Activo",       class: "activo" },
    negociacion: { label: "Negociación",  class: "negociacion" },
    ganado:      { label: "Cerrado Ganado", class: "ganado" },
    prospeccion: { label: "Prospección",  class: "negociacion" },
    inactivo:    { label: "Inactivo",     class: "inactivo" }
  };
  const item = map[status.toLowerCase()] || { label: status, class: "inactivo" };
  return `<span class="status-tag ${item.class}">${item.label}</span>`;
}

function renderClientsTable() {
  const tbody = document.getElementById("clients-tbody");
  const countLabel = document.getElementById("clients-count-label");
  if (!tbody) return;

  const filteredClients = state.getFilteredClients();
  tbody.innerHTML = "";

  if (countLabel) {
    countLabel.textContent = `Mostrando ${filteredClients.length} de ${state.clients.length} empresas`;
  }

  if (filteredClients.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--muted);">
          No se encontraron empresas con ese criterio de búsqueda.
        </td>
      </tr>
    `;
    return;
  }

  filteredClients.forEach(client => {
    const tr = document.createElement("tr");

    const clientDeals = state.deals.filter(d => d.clientId === client.id);
    const clientTotalValue = clientDeals.length > 0 
      ? clientDeals.reduce((sum, d) => sum + d.value, 0) 
      : client.totalValue;

    tr.innerHTML = `
      <td>
        <div style="font-weight: 600; color: var(--ink);">${client.name}</div>
        <div style="font-size: 0.74rem; color: var(--muted);">${client.city}</div>
      </td>
      <td>${client.sector}</td>
      <td>
        <div>${client.contact}</div>
        <div style="font-size: 0.74rem; color: var(--muted);">${client.email}</div>
      </td>
      <td>${getStatusBadge(client.status)}</td>
      <td style="font-family: var(--font-display); font-weight: 600;">${clientDeals.length || client.dealsCount}</td>
      <td style="font-family: var(--font-display); font-weight: 600; color: var(--ink);">${formatCurrency(clientTotalValue)}</td>
      <td>
        <div class="inline-confirm-wrap">
          <button class="btn btn-secondary btn-sm btn-client-detail" data-client-id="${client.id}">
            Detalle
          </button>
          
          <!-- Micro-interacción #4: Inline Confirm para Archivar sin prompt nativo -->
          <button class="btn-archive" data-client-id="${client.id}" title="Archivar cuenta">
            Archivar
          </button>
          
          <div class="inline-confirm-box" id="confirm-box-${client.id}">
            <span style="font-size: 0.7rem; color: var(--danger); font-weight: 600;">¿Seguro?</span>
            <button class="btn-confirm-yes" data-client-id="${client.id}">Sí</button>
            <button class="btn-confirm-no" data-client-id="${client.id}">No</button>
          </div>
        </div>
      </td>
    `;

    // Click en Detalle de Cliente
    const detailBtn = tr.querySelector(".btn-client-detail");
    detailBtn?.addEventListener("click", () => openClientModal(client.id));

    // Micro-interacción #4: Flujo de confirmación inline
    const archiveBtn = tr.querySelector(".btn-archive");
    const confirmBox = tr.querySelector(".inline-confirm-box");
    const yesBtn = tr.querySelector(".btn-confirm-yes");
    const noBtn = tr.querySelector(".btn-confirm-no");

    archiveBtn?.addEventListener("click", () => {
      archiveBtn.style.display = "none";
      confirmBox.classList.add("active");
    });

    noBtn?.addEventListener("click", () => {
      confirmBox.classList.remove("active");
      archiveBtn.style.display = "inline-block";
    });

    yesBtn?.addEventListener("click", () => {
      client.status = "inactivo";
      showToast(`Cuenta "${client.name}" archivada`);
      refreshAllViews();
    });

    tbody.appendChild(tr);
  });
}

// ============================================================================
// 9. RENDERIZADO #3 REPORTES (DISTRIBUCIÓN + HEATMAP BENCHO.DEV)
// ============================================================================

function renderStageBars() {
  const container = document.getElementById("stage-bars-container");
  if (!container) return;

  const totalSum = state.deals.reduce((sum, d) => sum + d.value, 0) || 1;
  container.innerHTML = "";

  STAGES.forEach(stageDef => {
    const stageDeals = state.deals.filter(d => d.stage === stageDef.key);
    const stageSum = stageDeals.reduce((sum, d) => sum + d.value, 0);
    const percentage = Math.round((stageSum / totalSum) * 100);

    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <div class="bar-label-line">
        <span class="bar-label-name">${stageDef.name} (${stageDeals.length} deals)</span>
        <span class="bar-label-value">${formatCurrency(stageSum)} (${percentage}%)</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill" style="width: ${percentage}%"></div>
      </div>
    `;
    container.appendChild(row);
  });
}

// Micro-interacción #5: Heatmap B2B interactivo
function renderHeatmap() {
  const grid = document.getElementById("heatmap-grid");
  if (!grid || grid.children.length > 0) return; // Evitar regenerar en cada refresh para mantener valores

  // 48 celdas de actividad (12 semanas x 4 períodos de seguimiento)
  const activityLevels = [0, 1, 2, 3, 4, 1, 0, 2, 4, 3, 2, 1, 0, 1, 3, 4, 2, 1, 2, 3, 4, 0, 1, 2, 3, 4, 1, 2, 0, 3, 4, 2, 1, 3, 4, 2, 1, 0, 2, 3, 4, 3, 2, 1, 4, 3, 2, 4];

  activityLevels.forEach((lvl, idx) => {
    const cell = document.createElement("div");
    cell.className = "heatmap-cell";
    cell.dataset.level = lvl;
    
    const week = Math.floor(idx / 4) + 1;
    const interactions = lvl === 0 ? "Sin interacciones" : `${lvl * 3} interacciones (demos & propuestas)`;
    cell.title = `Semana ${week}: ${interactions}`;

    cell.addEventListener("click", () => {
      showToast(`Semana ${week}: ${interactions}`);
    });

    grid.appendChild(cell);
  });
}

// ============================================================================
// 10. OBSERVACIONES ESTRATÉGICAS DINÁMICAS (DECISIÓN D - CREDIBILIDAD DEMO)
// ============================================================================

function renderStrategicInsights() {
  const container = document.getElementById("strategic-insights-container");
  const countBadge = document.getElementById("insights-count-badge");
  if (!container) return;

  const wonDeals = state.deals.filter(d => d.stage === "ganados");
  const activeDeals = state.deals.filter(d => d.stage !== "ganados");

  // Insight 1: Oportunidad de mayor valor en curso
  const topValueDeal = [...activeDeals].sort((a, b) => b.value - a.value)[0];

  // Insight 2: Oportunidad con mayor probabilidad en curso
  const topProbDeal = [...activeDeals].filter(d => d.id !== topValueDeal?.id).sort((a, b) => b.probability - a.probability)[0];

  // Insight 3: Resumen de ingresos cerrados y ganados
  const totalWonCapital = wonDeals.reduce((sum, d) => sum + d.value, 0);

  const insights = [];

  if (topValueDeal) {
    const stageObj = STAGES.find(s => s.key === topValueDeal.stage);
    insights.push({
      title: `${topValueDeal.clientName} — Cierre Prioritario`,
      desc: `Deal de ${formatCurrency(topValueDeal.value)} en etapa de ${stageObj?.name || topValueDeal.stage}. Titular: ${topValueDeal.lead}. Dictamen de avance preferente.`
    });
  }

  if (topProbDeal) {
    const stageObj = STAGES.find(s => s.key === topProbDeal.stage);
    insights.push({
      title: `${topProbDeal.clientName} — Alta Probabilidad`,
      desc: `Propuesta de ${formatCurrency(topProbDeal.value)} con ${topProbDeal.probability}% de probabilidad estimada en etapa de ${stageObj?.name || topProbDeal.stage}. Validación técnica con ${topProbDeal.lead}.`
    });
  }

  if (wonDeals.length > 0) {
    const names = wonDeals.map(d => d.clientName).slice(0, 2).join(' & ');
    insights.push({
      title: `${names} — Ingresos Asegurados`,
      desc: `${wonDeals.length} cuentas cerradas ganadas por un total de ${formatCurrency(totalWonCapital)} con acuerdos comerciales y recurrencia asegurada.`
    });
  }

  if (countBadge) {
    countBadge.textContent = `${insights.length} Prioridades`;
  }

  container.innerHTML = insights.map(i => `
    <div style="padding: 1rem; border-left: 2px solid var(--blue); background-color: var(--paper-subtle);">
      <div style="font-weight: 600; font-size: 0.88rem; margin-bottom: 0.25rem;">${i.title}</div>
      <p style="font-size: 0.82rem; color: var(--muted); line-height: 1.45;">${i.desc}</p>
    </div>
  `).join('');
}

// ============================================================================
// 11. MODAL DE DETALLE + SLIDE-TO-CONFIRM
// ============================================================================

const modalOverlay = document.getElementById("modal-overlay");
const modalTitle = document.getElementById("modal-title");
const modalSubtitle = document.getElementById("modal-subtitle");
const modalBodyContent = document.getElementById("modal-body-content");
const modalCloseBtn = document.getElementById("modal-close");
const modalCancelBtn = document.getElementById("modal-cancel-btn");
const modalSaveBtn = document.getElementById("modal-save-btn");

function closeModal() {
  if (!modalOverlay) return;
  modalOverlay.classList.remove("open");
  modalOverlay.setAttribute("aria-hidden", "true");
  state.activeModalDealId = null;
}

function openModal() {
  if (!modalOverlay) return;
  modalOverlay.classList.add("open");
  modalOverlay.setAttribute("aria-hidden", "false");
  modalCloseBtn?.focus();
}

function openDealModal(dealId) {
  const deal = state.deals.find(d => d.id === dealId);
  if (!deal) return;

  state.activeModalDealId = deal.id;
  modalTitle.textContent = deal.title;
  modalSubtitle.textContent = `OPORTUNIDAD COMERCIAL • ${deal.clientName.toUpperCase()}`;

  const isWon = deal.stage === "ganados";

  modalBodyContent.innerHTML = `
    <div class="detail-grid">
      <div class="detail-item-col">
        <span class="label">Empresa Asociada</span>
        <span class="val">${deal.clientName}</span>
      </div>
      <div class="detail-item-col">
        <span class="label">Valor Total</span>
        <span class="val" style="color: var(--blue); font-family: var(--font-display); font-size: 1.15rem; font-weight: 600;">${formatCurrency(deal.value)}</span>
      </div>
      <div class="detail-item-col">
        <span class="label">Etapa de Pipeline</span>
        <select id="modal-deal-stage" class="select-field">
          ${STAGES.map(s => `<option value="${s.key}" ${s.key === deal.stage ? 'selected' : ''}>${s.name}</option>`).join('')}
        </select>
      </div>
      <div class="detail-item-col">
        <span class="label">Probabilidad Estimada</span>
        <span class="val">${deal.probability}%</span>
      </div>
      <div class="detail-item-col" style="grid-column: span 2;" id="modal-assignees-container">
        ${window.BenchoAssigneesSelector ? window.BenchoAssigneesSelector.renderHTML(deal.lead) : `
          <span class="label">Responsable de Cuenta</span>
          <span class="val">${deal.lead}</span>
        `}
      </div>
    </div>

    <div style="background-color: var(--paper-subtle); padding: 1rem; border: 1px solid var(--line); border-radius: var(--radius-sm);">
      <span class="label" style="display: block; margin-bottom: 0.35rem;">Notas de Negociación</span>
      <p style="font-size: 0.85rem; color: var(--muted);">${deal.notes}</p>
    </div>

    <!-- Micro-interacción #3: Slide to Confirm para Cerrar como Ganado -->
    ${!isWon ? `
      <div class="slide-to-confirm-box">
        <div class="slide-title">Acción Rápida de Cierre</div>
        <div class="slider-track" id="slider-track">
          <div class="slider-fill" id="slider-fill"></div>
          <div class="slider-thumb" id="slider-thumb" role="slider" aria-label="Deslizar para confirmar cierre ganado" tabindex="0">→</div>
          <span class="slider-text" id="slider-text">Deslizar para ganar deal</span>
        </div>
      </div>
    ` : `
      <div style="padding: 0.85rem; background-color: var(--success-bg); border: 1px solid var(--success); border-radius: var(--radius-sm); text-align: center; font-size: 0.82rem; font-weight: 600; color: var(--success);">
        ✓ Oportunidad cerrada y ganada con éxito.
      </div>
    `}
  `;

  // Inicializar selector de responsables Bencho Assignees
  const assigneesContainer = document.getElementById("modal-assignees-container");
  if (assigneesContainer && window.BenchoAssigneesSelector) {
    window.BenchoAssigneesSelector.bind(assigneesContainer, (member) => {
      deal.lead = member.name;
      showToast(`Responsable asignado: ${member.name}`);
      refreshAllViews();
    });
  }

  // Inicializar Slide-to-confirm si no está cerrado
  if (!isWon) {
    setupSlideToConfirm(deal);
  }

  modalSaveBtn.style.display = "inline-flex";
  modalSaveBtn.textContent = "Guardar Cambios";
  modalSaveBtn.onclick = () => {
    const stageSelect = document.getElementById("modal-deal-stage");
    if (stageSelect) {
      state.moveDeal(deal.id, stageSelect.value);
      showToast(`Oportunidad actualizada con éxito`);
      refreshAllViews();
      closeModal();
    }
  };

  openModal();
}

function setupSlideToConfirm(deal) {
  const track = document.getElementById("slider-track");
  const thumb = document.getElementById("slider-thumb");
  const fill = document.getElementById("slider-fill");
  const text = document.getElementById("slider-text");
  if (!track || !thumb) return;

  let isDragging = false;
  let startX = 0;
  let maxDistance = 0;

  function onStart(e) {
    isDragging = true;
    startX = (e.touches ? e.touches[0].clientX : e.clientX);
    maxDistance = track.clientWidth - thumb.clientWidth - 4;
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onEnd);
    document.addEventListener("touchmove", onMove);
    document.addEventListener("touchend", onEnd);
  }

  function onMove(e) {
    if (!isDragging) return;
    const currentX = (e.touches ? e.touches[0].clientX : e.clientX);
    let delta = currentX - startX;
    if (delta < 0) delta = 0;
    if (delta > maxDistance) delta = maxDistance;

    thumb.style.left = `${delta + 2}px`;
    fill.style.width = `${delta + 20}px`;

    const progress = delta / maxDistance;
    text.style.opacity = `${1 - progress}`;

    // Confirmación al superar el 88% del trayecto
    if (progress >= 0.88) {
      isDragging = false;
      thumb.style.left = `${maxDistance + 2}px`;
      fill.style.width = `100%`;
      track.classList.add("confirmed");
      text.textContent = "¡Cerrado Ganado!";
      text.style.opacity = "1";

      state.moveDeal(deal.id, "ganados");
      showToast(`¡Deal "${deal.title}" cerrado como GANADO!`);
      refreshAllViews();

      setTimeout(() => {
        closeModal();
      }, 700);
    }
  }

  function onEnd() {
    if (!isDragging) return;
    isDragging = false;
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onEnd);
    document.removeEventListener("touchmove", onMove);
    document.removeEventListener("touchend", onEnd);

    // Reset si no alcanzó la meta
    thumb.style.transition = "left 0.2s ease";
    fill.style.transition = "width 0.2s ease";
    thumb.style.left = "2px";
    fill.style.width = "0";
    text.style.opacity = "1";
    setTimeout(() => {
      thumb.style.transition = "";
      fill.style.transition = "";
    }, 200);
  }

  thumb.addEventListener("mousedown", onStart);
  thumb.addEventListener("touchstart", onStart, { passive: true });
}

function openClientModal(clientId) {
  const client = state.clients.find(c => c.id === clientId);
  if (!client) return;

  modalTitle.textContent = client.name;
  modalSubtitle.textContent = `EXPEDIENTE DE CUENTA • ${client.city.toUpperCase()}`;

  const clientDeals = state.deals.filter(d => d.clientId === client.id);

  modalBodyContent.innerHTML = `
    <div class="detail-grid">
      <div class="detail-item-col">
        <span class="label">Sector Industrial</span>
        <span class="val">${client.sector}</span>
      </div>
      <div class="detail-item-col">
        <span class="label">Contacto Principal</span>
        <span class="val">${client.contact}</span>
      </div>
      <div class="detail-item-col">
        <span class="label">Correo Electrónico</span>
        <span class="val">${client.email}</span>
      </div>
      <div class="detail-item-col">
        <span class="label">Estado Actual</span>
        <div>${getStatusBadge(client.status)}</div>
      </div>
    </div>

    <div style="background-color: var(--paper-subtle); padding: 1rem; border: 1px solid var(--line); border-radius: var(--radius-sm);">
      <span class="label" style="display: block; margin-bottom: 0.35rem;">Historial Corporativo</span>
      <p style="font-size: 0.85rem; color: var(--muted);">${client.notes}</p>
    </div>

    <div>
      <span class="label" style="display: block; margin-bottom: 0.5rem;">Oportunidades en Curso (${clientDeals.length})</span>
      ${clientDeals.length > 0 
        ? clientDeals.map(d => `
            <div style="display: flex; justify-content: space-between; padding: 0.4rem 0; border-bottom: 1px solid var(--line-light); font-size: 0.85rem;">
              <span>${d.title}</span>
              <span style="font-family: var(--font-display); font-weight: 600; color: var(--blue);">${formatCurrency(d.value)}</span>
            </div>
          `).join('')
        : '<p style="font-size: 0.82rem; color: var(--muted);">Sin deals activos asociados a esta cuenta.</p>'
      }
    </div>
  `;

  modalSaveBtn.style.display = "inline-flex";
  modalSaveBtn.textContent = "Nueva Oportunidad para esta Cuenta";
  modalSaveBtn.onclick = () => {
    closeModal();
    openNewDealModal(client.id);
  };

  openModal();
}

function openNewDealModal(preselectedClientId = null) {
  modalTitle.textContent = "Crear Oportunidad";
  modalSubtitle.textContent = "REGISTRO DE NUEVO DEAL EN PIPELINE";

  modalBodyContent.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <div class="detail-item-col">
        <label for="new-deal-name" class="label">Título de la Oportunidad</label>
        <input type="text" id="new-deal-name" class="input-field" placeholder="Ej: Implementación Enterprise Cloud">
      </div>

      <div class="detail-item-col">
        <label for="new-deal-account" class="label">Cuenta / Empresa</label>
        <select id="new-deal-account" class="select-field">
          ${state.clients.map(c => `
            <option value="${c.id}" ${c.id === preselectedClientId ? 'selected' : ''}>
              ${c.name} (${c.sector})
            </option>
          `).join('')}
        </select>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
        <div class="detail-item-col">
          <label for="new-deal-amount" class="label">Valor en Euros (€)</label>
          <input type="number" id="new-deal-amount" class="input-field" value="50000" min="1000" step="5000">
        </div>
        <div class="detail-item-col">
          <label for="new-deal-step" class="label">Etapa Inicial</label>
          <select id="new-deal-step" class="select-field">
            ${STAGES.map(s => `<option value="${s.key}">${s.name}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>
  `;

  modalSaveBtn.style.display = "inline-flex";
  modalSaveBtn.textContent = "Guardar en Pipeline";
  modalSaveBtn.onclick = () => {
    const title = document.getElementById("new-deal-name").value.trim();
    const clientId = document.getElementById("new-deal-account").value;
    const value = parseInt(document.getElementById("new-deal-amount").value, 10) || 10000;
    const stage = document.getElementById("new-deal-step").value;

    if (!title) {
      alert("Por favor ingresa un título para la oportunidad.");
      return;
    }

    const client = state.clients.find(c => c.id === clientId);

    const newDeal = {
      id: `deal-${Date.now()}`,
      clientId: client.id,
      clientName: client.name,
      title: title,
      value: value,
      stage: stage,
      probability: stage === "ganados" ? 100 : 40,
      lead: client.contact,
      notes: "Oportunidad registrada a través del sistema."
    };

    state.deals.unshift(newDeal);
    showToast(`Oportunidad "${title}" creada exitosamente`);
    refreshAllViews();
    closeModal();
  };

  openModal();
}

// ============================================================================
// 11. ESCUCHADORES DE EVENTOS GLOBALES
// ============================================================================

function setupEventListeners() {
  // Búsqueda en vivo de clientes
  const searchInput = document.getElementById("client-search");
  searchInput?.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderClientsTable();
  });

  // Filtro por estado
  const statusFilter = document.getElementById("client-status-filter");
  statusFilter?.addEventListener("change", (e) => {
    state.statusFilter = e.target.value;
    renderClientsTable();
  });

  // Botones de Nuevo Deal
  document.getElementById("btn-quick-new-deal")?.addEventListener("click", () => openNewDealModal());
  document.getElementById("hero-btn-new-deal")?.addEventListener("click", () => openNewDealModal());

  // Modal close handlers
  modalCloseBtn?.addEventListener("click", closeModal);
  modalCancelBtn?.addEventListener("click", closeModal);
  modalOverlay?.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalOverlay?.classList.contains("open")) {
      closeModal();
    }
  });

  // Nav links active state
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
      link.classList.add("active");
    });
  });
}

// ============================================================================
// 12. ACTUALIZACIÓN TOTAL DE VISTAS
// ============================================================================

function refreshAllViews() {
  renderMetrics();
  renderKanban();
  renderClientsTable();
  renderStageBars();
  renderHeatmap();
  renderStrategicInsights();
}

// ============================================================================
// 13. INICIALIZACIÓN
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  localStorage.removeItem("mefisto-sound-muted");
  setupThemeToggle();
  setupKanbanDropZones();
  setupEventListeners();
  refreshAllViews();

  // PullToRefresh sobre el Pipeline (solo en táctil coarse)
  if (window.BenchoPullToRefresh) {
    new window.BenchoPullToRefresh("#pipeline", () => {
      refreshAllViews();
      showToast("Pipeline sincronizado y métricas actualizadas");
    });
  }
});
