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
const ind = (c) => ev(c, `(()=>{const i=document.querySelector('.bencho-ptr-indicator');return {estado:i.className.replace('bencho-ptr-indicator','').trim()||'reposo', h:i.style.height||'-', txt:i.querySelector('.ptr-text').textContent};})()`);
const topTo = async (c) => ev(c, `(()=>{const s=document.querySelector('#pipeline');const y=s.getBoundingClientRect().top+window.scrollY;
  window.scrollTo({top:Math.max(0,y-3),behavior:'instant'});const r=s.getBoundingClientRect();return Math.round(r.top);})()`);

(async () => {
  const t = await mk("about:blank"); const c = await conn(t.webSocketDebuggerUrl);
  await c.send("Runtime.enable"); await c.send("Log.enable"); await c.send("Page.enable");
  await c.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await c.send("Page.navigate", { url: "http://localhost:8130/index.html" }); await sleep(3000);
  const errs = () => c.events.filter((e) => e.method === "Runtime.exceptionThrown" || (e.method === "Log.entryAdded" && e.params.entry.level === "error")).map((e) => e.method === "Runtime.exceptionThrown" ? "EXC: " + (e.params.exceptionDetails.exception?.description || "").split("\n")[0] : "CONSOLE: " + e.params.entry.text);

  log("=== A. SECCION ARRIBA DE LA PANTALLA (uso real) ===");
  log("rect.top tras scroll instantaneo: " + await topTo(c));
  await sleep(400);
  let b = await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width};})()`);
  const PRESS = 100; /* dentro de la banda libre: nav sticky 0..69, cards desde ~216 */
  log("elemento bajo el dedo (y+" + PRESS + "): " + await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2, r.y+${PRESS});return e.tagName+'.'+e.className;})()`));
  log("elemento en y+30 (banda del header, debe rechazar): " + await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2, r.y+30);return e.tagName+'.'+e.className;})()`));

  log("\n-- pull de 30px (no debe armar) --");
  await mouse(c, "mousePressed", b.x + b.w / 2, b.y + PRESS);
  for (let i = 1; i <= 5; i++) { await mouse(c, "mouseMoved", b.x + b.w / 2, b.y + PRESS + i * 6, { buttons: 1 }); await sleep(35); }
  log("   " + JSON.stringify(await ind(c)));
  await mouse(c, "mouseReleased", b.x + b.w / 2, b.y + PRESS + 30); await sleep(600);
  log("   tras soltar: " + JSON.stringify(await ind(c)));

  log("\n-- pull de 80px (debe armar y refrescar) --");
  await topTo(c); await sleep(300);
  b = await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width};})()`);
  await mouse(c, "mousePressed", b.x + b.w / 2, b.y + PRESS);
  const samples = [];
  for (let i = 1; i <= 12; i++) { await mouse(c, "mouseMoved", b.x + b.w / 2, b.y + PRESS + i * 7, { buttons: 1 }); await sleep(35); if (i % 4 === 0) samples.push((await ind(c)).h); }
  log("   alturas durante el tirón: " + JSON.stringify(samples));
  log("   estado: " + JSON.stringify(await ind(c)));
  await mouse(c, "mouseReleased", b.x + b.w / 2, b.y + PRESS + 84); await sleep(450);
  log("   tras soltar: " + JSON.stringify(await ind(c)));
  await sleep(1000);
  log("   toasts: " + JSON.stringify(await ev(c, `[...document.querySelectorAll('[class*=toast]')].map(x=>x.textContent.trim()).filter(Boolean).slice(-1)`)));
  log("   reposo final: " + JSON.stringify(await ind(c)));

  log("\n=== B. SECCION ABAJO (no debe armar, la pagina scrollea) ===");
  await ev(c, `window.scrollTo({top:0,behavior:'instant'})`); await sleep(400);
  const b2 = await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();return{x:r.x,y:r.y,w:r.width};})()`);
  await mouse(c, "mousePressed", b2.x + b2.w / 2, b2.y + 30);
  for (let i = 1; i <= 10; i++) { await mouse(c, "mouseMoved", b2.x + b2.w / 2, b2.y + 30 + i * 9, { buttons: 1 }); await sleep(30); }
  log("   " + JSON.stringify(await ind(c)) + "  (rect.top=" + Math.round(b2.y) + ", fuera de la zona)");
  await mouse(c, "mouseReleased", b2.x + b2.w / 2, b2.y + 120); await sleep(400);

  log("\n=== C. DRAG DE CARD SIGUE VIVO ===");
  const before = await ev(c, `[...document.querySelectorAll('.kanban-col')].map(c=>c.dataset.stage+':'+c.querySelectorAll('.deal-card').length).join(' ')`);
  await ev(c, `(()=>{const c=document.querySelector('.deal-card');const dt=new DataTransfer();c.dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:dt}));
    const col=[...document.querySelectorAll('.kanban-col')].find(x=>x.dataset.stage==='ganados');col.dispatchEvent(new DragEvent('dragover',{bubbles:true,dataTransfer:dt}));col.dispatchEvent(new DragEvent('drop',{bubbles:true,dataTransfer:dt}));})()`);
  await sleep(400);
  const after = await ev(c, `[...document.querySelectorAll('.kanban-col')].map(c=>c.dataset.stage+':'+c.querySelectorAll('.deal-card').length).join(' ')`);
  log("   " + before + "  ->  " + after + "   ok=" + (before !== after));
  log("   PTR cerrado: " + JSON.stringify(await ind(c)));

  log("\n=== D. TECLADO ===");
  await ev(c, `document.querySelector('#pipeline').focus();document.querySelector('#pipeline').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))`);
  await sleep(400);
  log("   tras Enter: " + JSON.stringify(await ind(c)));
  await sleep(1400);
  log("   reposo: " + JSON.stringify(await ind(c)));

  log("\n=== E. FPS / ERRORES ===");
  log("fps: " + await ev(c, `new Promise(r=>{let n=0;const t0=performance.now();(function f(){n++;if(performance.now()-t0<1500)requestAnimationFrame(f);else r(Math.round(n/1.5));})();})`));
  log("errores: " + (errs().length ? [...new Set(errs())].filter(e=>!/404|favicon/i.test(e)).join(" | ") || "solo 404 de favicon" : "ninguno"));
  process.exit(0);
})().catch((e) => { console.error("FALLO:", e.message); process.exit(1); });
