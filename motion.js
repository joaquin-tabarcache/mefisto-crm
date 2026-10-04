/**
 * MEFISTO CRM — BENCHO MOTION & SOUND SUITE (motion.js)
 * Ported directly from bencho.dev micro-interactions (MIT License) to Vanilla JS.
 * Zero external libraries, zero Framer Motion dependencies.
 *
 * TOKEN MAPPINGS (Bencho -> Mefisto Hermes):
 * --bg:        var(--paper)
 * --fill-slab: var(--card)
 * --fill-on:   var(--ink)
 * --font-ui:   'Inter', sans-serif
 * --pane-edge: var(--line)
 */

// ============================================================================
// 1. SOUNDFX ENGINE (BENCHO PERK AUDIO WITH PITCH MODULATION & THROTTLE)
// ============================================================================

class BenchoSoundFX {
  constructor() {
    this.audioSrc = "bencho-perk.wav";
    this.audioUnlocked = false;
    this.muted = localStorage.getItem("mefisto-sound-muted") === "true";
    this.lastTickTime = 0;
    this.tickThrottleMs = 120; /* 120ms throttle to prevent auditory overload during rapid drag */
    this.baseVolume = 0.22;    /* Soft baseline volume complying with unobtrusive UI standards */

    this.audioPool = [];
    this.poolSize = 4;        /* Concurrent channels for seamless overlapping ticks */
    this.initPool();
    this.setupGestureUnlock();
  }

  initPool() {
    for (let i = 0; i < this.poolSize; i++) {
      const audio = new Audio();
      audio.src = this.audioSrc;
      audio.preload = "auto";
      audio.volume = this.baseVolume;
      this.audioPool.push(audio);
    }
  }

  setupGestureUnlock() {
    const unlock = () => {
      if (this.audioUnlocked) return;
      this.audioUnlocked = true;
      // Play and immediately pause first pool item to unlock audio playback policy in WebKit / Blink
      const prime = this.audioPool[0];
      if (prime) {
        prime.volume = 0;
        prime.play().then(() => {
          prime.pause();
          prime.currentTime = 0;
          prime.volume = this.baseVolume;
        }).catch(() => {
          // Will unlock on next gesture
          this.audioUnlocked = false;
        });
      }
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("dragstart", unlock);
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    window.addEventListener("dragstart", unlock, { once: true });
  }

  getAvailableAudio() {
    for (const audio of this.audioPool) {
      if (audio.paused || audio.ended) {
        return audio;
      }
    }
    return this.audioPool[0];
  }

  play({ playbackRate = 1.0, volumeScale = 1.0 } = {}) {
    if (this.muted) return;
    try {
      const audio = this.getAvailableAudio();
      audio.playbackRate = playbackRate;
      audio.volume = Math.max(0, Math.min(1, this.baseVolume * volumeScale));
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch (_) {
      // Audio execution blocked or unsupported
    }
  }

  /* Grab card sound (dragstart) — standard pitch */
  playGrab() {
    this.play({ playbackRate: 1.0, volumeScale: 1.0 });
  }

  /* Tick sound while dragging — throttled at 120ms with low resonance */
  playTick() {
    const now = performance.now();
    if (now - this.lastTickTime < this.tickThrottleMs) {
      return; /* Bencho 120ms throttle boundary */
    }
    this.lastTickTime = now;
    this.play({ playbackRate: 0.78, volumeScale: 0.45 });
  }

  /* Drop card sound — higher distinct pitch to confirm placement */
  playDrop() {
    this.play({ playbackRate: 1.38, volumeScale: 1.15 });
  }

  /* Action / refresh success perk */
  playSuccess() {
    this.play({ playbackRate: 1.55, volumeScale: 1.2 });
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("mefisto-sound-muted", this.muted ? "true" : "false");
    return this.muted;
  }
}

// Global Sound Instance
window.benchoSound = new BenchoSoundFX();

// ============================================================================
// 2. EYETRACKER MASCOT (BALL SHAPE, SIZE 44px, BENCHO.DEV)
// ============================================================================

class BenchoEyeTracker {
  constructor(mountSelector) {
    this.mountEl = document.querySelector(mountSelector);
    if (!this.mountEl) return;

    this.size = 44;              /* 44px Ball diameter specified in Bencho specs */
    this.pupilMaxTravel = 4.2;   /* 4.2px boundary so pupils never clip sclera */
    this.blinkInterval = null;
    this.isBlinking = false;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.render();
    this.cacheElements();
    this.bindEvents();
    if (!this.reducedMotion) {
      this.startBlinkSchedule();
    }
  }

  render() {
    /* Bencho Ball mascot: 44px circular chassis with dual synchronized eyes */
    this.mountEl.innerHTML = `
      <div class="bencho-eyetracker" role="img" aria-label="Mascota interactiva con seguimiento de mirada" style="--mascot-size: ${this.size}px;">
        <svg class="eyetracker-svg" width="${this.size}" height="${this.size}" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
          <!-- Ball Body -->
          <circle cx="22" cy="22" r="21" class="eyetracker-body" />
          
          <!-- Subtle top specular highlight -->
          <path d="M12 8 C16 5 28 5 32 8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" class="eyetracker-sheen" opacity="0.3" />

          <!-- Left Eye Sclera & Pupil -->
          <g class="eyetracker-eye eyetracker-eye-left" transform="translate(14, 21)">
            <ellipse cx="0" cy="0" rx="4.8" ry="6.2" class="eye-sclera" />
            <circle cx="0" cy="0" r="2.4" class="eye-pupil eye-pupil-left" />
            <circle cx="-0.8" cy="-0.8" r="0.8" class="eye-glint" />
          </g>

          <!-- Right Eye Sclera & Pupil -->
          <g class="eyetracker-eye eyetracker-eye-right" transform="translate(30, 21)">
            <ellipse cx="0" cy="0" rx="4.8" ry="6.2" class="eye-sclera" />
            <circle cx="0" cy="0" r="2.4" class="eye-pupil eye-pupil-right" />
            <circle cx="-0.8" cy="-0.8" r="0.8" class="eye-glint" />
          </g>

          <!-- Little smiling mouth notch -->
          <path d="M19.5 32.5 Q22 34 24.5 32.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" class="eyetracker-mouth" />
        </svg>
      </div>
    `;
  }

  cacheElements() {
    this.container = this.mountEl.querySelector(".bencho-eyetracker");
    this.pupilLeft = this.mountEl.querySelector(".eye-pupil-left");
    this.pupilRight = this.mountEl.querySelector(".eye-pupil-right");
    this.eyes = this.mountEl.querySelectorAll(".eyetracker-eye");
  }

  bindEvents() {
    if (this.reducedMotion) return;

    window.addEventListener("mousemove", (e) => {
      if (this.isBlinking) return;
      this.updateGaze(e.clientX, e.clientY);
    });

    // Gentle look up on card dragstart
    window.addEventListener("dragstart", () => {
      this.setPupilOffset(0, -this.pupilMaxTravel * 0.85);
    });

    // Click on mascot produces a joyful wink
    this.container?.addEventListener("click", () => {
      this.triggerBlink(80);
      window.benchoSound?.play({ playbackRate: 1.6, volumeScale: 0.9 });
    });

    // Listen to OS reduced motion setting changes dynamically
    window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
      this.reducedMotion = e.matches;
      if (this.reducedMotion) {
        clearInterval(this.blinkInterval);
        this.resetPupils();
      } else {
        this.startBlinkSchedule();
      }
    });
  }

  updateGaze(targetX, targetY) {
    if (!this.container) return;
    const rect = this.container.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const dx = targetX - centerX;
    const dy = targetY - centerY;
    const distance = Math.hypot(dx, dy);

    if (distance === 0) return;

    /* Clamp gaze travel within the 4.2px iris boundary */
    const travel = Math.min(this.pupilMaxTravel, distance * 0.025);
    const angle = Math.atan2(dy, dx);
    const offsetX = Math.cos(angle) * travel;
    const offsetY = Math.sin(angle) * travel;

    this.setPupilOffset(offsetX, offsetY);
  }

  setPupilOffset(x, y) {
    if (!this.pupilLeft || !this.pupilRight) return;
    const transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    this.pupilLeft.style.transform = transform;
    this.pupilRight.style.transform = transform;
  }

  resetPupils() {
    this.setPupilOffset(0, 0);
  }

  triggerBlink(duration = 140) {
    /* 140ms blink duration as defined in Bencho micro-motion cadence */
    this.isBlinking = true;
    this.eyes.forEach(eye => eye.classList.add("is-blinking"));

    setTimeout(() => {
      this.eyes.forEach(eye => eye.classList.remove("is-blinking"));
      this.isBlinking = false;
    }, duration);
  }

  startBlinkSchedule() {
    const scheduleNext = () => {
      /* Organic blink delay between 2800ms and 5400ms */
      const delay = Math.random() * 2600 + 2800;
      this.blinkInterval = setTimeout(() => {
        this.triggerBlink();
        scheduleNext();
      }, delay);
    };
    scheduleNext();
  }
}

// ============================================================================
// 3. ASSIGNEES COMPONENT (DEAL RESPONSIBLE SELECTOR)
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
        window.benchoSound?.play({ playbackRate: 1.25, volumeScale: 0.85 });

        if (onSelect && member) {
          onSelect(member);
        }
      });
    });
  }
}

// ============================================================================
// 4. PULL-TO-REFRESH COMPONENT (PIPELINE GESTURE & DOTS SPINNER)
// ============================================================================

class BenchoPullToRefresh {
  constructor(targetSelector, onRefresh) {
    this.target = document.querySelector(targetSelector);
    if (!this.target) return;

    this.onRefresh = onRefresh;

    /* ── COMMIT AT A DISTANCE, AND MAKE THAT DISTANCE REACHABLE ──
       Crossing the threshold is what arms the refresh, so you know it
       will happen while your finger is still down: let go after that
       and it goes, and you knew.

       The numbers here were threshold 65 behind a flat 0.42
       resistance, which asked for ~155px of travel to arm. A long
       drag for something that answers in a second, and the rubber
       made the last of it the expensive part. Now a saturating
       rubber instead of a rail — R is where the curve gives up, so
       the last twenty pixels cost more than the first twenty and the
       resistance is the thing you feel rather than the distance.

         R = 420, threshold = 58  ->  about 70px of travel arms it. */
    this.R = 420;
    this.pullThreshold = 58;
    this.maxPullDistance = 110;

    /* ── WHERE THE GESTURE IS ALLOWED TO START ──────────────────
       It used to be "within 60px of the section top AND
       window.scrollY <= 15". That scroll guard was the bug: the
       pipeline sits ~560px down the document, so the only way to
       touch it at all is to have scrolled — which the guard
       forbade. The gesture was unreachable in normal use.

       What it was trying to say is "do not fight the page scroll",
       and that is a question about the SECTION, not the window: the
       pull arms when the section's own top edge is at the top of the
       viewport, which is what pull-to-refresh means everywhere else.

         topWindow     the section must be scrolled to the top
         headerClearance  the nav is sticky and 69px tall, so the
                       first band of the section is never pressable
                       — measured, not guessed
         zone          the last pressable row before the cards start
                       (the board begins ~216px down)

       Between those two the section header sits: a plain div with no
       drag of its own, which is exactly the surface a pull wants. */
    this.topWindow = 24;
    this.headerClearance = 74;
    this.zone = 190;

    /* ── the gesture is UNDECIDED until it has moved a few pixels,
       and then it is exactly one of three things: a pull, a scroll,
       or a card drag */
    this.DEADZONE = 5;

    this.startX = 0;
    this.startY = 0;
    this.currentPullY = 0;
    this.isPulling = false;
    this.isRefreshing = false;
    this.grabbed = false; /* did we take the pointer? */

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

    /* the keyboard route in. A drag is not something a keyboard can
       express, so the region carries the action itself rather than
       leaving this reachable only by pointer. */
    if (!this.target.hasAttribute("tabindex")) this.target.setAttribute("tabindex", "0");
    if (!this.target.hasAttribute("role")) this.target.setAttribute("role", "region");
    if (!this.target.hasAttribute("aria-label")) {
      this.target.setAttribute("aria-label", "Pipeline. Presiona Enter para actualizar.");
    }
  }

  /* ── ONE EVENT FAMILY, NOT TWO ──────────────────────────────
     It was mousedown + touchstart with a mousemove on window, and a
     pull that died mid-gesture: a pointerdown on the pipeline lands
     on a deal card, the browser starts its OWN native drag on the
     first few pixels of travel, and from then on no mousemove
     reaches the window. The indicator was left half open and nothing
     ever closed it.

     Pointer events, plus setPointerCapture, keeps the stream ours
     for the whole gesture wherever the pointer goes — and capture
     can still be taken away, hence lostpointercapture below. */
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

    /* a secondary button is not a pull */
    if (e.pointerType === "mouse" && e.button !== 0) return false;

    const rect = this.target.getBoundingClientRect();

    /* the section has to be sitting at the top of the viewport */
    if (rect.top < -8 || rect.top > this.topWindow) return false;

    /* and the press has to land in the band between the sticky nav
       and the cards — see the note on these three numbers */
    const fromTop = e.clientY - rect.top;
    if (fromTop < this.headerClearance || fromTop > this.zone) return false;

    /* ── and NOT on something with a drag of its own ───────────
       The pipeline's cards are HTML5-draggable. A pull that began on
       one of them would either cancel the card's drag halfway or be
       cancelled by it, and which one you got would depend on which
       listener ran first. Whichever axis the gesture turns out to
       favour owns it — see onMove — but it cannot be allowed to
       start on top of a control. */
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

    /* ── NO TEXT SELECTION, FOR THE WHOLE GESTURE ──────────────
       Measured, and it is the fault that made this feel broken:
       the first pull dragged across the section header and selected
       its text. The SECOND pull then began inside that selection,
       the browser decided it was a drag of the selected text, took
       the pointer away with a pointercancel — and the pull died at
       the first pixel, every time, with the indicator left at zero
       and no way to tell why.

       So: selection off for as long as the gesture lasts, and any
       selection already on the page dropped at the moment we take
       the pointer. Both, because the first pull is what creates the
       selection the second one would otherwise pick up. */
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
      /* SIDEWAYS IS A CARD DRAG. Whichever axis is winning owns the
         gesture, and until one of them is past the deadzone we have
         not decided anything — this is what keeps a pull and a
         kanban drag from ever both being live at once. */
      if (Math.abs(dx) > this.DEADZONE && Math.abs(dx) > Math.abs(dy)) return this.abort();
      if (dy < this.DEADZONE) return;

      this.grabbed = true;
      /* the pointer is ours until it is released, wherever it goes */
      this.target.setPointerCapture?.(e.pointerId);
      /* and the browser is told to keep its hands off the rest */
      if (e.cancelable) e.preventDefault();
    }

    /* the rubber — saturating, so the last pixels cost the most */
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

    /* an uncommitted press never pulled anything, so it has nothing
       to decide */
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

  /* the outcome, immediately. The dots turning afterwards is a
     report on something that has already happened. */
  refresh() {
    this.isRefreshing = true;
    this.currentPullY = this.pullThreshold;
    this.indicator.style.height = "52px";
    this.indicator.classList.remove("is-ready");
    this.indicator.classList.add("is-refreshing");
    this.ptrText.textContent = "Sincronizando pipeline...";
    window.benchoSound?.playTick();

    setTimeout(() => {
      if (this.onRefresh) this.onRefresh();
      window.benchoSound?.playSuccess();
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
window.BenchoEyeTracker = BenchoEyeTracker;
window.BenchoAssigneesSelector = BenchoAssigneesSelector;
window.BenchoPullToRefresh = BenchoPullToRefresh;
window.BENCHO_TEAM = BENCHO_TEAM;

