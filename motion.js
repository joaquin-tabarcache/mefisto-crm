/**
 * MEFISTO CRM — MOTION SUITE (motion.js)
 * Interacciones portadas de bencho.dev (MIT License) a Vanilla JS.
 * Zero external libraries, zero dependencias externas.
 *
 * TOKEN MAPPINGS (Bencho -> Mefisto Hermes):
 * --bg:        var(--paper)
 * --fill-slab: var(--card)
 * --fill-on:   var(--ink)
 * --font-ui:   'Inter', sans-serif
 * --pane-edge: var(--line)
 */

// ============================================================================
// 1. ASSIGNEES COMPONENT (DEAL RESPONSIBLE SELECTOR)
// ============================================================================

const BENCHO_TEAM = [
  { id: "ev", name: "Elena Vidal",    initials: "EV", role: "Directora Comercial",    color: "#2323FF" },
  { id: "am", name: "Andrés Méndez",  initials: "AM", role: "Account Executive Sr.", color: "#12B055" },
  { id: "sc", name: "Sofía Cordero",  initials: "SC", role: "Solutions Architect",   color: "#E8552A" },
  { id: "td", name: "Teresa Delgado", initials: "TD", role: "Customer Success Lead", color: "#8E44AD" }
];

class BenchoAssigneesSelector {
  static renderHTML(currentLeadName) {
    return `
      <div class="bencho-assignees" style="--nod-r: 22px; --tip: 12px;">
        <span class="assignees-label">Responsable del Deal</span>
        <div class="assignees-row" role="radiogroup" aria-label="Asignar responsable del deal">
          ${BENCHO_TEAM.map(member => {
            const isSelected = (currentLeadName && currentLeadName.toLowerCase().includes(member.name.toLowerCase())) ||
                               (!currentLeadName && member.id === "ev");
            return `
              <button 
                type="button"
                class="assignee-avatar-btn ${isSelected ? 'is-selected' : ''}" 
                data-member-id="${member.id}"
                data-member-name="${member.name}"
                role="radio"
                aria-checked="${isSelected}"
                aria-label="${member.name} — ${member.role}"
                title="${member.name} (${member.role})"
                style="--member-color: ${member.color};"
              >
                <span class="avatar-initials">${member.initials}</span>
                <span class="avatar-check-badge">✓</span>
              </button>
            `;
          }).join('')}
        </div>
        <div class="assignee-info-pill" id="assignee-active-info">
          <!-- Info del seleccionado -->
        </div>
      </div>
    `;
  }

  static bind(containerEl, onSelect) {
    if (!containerEl) return;
    const buttons = containerEl.querySelectorAll(".assignee-avatar-btn");
    const infoPill = containerEl.querySelector("#assignee-active-info");

    const updateInfo = (member) => {
      if (infoPill && member) {
        infoPill.innerHTML = `<strong>${member.name}</strong> • <span style="color: var(--muted);">${member.role}</span>`;
      }
    };

    // Initialize current selected
    const initialSelected = containerEl.querySelector(".assignee-avatar-btn.is-selected");
    if (initialSelected) {
      const initialMember = BENCHO_TEAM.find(m => m.id === initialSelected.dataset.memberId);
      updateInfo(initialMember);
    }

    buttons.forEach(btn => {
      btn.addEventListener("click", () => {
        buttons.forEach(b => {
          b.classList.remove("is-selected");
          b.setAttribute("aria-checked", "false");
        });
        btn.classList.add("is-selected");
        btn.setAttribute("aria-checked", "true");

        const member = BENCHO_TEAM.find(m => m.id === btn.dataset.memberId);
        updateInfo(member);

        if (onSelect && member) {
          onSelect(member);
        }
      });
    });
  }
}

// ============================================================================
// 2. PULL-TO-REFRESH COMPONENT (PIPELINE GESTURE & DOTS SPINNER)
// ============================================================================

class BenchoPullToRefresh {
  constructor(targetSelector, onRefresh) {
    this.target = document.querySelector(targetSelector);
    if (!this.target) return;

    this.onRefresh = onRefresh;

    /* ── COMMIT AT A DISTANCE, AND MAKE THAT DISTANCE REACHABLE ──
       Crossing the threshold is what arms the refresh.
       Saturating rubber R=420, threshold=58 -> ~70px of travel arms it. */
    this.R = 420;
    this.pullThreshold = 58;
    this.maxPullDistance = 110;

    /* ── WHERE THE GESTURE IS ALLOWED TO START ──────────────────
       topWindow: section top between -8 and 24px
       headerClearance: 74px (sticky nav ends at 69px)
       zone: 190px (cards start at ~216px) */
    this.topWindow = 24;
    this.headerClearance = 74;
    this.zone = 190;

    /* Deadzone to distinguish pull vs scroll vs card drag */
    this.DEADZONE = 5;

    this.startX = 0;
    this.startY = 0;
    this.currentPullY = 0;
    this.isPulling = false;
    this.isRefreshing = false;
    this.grabbed = false;

    this.setupDOM();
    this.bindEvents();
  }

  setupDOM() {
    this.indicator = document.createElement("div");
    this.indicator.className = "bencho-ptr-indicator";
    this.indicator.setAttribute("aria-hidden", "true");
    this.indicator.innerHTML = `
      <div class="ptr-content">
        <div class="ptr-dots-spinner">
          <span class="ptr-dot ptr-dot-1"></span>
          <span class="ptr-dot ptr-dot-2"></span>
          <span class="ptr-dot ptr-dot-3"></span>
        </div>
        <span class="ptr-text">Tirar para actualizar pipeline</span>
      </div>
    `;
    this.target.prepend(this.indicator);
    this.ptrText = this.indicator.querySelector(".ptr-text");

    /* Keyboard route for accessibility */
    if (!this.target.hasAttribute("tabindex")) this.target.setAttribute("tabindex", "0");
    if (!this.target.hasAttribute("role")) this.target.setAttribute("role", "region");
    if (!this.target.hasAttribute("aria-label")) {
      this.target.setAttribute("aria-label", "Pipeline. Presiona Enter para actualizar.");
    }
  }

  bindEvents() {
    this.target.addEventListener("pointerdown", (e) => this.onDown(e));
    this.target.addEventListener("pointermove", (e) => this.onMove(e), { passive: false });
    this.target.addEventListener("pointerup", (e) => this.onUp(e));
    this.target.addEventListener("pointercancel", () => this.onUp());
    this.target.addEventListener("lostpointercapture", () => this.onUp());

    this.target.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (!this.isRefreshing) this.refresh();
    });
  }

  canStartHere(e) {
    if (this.isRefreshing || this.isPulling) return false;

    /* Pull-to-refresh SOLO en táctil: inerte con mouse en desktop */
    if (e.pointerType === "mouse" || !window.matchMedia("(pointer: coarse)").matches) return false;

    const rect = this.target.getBoundingClientRect();

    /* the section has to be sitting at the top of the viewport */
    if (rect.top < -8 || rect.top > this.topWindow) return false;

    /* and the press has to land in the band between the sticky nav
       and the cards — 74px to 190px */
    const fromTop = e.clientY - rect.top;
    if (fromTop < this.headerClearance || fromTop > this.zone) return false;

    /* and NOT on something with a drag of its own */
    if (e.target.closest(".deal-card, button, a, input, select, textarea, [contenteditable]")) return false;

    return true;
  }

  onDown(e) {
    if (!this.canStartHere(e)) return;
    this.isPulling = true;
    this.grabbed = false;
    this.startX = e.clientX;
    this.startY = e.clientY;
    this.indicator.style.transition = "none";

    /* No text selection during gesture */
    this.restoreUserSelect = this.target.style.userSelect;
    this.target.style.userSelect = "none";
    const sel = document.getSelection?.();
    if (sel && sel.rangeCount) sel.removeAllRanges();
  }

  endUserSelect() {
    if (this.restoreUserSelect === undefined) return;
    this.target.style.userSelect = this.restoreUserSelect;
    this.restoreUserSelect = undefined;
  }

  onMove(e) {
    if (!this.isPulling || this.isRefreshing) return;

    const dy = e.clientY - this.startY;
    const dx = e.clientX - this.startX;

    if (!this.grabbed) {
      /* upward: that is a scroll, not a pull */
      if (dy < -this.DEADZONE) return this.abort();
      /* sideways is a card drag */
      if (Math.abs(dx) > this.DEADZONE && Math.abs(dx) > Math.abs(dy)) return this.abort();
      if (dy < this.DEADZONE) return;

      this.grabbed = true;
      this.target.setPointerCapture?.(e.pointerId);
      if (e.cancelable) e.preventDefault();
    }

    /* the rubber — saturating */
    const raw = Math.max(0, dy);
    this.currentPullY = Math.min(this.maxPullDistance, (this.R * raw) / (this.R + raw));

    this.indicator.style.height = this.currentPullY.toFixed(1) + "px";
    this.indicator.style.opacity = String(Math.min(1, this.currentPullY / 40));

    const armed = this.currentPullY >= this.pullThreshold;
    this.indicator.classList.toggle("is-ready", armed);
    this.ptrText.textContent = armed ? "Soltar para refrescar" : "Tirar para actualizar pipeline";
  }

  onUp() {
    if (!this.isPulling) return;
    this.isPulling = false;
    this.endUserSelect();
    this.indicator.style.transition = "height 0.26s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease";

    if (!this.grabbed) return;
    this.grabbed = false;

    if (this.currentPullY >= this.pullThreshold) this.refresh();
    else this.reset();
  }

  abort() {
    this.isPulling = false;
    this.grabbed = false;
    this.endUserSelect();
    this.reset();
  }

  refresh() {
    this.isRefreshing = true;
    this.currentPullY = this.pullThreshold;
    this.indicator.style.height = "52px";
    this.indicator.classList.remove("is-ready");
    this.indicator.classList.add("is-refreshing");
    this.ptrText.textContent = "Sincronizando pipeline...";

    setTimeout(() => {
      if (this.onRefresh) this.onRefresh();
      this.reset();
    }, 750);
  }

  reset() {
    this.currentPullY = 0;
    this.indicator.style.height = "0px";
    this.indicator.style.opacity = "0";
    this.indicator.classList.remove("is-ready", "is-refreshing");
    setTimeout(() => {
      this.isRefreshing = false;
      this.ptrText.textContent = "Tirar para actualizar pipeline";
    }, 280);
  }
}

// Export to window for global access
window.BenchoAssigneesSelector = BenchoAssigneesSelector;
window.BenchoPullToRefresh = BenchoPullToRefresh;
window.BENCHO_TEAM = BENCHO_TEAM;
