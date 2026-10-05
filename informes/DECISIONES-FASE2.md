DECISIONES DEL DUEÑO — Fase 1 → Fase 2
=======================================
Fecha: 2026-10-04 · Run run_2bc05c0332cc · coordinator: opencode

D1. SONIDO BENCHO EN DRAG & DROP
   Decisión: ELIMINAR COMPLETO.
   Se borra BenchoSoundFX de motion.js, se borra bencho-perk.wav del repo, y se saca
   el botón de mute del header. No queda replacement.

D2. RPO / PITR
   Decisión del dueño: "elegilo vos, pero no me hagas pagar nada todavía".
   Decisión del coordinador: RPO 24h con plan Supabase Pro de $25 (backup diario,
   7 días de retención) + backup propio diario con pg_dump a Cloudflare R2 (~$0-1/mes).
   NO se contratan los $100/mes de PITR hasta que haya un cliente pagando.
   Cuando exista, se revisa: el add-on de PITR es la primera decisión de la Fase 3.

D3. HORIZONTE REAL
   Decisión: 5 a 50 clientes en 6 meses. NO 100-300 tenants.
   Consecuencia: la volumetría del informe 01 (dimensionada para 100-300 tenants /
   3000 usuarios) queda sobredimensionada 10x y hay que corregirla.
   Proveedor: se mantiene Supabase Pro de $25/mes. Razones: el pooler transaccional y
   la auth con RLS ya resueltos valen mas que los $10/mes que ahorraria Neon, que
   obligaria a construir y mantener el servicio de auth a mano (3-4 semanas de
   engenharia senior). Con 5-50 tenants, $25 es margen de sobra.

D4. SOC2 / ISO 27001
   Decisión: FUERA DEL ROADMAP por ahora.
   Solo Starter y Pro. El plan Enterprise queda como documento comercial sin
   infraestructura detrás. No se promete SOC2 ni uptime SLA en ningún material
   de venta hasta que haya presupuesto para el plan Team de $599/mes.

REGLA PARA TODOS LOS WORKERS DE LA FASE 2
   Ningún material de venta, informe o documento puede afirmar que el sistema tiene
   SOC2, ISO 27001 o un SLA de uptime garantizado. Si aparece, es un bug.
