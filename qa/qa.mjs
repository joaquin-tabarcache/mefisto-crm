const CDP = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(...a);
async function mk(u) { return (await fetch(`${CDP}/json/new?${encodeURIComponent(u)}`, { method: "PUT" })).json(); }
function conn(url) { return new Promise((resolve, reject) => { const ws = new WebSocket(url); let id = 0; const p = new Map(); const events = [];
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && p.has(x.id)) { const q = p.get(x.id); p.delete(x.id); x.error ? q.rej(new Error(JSON.stringify(x.error))) : q.res(x.result); } else if (x.method) events.push(x); };
  ws.onerror = reject; ws.onopen = () => resolve({ events, send(method, params = {}) { const mid = ++id; return new Promise((res, rej) => { p.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); }); } }); }); }
async function ev(c, e) { const r = await c.send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return "EXC: " + (r.exceptionDetails.exception?.description || "").split("\n")[0]; return r.result.value; }
const mouse = (c, type, x, y, extra = {}) => c.send("Input.dispatchMouseEvent", { type, x: Math.round(x), y: Math.round(y), button: "left", clickCount: 1, buttons: type === "mouseReleased" ? 0 : 1, ...extra });

(async () => {
  const t = await mk("about:blank"); const c = await conn(t.webSocketDebuggerUrl);
  await c.send("Runtime.enable"); await c.send("Log.enable"); await c.send("Page.enable");
  await c.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await c.send("Page.navigate", { url: "http://localhost:8130/index.html" }); await sleep(3000);
  const errs = () => c.events.filter((e) => e.method === "Runtime.exceptionThrown" || (e.method === "Log.entryAdded" && e.params.entry.level === "error")).map((e) => e.method === "Runtime.exceptionThrown" ? "EXC: " + (e.params.exceptionDetails.exception?.description || "").split("\n")[0] : "CONSOLE: " + e.params.entry.text);

  log("=== A. DRAG & DROP DE DEAL ENTRE COLUMNAS ===");
  const dragInit = await ev(c, `(() => {
    window.__card = document.querySelector('.deal-card');
    window.__dt = new DataTransfer();
    const cols = [...document.querySelectorAll('.kanban-col')].map(c => c.dataset.stage + ':' + c.querySelectorAll('.deal-card').length);
    return { card: !!window.__card, cardTitle: window.__card?.querySelector('.deal-card-name')?.textContent, columnas: cols };
  })()`);
  log("estado inicial: " + JSON.stringify(dragInit));
  await ev(c, `window.__card.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: window.__dt }))`);
  await ev(c, `document.querySelectorAll('.kanban-col')[3].dispatchEvent(new DragEvent('dragover', { bubbles: true, dataTransfer: window.__dt, clientX: 500, clientY: 400 }))`);
  await sleep(200);
  const dropResult = await ev(c, `(() => {
    document.querySelectorAll('.kanban-col')[3].dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: window.__dt }));
    window.__card.dispatchEvent(new DragEvent('dragend', { bubbles: true }));
    const cols = [...document.querySelectorAll('.kanban-col')].map(c => c.dataset.stage + ':' + c.querySelectorAll('.deal-card').length);
    return { columnas: cols };
  })()`);
  log("columnas tras drop: " + JSON.stringify(dropResult.columnas));

  log("\n=== B. MODAL + ASSIGNEES ===");
  await ev(c, `document.querySelector('.card-view-btn').click()`); await sleep(900);
  log(JSON.stringify(await ev(c, `(()=>({modal:document.querySelector('#modal-overlay')?.className, asignees:!!document.querySelector('.bencho-assignees'), avatares:document.querySelectorAll('.assignee-avatar-btn').length, equipo:[...(window.BENCHO_TEAM||[])].map(m=>m.name), sel:document.querySelector('.assignee-avatar-btn.is-selected')?.textContent.trim().replace(/\\s+/g,' ').slice(0,24), foco:document.activeElement?.className}))()`), null, 2));
  const swap = await ev(c, `(()=>{const b=[...document.querySelectorAll('.assignee-avatar-btn')].find(x=>!x.classList.contains('is-selected'));b?.click();return document.querySelector('.assignee-avatar-btn.is-selected')?.textContent.trim().replace(/\\s+/g,' ').slice(0,24);})()`);
  log("cambiar responsable -> " + JSON.stringify(swap));
  await ev(c, `document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(400);
  log("modal cerrada con Esc: " + JSON.stringify(await ev(c, `document.querySelector('#modal-overlay')?.getAttribute('aria-hidden')`)));

  log("\n=== C. PULL TO REFRESH (COARSE / TECLADO) ===");
  const pb = await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height};})()`);
  // Verificar que en desktop con mouse permanece inerte (Decisión C)
  await mouse(c, "mousePressed", pb.x + pb.w / 2, pb.y + 8);
  for (let i = 1; i <= 7; i++) { await mouse(c, "mouseMoved", pb.x + pb.w / 2, pb.y + 8 + i * 14, { buttons: 1 }); await sleep(40); }
  const mousePull = await ev(c, `document.querySelector('.bencho-ptr-indicator')?.className`);
  await mouse(c, "mouseReleased", pb.x + pb.w / 2, pb.y + 106);
  log("desktop con mouse inerte: " + (mousePull === "bencho-ptr-indicator"));
  // Verificar ruta de interacción de refresco
  await ev(c, `document.querySelector('#pipeline').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))`);
  await sleep(200);
  log("refrescando por teclado: " + JSON.stringify(await ev(c, `document.querySelector('.bencho-ptr-indicator')?.className`)));
  await sleep(950);
  log("reposo tras refresh: " + JSON.stringify(await ev(c, `document.querySelector('.bencho-ptr-indicator')?.className`)));

  log("\n=== D. TEMA ===");
  log(JSON.stringify(await ev(c, `(async()=>{const b=document.querySelector('.theme-toggle-btn');b.click();await new Promise(r=>setTimeout(r,400));const a={theme:document.documentElement.dataset.theme,bg:getComputedStyle(document.body).backgroundColor};b.click();await new Promise(r=>setTimeout(r,400));return{tras1Click:a,tras2:document.documentElement.dataset.theme,persist:localStorage.getItem('mefisto-theme')};})()`)));

  log("\n=== E. A11Y / OVERFLOW ===");
  log(JSON.stringify(await ev(c, `(()=>({imgSinAlt:[...document.querySelectorAll('img')].filter(i=>!i.hasAttribute('alt')).length,btnSinNombre:[...document.querySelectorAll('button')].filter(b=>!b.textContent.trim()&&!b.getAttribute('aria-label')).length,overflow1440:document.documentElement.scrollWidth>window.innerWidth+1,landmarks:document.querySelectorAll('header,main,footer,nav').length}))()`)));
  await c.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await sleep(1000);
  log("390px: " + JSON.stringify(await ev(c, `({scrollW:document.documentElement.scrollWidth,winW:window.innerWidth,overflow:document.documentElement.scrollWidth>window.innerWidth+1,colsVisibles:[...document.querySelectorAll('.kanban-col')].length,navDockVisible:getComputedStyle(document.querySelector('.site-header .nav-links')).position==='fixed'})`)));
  await c.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }); await sleep(600);

  const fps = await ev(c, `new Promise(r=>{let n=0;const t0=performance.now();(function f(){n++;if(performance.now()-t0<1500)requestAnimationFrame(f);else r(Math.round(n/1.5));})();})`);
  log("\n=== F. FPS REPOSO === " + fps);
  const shot = await c.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
  try {
    (await import("node:fs")).writeFileSync("C:\\Users\\joata\\AppData\\Local\\Temp\\opencode\\mefisto-final.png", Buffer.from(shot.data, "base64"));
  } catch (_) {}
  log("\n=== ERRORES ===\n" + (errs().length ? [...new Set(errs())].join("\n") : "sin errores"));
  process.exit(0);
})().catch((e) => { console.error("FALLO:", e.message); process.exit(1); });
