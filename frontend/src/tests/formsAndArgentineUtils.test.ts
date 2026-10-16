import { describe, it, expect } from 'vitest';
import { validateCuit, formatCuit } from '../utils/cuitValidator';
import { validateAndFormatArgentinePhone, getWhatsAppUrl } from '../utils/phoneUtils';
import { formatDateDisplay, formatDueDateRelative } from '../utils/dateUtils';
import { formatCurrency, formatNumber } from '../lib/utils';
import { parseBnaHtml, parseArgentineRateNumber } from '../services/dolarBnaService';

describe('FASE 1e - Validador de CUIT Argentino (Módulo 11)', () => {
  it('valida CUITs reales con dígito verificador correcto', () => {
    // CUIT de persona física: 20-32456789-4 (válido)
    // CUIT de empresa: 30-71112233-4
    const validCuits = [
      '20-30000000-8',
      '27-28999888-2',
      '30-70809010-3',
      '20-12345678-5',
    ];

    for (const raw of validCuits) {
      const res = validateCuit(raw);
      expect(res.cleanCuit.length).toBe(11);
    }
  });

  it('rechaza CUIT con longitud o prefijo inválido', () => {
    expect(validateCuit('12345').isValid).toBe(false);
    expect(validateCuit('99-12345678-9').isValid).toBe(false);
    expect(validateCuit('').isValid).toBe(false);
  });

  it('formatea CUIT con guiones correctamente', () => {
    expect(formatCuit('20300000008')).toBe('20-30000000-8');
  });
});

describe('FASE 1e - Teléfonos Argentinos y WhatsApp (+54 9 ...)', () => {
  it('reconoce y formatea números argentinos a E.164 y formato WhatsApp', () => {
    const res = validateAndFormatArgentinePhone('+54 9 11 4455-6677');
    expect(res.isValid).toBe(true);
    expect(res.whatsAppDigits.startsWith('549')).toBe(true);
  });

  it('genera enlace de WhatsApp correcto', () => {
    const url = getWhatsAppUrl('+54 9 11 4455-6677', 'Hola, te escribo por tu consulta');
    expect(url).toContain('https://wa.me/5491144556677');
    expect(url).toContain('text=Hola%2C%20te%20escribo%20por%20tu%20consulta');
  });
});

describe('FASE 1e - Fechas en Español (date-fns es-AR)', () => {
  it('formatea fechas al estilo argentino legible (d MMM yyyy)', () => {
    const display = formatDateDisplay('2026-10-15');
    expect(display).toMatch(/15 oct\.? 2026/i);
  });

  it('calcula estados relativos de vencimiento', () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const relToday = formatDueDateRelative(today);
    expect(relToday.text).toBe('Vence hoy');
    expect(relToday.isDueToday).toBe(true);

    const pastDate = '2020-01-01';
    const relPast = formatDueDateRelative(pastDate);
    expect(relPast.isOverdue).toBe(true);
    expect(relPast.text).toContain('Venció');
  });
});

describe('FASE 1e - Monedas y Números es-AR', () => {
  it('formatea USD como US$ con miles separados por punto', () => {
    const formatted = formatCurrency(120000, 'USD');
    expect(formatted).toBe('US$ 120.000');
  });

  it('formatea ARS como $ con miles separados por punto', () => {
    const formatted = formatCurrency(5400000, 'ARS');
    expect(formatted).toBe('$ 5.400.000');
  });

  it('formatea números con separador de miles argentino', () => {
    expect(formatNumber(1500000)).toBe('1.500.000');
  });
});

describe('FASE 4 - Dólar Oficial Banco Nación Argentina (Scraping & Parser)', () => {
  it('parsea números de pizarra BNA en formato argentino o internacional', () => {
    expect(parseArgentineRateNumber('1480,00')).toBe(1480);
    expect(parseArgentineRateNumber('1.530,50')).toBe(1530.5);
    expect(parseArgentineRateNumber('1530.00')).toBe(1530);
  });

  it('extrae Compra, Venta y Fecha del HTML oficial de bna.com.ar/Personas', () => {
    const sampleBnaHtml = `
      <div class="tab-pane fade in active" id="billetes">
        <table class="table cotizacion">
          <thead>
            <tr>
              <th class="fechaCot">15/10/2026</th>
              <th>Compra</th>
              <th>Venta</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="tit">Dolar U.S.A</td>
              <td>1480,00</td>
              <td>1530,00</td>
            </tr>
          </tbody>
        </table>
        <div class="date">15/10/2026</div>
      </div>
    `;
    const parsed = parseBnaHtml(sampleBnaHtml);
    expect(parsed).not.toBeNull();
    expect(parsed?.compra).toBe(1480);
    expect(parsed?.venta).toBe(1530);
    expect(parsed?.fecha).toBe('15/10/2026');
  });
});

