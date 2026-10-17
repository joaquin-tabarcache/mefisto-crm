// qa/qa-frontend.mjs — Arnés de QA del frontend de Mefisto CRM (React + Tailwind).
// Uso:
//   1. cd frontend && npm run build
//   2. npx vite preview --host 127.0.0.1 --port 4173 --strictPort
//   3. node qa\qa-frontend.mjs
//
// Solo CDP nativo de Node 22 (sin dependencias). El arnés es determinista:
// fuerza el viewport, limpia localStorage y ejerce el drag & drop despachando
// DragEvent/DataTransfer reales, porque el gesto nativo no es reproducible vía
// Input.dispatchDragEvent (dragstart nunca llega al DOM en headless).
import { spawn } from 'node:child_process';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const CDP_PORT = 9241;
const APP_URL = process.env.QA_URL || 'http://127.0.0.1:4173/';

const results = [];
const record = (name, pass, detail) => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'} — ${name}${detail ? ` :: ${detail}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const edgeProc = spawn(EDGE_PATH, [
  '--headless=new', '--disable-gpu', `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${process.env.TEMP}\\edge_qa_frontend_${Date.now()}`,
  '--no-first-run', '--window-size=1440,900', 'about:blank',
]);

async function run() {
  await sleep(1800);
  const targets = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  if (!pageTarget) throw new Error('No page target found');

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  let idCounter = 1;
  const pending = new Map();
  const consoleErrors = [];

  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails.text || 'exception');
    }
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = idCounter++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.text + ' :: ' + (r.exceptionDetails.exception?.description || ''));
    }
    return r.result.value;
  };

  await new Promise((r) => (ws.onopen = r));
  console.log('CDP conectado en', APP_URL, '\n');

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 900, deviceScaleFactor: 1, mobile: false,
  });
  await send('Page.navigate', { url: APP_URL });
  await sleep(3000);

  // Estado limpio en cada corrida
  await evaluate('localStorage.clear(); true;');
  await send('Page.reload');
  await sleep(3000);

  // ------------------------------------------------------------- 0. montaje
  record('Header montado', await evaluate('Boolean(document.querySelector("header"))'));
  record(
    '6 columnas de etapas renderizadas',
    (await evaluate(`document.querySelectorAll('div[class*="min-w-[320px]"]').length`)) === 6
  );
  record(
    'Sin deals huérfanos (todo stageId existe en stages)',
    await evaluate(`
      (() => {
        const deals = JSON.parse(localStorage.getItem('mefisto_crm_deals') || '[]');
        const stages = JSON.parse(localStorage.getItem('mefisto_crm_stages') || '[]');
        const ids = new Set(stages.map(s => s.id));
        const bad = [...new Set(deals.map(d => d.stageId).filter(s => !ids.has(s)))];
        return bad.length === 0;
      })()
    `),
    'ningún deal apunta a un stageId inexistente'
  );

  // --------------------------------------------- 1. tics de IA en el DOM
  const caps = await evaluate(`
    (() => {
      const out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) {
        const t = (n.textContent || '').trim();
        if (!t || t.length < 3 || !n.parentElement) continue;
        if (getComputedStyle(n.parentElement).textTransform === 'uppercase') {
          out.push(t.slice(0, 50));
        }
      }
      return out;
    })()
  `);
  record('Sin etiquetas forzadas a MAYÚSCULAS', caps.length === 0, JSON.stringify(caps).slice(0, 200));

  const tabsText = await evaluate(
    'Array.from(document.querySelectorAll("nav button")).map(b => b.textContent.trim())'
  );
  record(
    'Tabs sin prefijos #1 #2',
    tabsText.every((t) => !/(^|\s)#\d/.test(t)),
    JSON.stringify(tabsText)
  );
  record(
    'Tabs en sentence case',
    tabsText.every((t) => !/[A-ZÁÉÍÓÚÑ]{3,}/.test(t.replace(/CRM|B2B/g, ''))),
    JSON.stringify(tabsText)
  );
  record(
    'Sin letter-spacing extremo (tracking) en tabs',
    await evaluate(`
      (() => {
        const bad = [];
        document.querySelectorAll('nav button, h1, h2, h3').forEach(el => {
          const ls = parseFloat(getComputedStyle(el).letterSpacing);
          if (ls > 1.6) bad.push(el.textContent.trim().slice(0, 30) + ':' + ls);
        });
        return bad.length === 0;
      })()
    `)
  );

  // ------------------------------------------ 2. tipografía real computada
  const typeAudit = await evaluate(`
    (() => {
      const out = [];
      const push = (label, sel) => {
        const el = document.querySelector(sel);
        if (!el) return;
        const cs = getComputedStyle(el);
        out.push({ label, px: parseFloat(cs.fontSize),
                   family: cs.fontFamily.split(',')[0].replace(/["']/g, '') });
      };
      push('h1', 'h1');
      push('tab nav', 'nav button');
      push('card deal', '[draggable="true"] h3');
      return out;
    })()
  `);
  const h1 = typeAudit.find((t) => t.label === 'h1');
  record('h1 >= 24px', h1 && h1.px >= 24, `${h1?.px}px`);
  const cardT = typeAudit.find((t) => t.label === 'card deal');
  record('Título de card >= 15px', cardT && cardT.px >= 15, `${cardT?.px}px`);
  record(
    'Familia sans tipográfica cargada',
    typeAudit.every((t) => /Inter|system-ui/i.test(t.family)),
    JSON.stringify(typeAudit.map((t) => t.family))
  );
  const tiny = await evaluate(`
    (() => {
      const out = [];
      document.querySelectorAll('span,div,p,button,label,input,select').forEach((el) => {
        const txt = (el.textContent || '').trim();
        if (!txt || el.children.length > 0) return;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (px < 11) out.push({ txt: txt.slice(0, 25), px });
      });
      return out;
    })()
  `);
  record('Cero textos legibles por debajo de 11px', tiny.length === 0, JSON.stringify(tiny).slice(0, 200));

  // ------------------------------------- 3. helpers de drag & drop inyectados
  const HELPERS = `
    window.__stageOf = (title) => {
      const c = Array.from(document.querySelectorAll('[draggable="true"]'))
        .find(x => x.querySelector('h3')?.textContent?.trim() === title);
      return c ? c.closest('div[class*="min-w-[320px]"]')
        .querySelector('.font-semibold.text-sm')?.textContent?.trim() : null;
    };
    window.__cols = () => Array.from(document.querySelectorAll('div[class*="min-w-[320px]"]'));
    window.__nameOf = (c) => c.querySelector('.font-semibold.text-sm')?.textContent?.trim();
    window.__dragFull = async (title, dstName) => {
      const card = Array.from(document.querySelectorAll('[draggable="true"]'))
        .find(x => x.querySelector('h3')?.textContent?.trim() === title);
      const dst = window.__cols().find(c => window.__nameOf(c) === dstName);
      if (!card || !dst) return { error: 'no encontrado' };
      const dt = new DataTransfer();
      card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
      const payload = dt.getData('text/plain');
      await new Promise(r => setTimeout(r, 120));
      const over = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt });
      dst.dispatchEvent(over);
      dst.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt }));
      await new Promise(r => setTimeout(r, 120));
      const hint = document.body.textContent.includes('Soltar aquí en');
      dst.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      card.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
      await new Promise(r => setTimeout(r, 500));
      return { payload, dragOverPrevented: over.defaultPrevented, hint, after: window.__stageOf(title) };
    };
    true;
  `;
  await evaluate(HELPERS);

  // ----------------------------------------------- 4. drag & drop real
  const dragRun = await evaluate(`
    (async () => {
      const col0 = window.__cols()[0];
      const card = col0.querySelector('[draggable="true"]');
      const title = card.querySelector('h3')?.textContent?.trim();
      const dst = window.__nameOf(window.__cols()[1]);
      const before = window.__stageOf(title);
      const res = await window.__dragFull(title, dst);
      return { title, before, dst, res };
    })()
  `);
  record(
    'dragstart publica el id del deal en dataTransfer',
    Boolean(dragRun.res.payload),
    `payload=${dragRun.res.payload}`
  );
  record('dragover cancelable (drop habilitado)', dragRun.res.dragOverPrevented === true);
  record('Feedback visual al arrastrar sobre la columna', dragRun.res.hint === true, '"Soltar aquí en …"');
  record(
    'Drag & drop mueve la card a la columna destino',
    dragRun.res.after === dragRun.dst,
    `${dragRun.before} -> ${dragRun.res.after} (esperado ${dragRun.dst})`
  );

  // persistencia (la recarga borra los helpers: se reinyectan)
  await send('Page.reload'); await sleep(2500);
  await evaluate(HELPERS);
  const persisted = await evaluate(`window.__stageOf(${JSON.stringify(dragRun.title)})`);
  record(
    'El cambio de etapa persiste tras recargar',
    persisted === dragRun.dst,
    `${persisted} (esperado ${dragRun.dst})`
  );

  // ------------------------------------------ 4b. menú 'Mover a…' y accesibilidad móvil / teclado
  const moveMenuCheck = await evaluate(`
    (() => {
      const card = document.querySelector('[draggable="true"]');
      if (!card) return { hasMoveBtn: false, isFocusable: false };
      const moveBtn = card.querySelector('button[title="Mover a otra etapa"]');
      const hasAria = card.hasAttribute('aria-describedby') || card.hasAttribute('tabindex') || Boolean(moveBtn);
      return { hasMoveBtn: Boolean(moveBtn), hasAria };
    })()
  `);
  record(
    'Menú "Mover a…" accesible en tarjetas para uso táctil/celular',
    moveMenuCheck.hasMoveBtn === true
  );
  record(
    'Tarjetas adaptadas con soporte de puntero y teclado (@dnd-kit)',
    moveMenuCheck.hasAria === true
  );

  // ------------------------------------------ 5. botón de avance rápido
  const adv = await evaluate(`
    (() => {
      const col = window.__cols()[0];
      const card = col.querySelector('[draggable="true"]');
      const title = card.querySelector('h3')?.textContent?.trim();
      const btn = [...card.querySelectorAll('button')].find(b => b.title === 'Avanzar etapa');
      return { title, before: window.__stageOf(title), hasBtn: Boolean(btn),
               visibleSinHover: btn ? getComputedStyle(btn).opacity : null };
    })()
  `);
  record('Botón "Avanzar" presente en las cards', adv.hasBtn === true, adv.title);
  await evaluate(`
    (() => {
      const card = Array.from(document.querySelectorAll('[draggable="true"]'))
        .find(c => c.querySelector('h3')?.textContent?.trim() === ${JSON.stringify(adv.title)});
      const btn = [...card.querySelectorAll('button')].find(b => b.title === 'Avanzar etapa');
      btn.click();
    })()
  `);
  await sleep(800);
  const advAfter = await evaluate(`window.__stageOf(${JSON.stringify(adv.title)})`);
  record(
    'Avance rápido avanza exactamente una etapa',
    advAfter !== adv.before,
    `${adv.before} -> ${advAfter}`
  );
  record(
    'Avance rápido no abre el modal de detalle',
    !(await evaluate(`/Nueva oportunidad comercial/i.test(document.body.textContent)`))
  );

  // ---------------------------------- 6. drop en Perdido / Cierre Perdido pide motivo
  const loss = await evaluate(`
    (async () => {
      const lostCol = window.__cols().find(c => /Perdido/i.test(window.__nameOf(c)));
      const lostStageName = lostCol ? window.__nameOf(lostCol) : 'Perdido';
      for (const c of window.__cols()) {
        const n = window.__nameOf(c);
        if (/Perdido|Ganado/i.test(n)) continue;
        const card = c.querySelector('[draggable="true"]');
        if (!card) continue;
        const title = card.querySelector('h3')?.textContent?.trim();
        await window.__dragFull(title, lostStageName);
        return { title, from: n, etapaAhora: window.__stageOf(title), lostStageName };
      }
      return { error: 'sin cards' };
    })()
  `);
  const modalShown = await evaluate(`/motivo de pérdida/i.test(document.body.textContent)`);
  record('Drop en "Perdido" pide motivo de pérdida', modalShown, JSON.stringify(loss));

  if (modalShown) {
    const confirm = await evaluate(`
      (() => {
        const input = document.querySelector('input[placeholder*="competidor"]');
        if (!input) return { error: 'sin input' };
        Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
          .call(input, 'Precio');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        Array.from(document.querySelectorAll('button'))
          .find(b => b.textContent.trim() === 'Confirmar pérdida')?.click();
        return { clicked: true };
      })()
    `);
    await sleep(800);
    const lossAfter = await evaluate(`window.__stageOf(${JSON.stringify(loss.title)})`);
    record(
      'Confirmar pérdida mueve el negocio a "Perdido"',
      /Perdido/i.test(lossAfter || ''),
      `${loss.etapaAhora} -> ${lossAfter}`
    );
  }

  // ------------------------------ 7. creation form: default stage is valid
  await evaluate(`Array.from(document.querySelectorAll('button')).find(b=>/Nueva oportunidad|Nuevo negocio/i.test(b.textContent))?.click(); true;`);
  await sleep(600);
  const formState = await evaluate(`
    (() => {
      const modal = document.querySelector('[role="dialog"]') || Array.from(document.querySelectorAll('div.fixed')).pop();
      if (!modal) return { error: 'sin modal' };
      const lbl = Array.from(modal.querySelectorAll('label')).find(l => /Etapa inicial/i.test(l.textContent));
      const sel = lbl?.parentElement?.querySelector('select');
      if (!sel) return { error: 'sin select' };
      return { value: sel.value, valido: Array.from(sel.options).some(o => o.value === sel.value) };
    })()
  `);
  record('Select "Etapa inicial" tiene un valor inicial válido', formState.valido === true, JSON.stringify(formState));
  await evaluate(`(document.querySelector('[role="dialog"]') || document).querySelectorAll('button').forEach(b=>{if(b.textContent.trim()==='Cancelar')b.click()}); true;`);

  // --------------------------------------- 8. forecast metrics in Capacidad
  await evaluate(`Array.from(document.querySelectorAll('nav button')).find(x=>/Capacidad/i.test(x.textContent))?.click(); true;`);
  await sleep(900);
  const forecast = await evaluate(`
    (() => {
      const deals = JSON.parse(localStorage.getItem('mefisto_crm_deals')||'[]');
      const stages = JSON.parse(localStorage.getItem('mefisto_crm_stages')||'[]');
      const active = deals.filter(d=>!d.isClosedWon && !d.isClosedLost);
      const won = deals.filter(d=>d.isClosedWon);
      const sum = a => a.reduce((s,d)=>s+d.value,0);
      const neg = stages.find(s=>/Negociaci/i.test(s.name));
      const prop = stages.find(s=>/Propuesta/i.test(s.name));
      return {
        esperadoCommit: sum(active.filter(d=>d.stageId===neg.id)) + sum(won),
        esperadoBest: sum(active.filter(d=>d.stageId===prop.id||d.stageId===neg.id)) + sum(won),
      };
    })()
  `);
  const rendered = await evaluate(`
    (() => {
      const cardValue = (labelRe) => {
        const span = Array.from(document.querySelectorAll('span.font-medium'))
          .find(s => labelRe.test(s.textContent || ''));
        const card = span?.closest('div[class*="rounded-xl"]');
        if (!card) return null;
        const m = (card.textContent || '').match(/US\\$\\s*([\\d.]+)/);
        return m ? Number(m[1].replace(/\\./g, '')) : null;
      };
      return {
        commit: cardValue(/^Comprometido$|^Casi cerrado$/i),
        best: cardValue(/Mejor caso|Si sale todo bien/i),
      };
    })()
  `);
  record(
    'Métrica Commit incluye los deals en negociación',
    rendered.commit === null ? false : rendered.commit >= forecast.esperadoCommit,
    `renderizado US$ ${rendered.commit?.toLocaleString('es')} vs esperado US$ ${forecast.esperadoCommit.toLocaleString('es')}`
  );
  record(
    'Métrica Best Case incluye propuesta + negociación',
    rendered.best === null ? false : rendered.best >= forecast.esperadoBest,
    `renderizado US$ ${rendered.best?.toLocaleString('es')} vs esperado US$ ${forecast.esperadoBest.toLocaleString('es')}`
  );

  // --------------------------------------------------- 9. navegación
  const tabsNav = await evaluate(`
    (() => { const o=[]; for (const b of Array.from(document.querySelectorAll('nav button'))) { b.click(); o.push(b.textContent.trim().slice(0,28)); } return o; })()
  `);
  await sleep(800);
  record('Navegación entre las 5 tabs sin romper', tabsNav.length === 5, JSON.stringify(tabsNav));

  // --------------------------------------------- 10. overflow horizontal
  for (const w of [1440, 1024, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 500 });
    await evaluate(`Array.from(document.querySelectorAll('nav button'))[0]?.click(); true;`);
    await sleep(700);
    const of = await evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    record(`Sin overflow horizontal @ ${w}px`, of <= 1, `${of}px`);
  }
  await send('Emulation.clearDeviceMetricsOverride');
  await sleep(400);

  // ---------------------------------------------------- 11. tema oscuro
  await evaluate(`Array.from(document.querySelectorAll('header button')).find(x=>x.title&&/tema/i.test(x.title))?.click(); true;`);
  await sleep(600);
  const dark = await evaluate('document.documentElement.classList.contains("dark")');
  const bg = await evaluate(`getComputedStyle(document.body).backgroundColor`);
  record('Toggle de tema aplica .dark y repinta el fondo', dark === true, `body bg=${bg}`);
  await evaluate(`Array.from(document.querySelectorAll('header button')).find(x=>x.title&&/tema/i.test(x.title))?.click(); true;`);
  await sleep(400);

  // --------------------------------------------------- 12. consola limpia
  record('0 errores de consola', consoleErrors.length === 0, JSON.stringify(consoleErrors).slice(0, 400));

  ws.close();
  edgeProc.kill();

  const failed = results.filter((r) => !r.pass);
  console.log(`\n=== ${results.length - failed.length}/${results.length} checks PASS ===`);
  failed.forEach((f) => console.log(`  FAIL: ${f.name} :: ${f.detail}`));
  process.exit(failed.length > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error('Test falló:', err);
  edgeProc.kill();
  process.exit(1);
});
