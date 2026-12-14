import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  ProductSchema,
  CrmDatabaseBackupSchema,
} from '../types/schemas';
import {
  INITIAL_PRODUCTS,
  INITIAL_TENANTS,
  INITIAL_USERS,
  INITIAL_ACCOUNTS,
  INITIAL_CONTACTS,
  INITIAL_STAGES,
  INITIAL_DEALS,
  INITIAL_INTERACTIONS,
  INITIAL_TASKS,
} from '../services/mockData';
import {
  convertBimonetaryPrice,
  fetchBnaOfficialDollar,
  generateDeterministicQuoteNumber,
} from '../services/dolarBnaService';

describe('Catálogo Bimonetario — ProductSchema y Backup', () => {
  it('valida todos los productos iniciales contra ProductSchema', () => {
    expect(INITIAL_PRODUCTS.length).toBeGreaterThanOrEqual(7);
    for (const product of INITIAL_PRODUCTS) {
      const parsed = ProductSchema.safeParse(product);
      expect(parsed.success, `Producto inválido: ${product.id}`).toBe(true);
    }
  });

  it('rechaza productos con precio negativo o alícuota de IVA inválida', () => {
    const negativePrice = ProductSchema.safeParse({
      id: 'prd_bad_1',
      tenantId: 'ten_apex_logistics',
      sku: 'BAD-01',
      name: 'Producto inválido',
      category: 'Software',
      unit: 'Unidad',
      price: -100,
      currency: 'USD',
      ivaRate: 21,
      active: true,
    });
    expect(negativePrice.success).toBe(false);

    const invalidIva = ProductSchema.safeParse({
      id: 'prd_bad_2',
      tenantId: 'ten_apex_logistics',
      sku: 'BAD-02',
      name: 'IVA inválido',
      category: 'Software',
      unit: 'Unidad',
      price: 500,
      currency: 'ARS',
      ivaRate: 27,
      active: true,
    });
    expect(invalidIva.success).toBe(false);
  });

  it('acepta respaldos JSON con productos y mantiene compatibilidad con respaldos anteriores sin productos', () => {
    const basePayload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      activeTenantId: INITIAL_TENANTS[0].id,
      activeUserId: INITIAL_USERS[0].id,
      tenants: INITIAL_TENANTS,
      users: INITIAL_USERS,
      accounts: INITIAL_ACCOUNTS,
      contacts: INITIAL_CONTACTS,
      stages: INITIAL_STAGES,
      deals: INITIAL_DEALS,
      interactions: INITIAL_INTERACTIONS,
      tasks: INITIAL_TASKS,
      playbooks: [],
      templates: [],
    };

    expect(CrmDatabaseBackupSchema.safeParse(basePayload).success).toBe(true);
    expect(
      CrmDatabaseBackupSchema.safeParse({ ...basePayload, products: INITIAL_PRODUCTS }).success
    ).toBe(true);
  });
});

describe('Conversión Bimonetaria ARS <-> USD y Numeración de Presupuestos', () => {
  it('convierte correctamente USD -> ARS y ARS -> USD con Dólar BNA', () => {
    expect(convertBimonetaryPrice(1000, 'USD', 'ARS', 1650)).toBe(1650000);
    expect(convertBimonetaryPrice(1650000, 'ARS', 'USD', 1650)).toBe(1000);
    expect(convertBimonetaryPrice(4200, 'USD', 'USD', 1650)).toBe(4200);
    expect(convertBimonetaryPrice(980000, 'ARS', 'ARS', 1650)).toBe(980000);
  });

  it('genera números de presupuesto determinísticos no nulos (nunca P-0000)', () => {
    const q1 = generateDeterministicQuoteNumber('del_ferreteria_erp', 2026);
    const q2 = generateDeterministicQuoteNumber('del_ferreteria_erp', 2026);
    expect(q1).toBe(q2);
    expect(q1).toMatch(/^P-2026-[1-9]\d{3}$/);
    expect(q1).not.toContain('0000');
  });
});

describe('Resiliencia de dolarBnaService ante respuestas no-JSON (HTML SPA fallback)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ignora respuestas HTML 200 OK de /api/dolar-bna y recurre a DolarApi JSON', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url === '/api/dolar-bna') {
        return new Response('<!doctype html><html><body>SPA Fallback</body></html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }
      if (url.includes('dolarapi.com')) {
        return new Response(
          JSON.stringify({
            compra: 1590,
            venta: 1640,
            fechaActualizacion: '2026-10-05T15:00:00Z',
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
          }
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const quote = await fetchBnaOfficialDollar(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(quote.source).toBe('dolarapi');
    expect(quote.compra).toBe(1590);
    expect(quote.venta).toBe(1640);
  });

  it('devuelve caché local si todos los orígenes devuelven HTML o fallan', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html><body>Error</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })
    );

    const quote = await fetchBnaOfficialDollar(false);
    expect(quote.venta).toBeGreaterThan(0);
    expect(quote.compra).toBeGreaterThan(0);
  });
});
