const CDP = "http://127.0.0.1:9222";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function mk(u) { return (await fetch(`${CDP}/json/new?${encodeURIComponent(u)}`, { method: "PUT" })).json(); }
function conn(url) { return new Promise((resolve, reject) => { const ws = new WebSocket(url); let id = 0; const p = new Map();
  ws.onmessage = (m) => { const x = JSON.parse(m.data); if (x.id && p.has(x.id)) { const q = p.get(x.id); p.delete(x.id); x.error ? q.rej(new Error(JSON.stringify(x.error))) : q.res(x.result); } };
  ws.onerror = reject; ws.onopen = () => resolve({ send(method, params = {}) { const mid = ++id; return new Promise((res, rej) => { p.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); }); } }); }); }
async function ev(c, e) { const r = await c.send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return "EXC " + (r.exceptionDetails.text || ""); return r.result.value; }
const mouse = (c, type, x, y, extra = {}) => c.send("Input.dispatchMouseEvent", { type, x: Math.round(x), y: Math.round(y), button: "left", clickCount: 1, buttons: type === "mouseReleased" ? 0 : 1, ...extra });

(async () => {
  const t = await mk("about:blank"); const c = await conn(t.webSocketDebuggerUrl);
  await c.send("Runtime.enable"); await c.send("Page.enable");
  await c.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await c.send("Page.navigate", { url: "http://localhost:8130/index.html" }); await sleep(3000);
  await ev(c, `(()=>{const s=document.querySelector('#pipeline');const y=s.getBoundingClientRect().top+window.scrollY;window.scrollTo({top:Math.max(0,y-3),behavior:'instant'});})()`);
  await sleep(500);

  await ev(c, `(()=>{ window.__log=[]; const s=document.querySelector('#pipeline'); const ind=document.querySelector('.bencho-ptr-indicator');
    const mark = (tp) => (e) => window.__log.push(tp+' y='+Math.round(e.clientY||0)+' h='+(ind.style.height||'-')+' tgt='+(e.target.tagName||'?')+'.'+String(e.target.className||'').slice(0,16));
    ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'].forEach(tp=>s.addEventListener(tp, mark(tp), true));
    window.__estado = () => { const i=document.querySelector('.bencho-ptr-indicator'); return i.style.height+'/'+i.className.replace('bencho-ptr-indicator','').trim(); };
    return 1;})()`);

  const b = await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();return{x:r.x,y:Math.round(r.y),w:r.width};})()`);
  const X = b.x + b.w / 2;

  console.log("### PULL 1 (30px) ###");
  await ev(c, "window.__log=[]");
  await mouse(c, "mousePressed", X, b.y + 100);
  for (let i = 1; i <= 5; i++) { await mouse(c, "mouseMoved", X, b.y + 100 + i * 6, { buttons: 1 }); await sleep(35); }
  await mouse(c, "mouseReleased", X, b.y + 130);
  await sleep(700);
  console.log((await ev(c, "window.__log")).join("\n"));

  console.log("\n### PULL 2 (84px) ###");
  await ev(c, "window.__log=[]");
  console.log("estado antes: " + await ev(c, "window.__estado()"));
  console.log("rect.top: " + await ev(c, "Math.round(document.querySelector('#pipeline').getBoundingClientRect().top)"));
  console.log("elemento en y+100: " + await ev(c, `(()=>{const r=document.querySelector('#pipeline').getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2, r.y+100);return e.tagName+'.'+e.className;})()`));
  await mouse(c, "mousePressed", X, b.y + 100);
  for (let i = 1; i <= 12; i++) { await mouse(c, "mouseMoved", X, b.y + 100 + i * 7, { buttons: 1 }); await sleep(35); }
  await mouse(c, "mouseReleased", X, b.y + 184);
  await sleep(700);
  console.log((await ev(c, "window.__log")).join("\n"));
  console.log("estado final: " + await ev(c, "window.__estado()"));
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
