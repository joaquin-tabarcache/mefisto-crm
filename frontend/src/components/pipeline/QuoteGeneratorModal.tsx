import React, { useMemo, useState } from 'react';
import { Deal, Account, Contact, User } from '../../types/crm';
import { formatCurrency } from '../../lib/utils';
import {
  convertBimonetaryPrice,
  generateDeterministicQuoteNumber,
  getCachedBnaQuote,
} from '../../services/dolarBnaService';
export { generateDeterministicQuoteNumber };
import { useCrmStore } from '../../store/crmStore';
import { Modal } from '../common/Modal';
import { toast } from '../ui/sonner';
import { Printer, MessageCircle, Plus, Trash2, FileText, X, Package } from 'lucide-react';

interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

interface QuoteGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  deal: Deal;
  account?: Account;
  contact?: Contact;
  rep?: User;
  tenantName: string;
}

export const QuoteGeneratorModal: React.FC<QuoteGeneratorModalProps> = ({
  open,
  onClose,
  deal,
  account,
  contact,
  rep,
  tenantName,
}) => {
  const products = useCrmStore((s) => s.products);
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const bnaQuote = getCachedBnaQuote();
  const bnaSellRate = bnaQuote.venta;

  const [currency, setCurrency] = useState<'USD' | 'ARS'>(deal.currency || 'USD');
  const [ivaRate, setIvaRate] = useState<21 | 10.5 | 0>(21);
  const [validityDays, setValidityDays] = useState<number>(15);
  const [paymentTerms, setPaymentTerms] = useState<string>(
    '50% anticipo, 50% contra entrega (Transferencia / Echeq a 30 días)'
  );
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');
  const [items, setItems] = useState<QuoteItem[]>([
    {
      id: 'item-1',
      description: deal.title,
      quantity: 1,
      unitPrice: deal.value,
    },
  ]);

  const subtotal = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
  const ivaAmount = Math.round(subtotal * (ivaRate / 100));
  const totalAmount = subtotal + ivaAmount;

  const quoteNumber = useMemo(() => generateDeterministicQuoteNumber(deal.id), [deal.id]);
  const todayFormatted = new Date().toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleCurrencyChange = (nextCurrency: 'USD' | 'ARS') => {
    if (nextCurrency === currency) return;
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        unitPrice: convertBimonetaryPrice(item.unitPrice, currency, nextCurrency, bnaSellRate),
      }))
    );
    setCurrency(nextCurrency);
    toast.success(`Presupuesto convertido a ${nextCurrency} (BNA $ ${bnaSellRate.toLocaleString('es-AR')})`);
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length}`,
        description: 'Servicio de implementación y soporte técnico',
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const handleAddFromCatalog = () => {
    const product = activeProducts.find((p) => p.id === selectedCatalogId);
    if (!product) return;

    const convertedPrice = convertBimonetaryPrice(
      product.price,
      product.currency,
      currency,
      bnaSellRate
    );

    setItems((prev) => [
      ...prev,
      {
        id: `cat-${product.id}-${Date.now()}`,
        description: `[${product.sku}] ${product.name} (${product.unit})`,
        quantity: 1,
        unitPrice: convertedPrice,
      },
    ]);
    setSelectedCatalogId('');
    toast.success(`"${product.name}" sumado al presupuesto`, {
      description:
        product.currency !== currency
          ? `Convertido de ${product.currency} a ${currency} según Dólar BNA ($ ${bnaSellRate.toLocaleString('es-AR')}).`
          : undefined,
    });
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleUpdateItem = (id: string, field: keyof QuoteItem, val: string | number) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: val } : item))
    );
  };

  const handlePrintPdf = () => {
    const printWindow = window.open('', '_blank', 'width=860,height=920');
    if (!printWindow) {
      toast.error('Habilitá las ventanas emergentes para descargar el presupuesto en PDF');
      return;
    }

    const rowsHtml = items
      .map(
        (it) => `
        <tr>
          <td style="padding: 10px 12px; border-bottom: 1px solid #d4cfc0;">${it.description}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #d4cfc0; text-align: right;">${it.quantity}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #d4cfc0; text-align: right;">${formatCurrency(it.unitPrice, currency)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #d4cfc0; text-align: right; font-weight: 700;">${formatCurrency(it.quantity * it.unitPrice, currency)}</td>
        </tr>`
      )
      .join('');

    printWindow.document.write(`
      <!doctype html>
      <html lang="es-AR">
        <head>
          <meta charset="utf-8" />
          <title>Presupuesto ${quoteNumber} - ${account?.name || deal.title}</title>
          <style>
            body { font-family: 'Inter', system-ui, sans-serif; color: #111318; margin: 40px; line-height: 1.5; }
            .header { display: flex; justify-content: space-between; border-bottom: 3px solid #1D2CE0; padding-bottom: 16px; margin-bottom: 24px; }
            .brand { font-size: 22px; font-weight: 800; color: #1D2CE0; }
            .meta { text-align: right; font-size: 13px; color: #4A4D55; }
            .box { background: #F4F2EB; border: 1px solid #D4CFC0; border-radius: 6px; padding: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 24px; font-variant-numeric: tabular-nums; }
            th { background: #EAE6DA; text-align: left; padding: 10px 12px; border-bottom: 2px solid #D4CFC0; }
            .totals { margin-left: auto; width: 280px; font-size: 14px; font-variant-numeric: tabular-nums; }
            .totals-row { display: flex; justify-content: space-between; padding: 6px 0; }
            .totals-final { font-size: 18px; font-weight: 800; color: #1D2CE0; border-top: 2px solid #111318; padding-top: 8px; margin-top: 6px; }
            .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #D4CFC0; font-size: 12px; color: #4A4D55; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">${tenantName}</div>
              <div style="font-size: 13px; color: #4A4D55;">Presupuesto Comercial Oficial</div>
            </div>
            <div class="meta">
              <div><strong>Presupuesto Nº:</strong> ${quoteNumber}</div>
              <div><strong>Fecha:</strong> ${todayFormatted}</div>
              <div><strong>Validez:</strong> ${validityDays} días corridos</div>
              <div><strong>Tipo de cambio ref. BNA:</strong> $ ${bnaSellRate.toLocaleString('es-AR')}</div>
            </div>
          </div>

          <div class="box">
            <div>
              <div><strong>Cliente / Empresa:</strong> ${account?.name || 'A confirmar'}</div>
              <div><strong>CUIT:</strong> ${account?.cuit || '30-71148923-9'}</div>
              <div><strong>Condición IVA:</strong> Responsable Inscripto</div>
            </div>
            <div>
              <div><strong>Atención:</strong> ${contact?.name || 'Dirección Comercial'}</div>
              <div><strong>Referencia:</strong> ${deal.title}</div>
              <div><strong>Ejecutivo comercial:</strong> ${rep?.name || 'Equipo de Ventas'}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th style="text-align: right;">Cant.</th>
                <th style="text-align: right;">Precio unit.</th>
                <th style="text-align: right;">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="totals">
            <div class="totals-row">
              <span>Subtotal neto:</span>
              <strong>${formatCurrency(subtotal, currency)}</strong>
            </div>
            <div class="totals-row">
              <span>IVA (${ivaRate}%):</span>
              <strong>${formatCurrency(ivaAmount, currency)}</strong>
            </div>
            <div class="totals-row totals-final">
              <span>Total cotizado (${currency}):</span>
              <span>${formatCurrency(totalAmount, currency)}</span>
            </div>
          </div>

          <div class="footer">
            <p><strong>Condiciones de pago:</strong> ${paymentTerms}</p>
            <p>Documento generado desde Mefisto CRM · Valores expresados en ${currency} (ref. Dólar Oficial BNA Venta: $ ${bnaSellRate.toLocaleString('es-AR')}).</p>
          </div>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    toast.success('Presupuesto listo para guardar como PDF');
  };

  const handleShareWhatsApp = () => {
    const cleanPhone = (contact?.phone || '').replace(/[^0-9]/g, '');
    const text = `Hola ${contact?.name?.split(' ')[0] || ''}, te comparto el resumen del presupuesto *${quoteNumber}* de *${tenantName}* por *${deal.title}* (${currency}):\n\n• Subtotal: ${formatCurrency(subtotal, currency)}\n• IVA (${ivaRate}%): ${formatCurrency(ivaAmount, currency)}\n• *Total final: ${formatCurrency(totalAmount, currency)}*\n• Ref. Dólar BNA: $ ${bnaSellRate.toLocaleString('es-AR')}\n• Condición de pago: ${paymentTerms}\n• Validez de la oferta: ${validityDays} días.\n\n¿Te queda bien si lo revisamos hoy?`;
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="quote-modal-title"
      maxWidthClass="max-w-3xl"
      panelClassName="p-6 max-h-[92vh] overflow-y-auto"
    >
      <div className="flex items-start justify-between border-b border-[var(--line)] pb-4 gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-md bg-[var(--blue)]/10 text-[var(--blue)] shrink-0">
            <FileText size={18} />
          </div>
          <div>
            <h2 id="quote-modal-title" className="text-lg font-bold text-[var(--ink)]">
              Generar presupuesto comercial ({quoteNumber})
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Cotización bimonetaria para {account?.name || deal.title} · Dólar BNA Venta: $ {bnaSellRate.toLocaleString('es-AR')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar generador de presupuesto"
          className="p-1.5 rounded text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="space-y-4 my-4 text-xs">
        {/* Currency Toggle & Catalog Picker Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-md bg-[var(--paper)] border border-[var(--line)] items-end min-w-0">
          <div className="md:col-span-4 min-w-0">
            <span className="block font-semibold text-[var(--ink)] mb-1">
              Moneda del presupuesto
            </span>
            <div className="inline-flex w-full rounded-md border border-[var(--line)] bg-[var(--card)] p-0.5">
              {(['USD', 'ARS'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => handleCurrencyChange(curr)}
                  aria-pressed={currency === curr}
                  className={`flex-1 py-1.5 rounded text-xs font-semibold transition cursor-pointer ${
                    currency === curr
                      ? 'bg-[var(--blue)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {curr === 'USD' ? 'US$ Dólares' : '$ Pesos (ARS)'}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-8 min-w-0">
            <label htmlFor="quote-catalog-picker" className="flex items-center gap-1.5 font-semibold text-[var(--ink)] mb-1">
              <Package size={13} className="text-[var(--blue)] shrink-0" />
              <span className="truncate">Sumar desde catálogo bimonetario (conversión automática BNA)</span>
            </label>
            <div className="flex items-center gap-2 min-w-0">
              <select
                id="quote-catalog-picker"
                value={selectedCatalogId}
                onChange={(e) => setSelectedCatalogId(e.target.value)}
                className="flex-1 min-w-0 w-full truncate bg-[var(--card)] border border-[var(--line)] rounded-md px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              >
                <option value="">Elegí un producto o servicio del catálogo...</option>
                {activeProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.sku}] {p.name} — {formatCurrency(p.price, p.currency)} ({p.currency})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddFromCatalog}
                disabled={!selectedCatalogId}
                className="px-3 py-1.5 rounded-md bg-[var(--ink)] text-[var(--paper)] font-semibold text-xs hover:opacity-90 disabled:opacity-40 transition cursor-pointer shrink-0"
              >
                + Agregar
              </button>
            </div>
          </div>
        </div>

        {/* Items Table with Clear Column Headers */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--ink)]">Detalle de conceptos a cotizar</span>
            <button
              type="button"
              onClick={handleAddItem}
              className="inline-flex items-center gap-1 text-[var(--blue)] hover:underline font-semibold cursor-pointer"
            >
              <Plus size={13} /> Sumar renglón libre
            </button>
          </div>

          {/* Column Headers */}
          <div className="hidden sm:grid grid-cols-12 gap-2 px-2.5 py-1.5 rounded-md bg-[var(--subtle)] border border-[var(--line)] text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            <span className="col-span-5">Concepto</span>
            <span className="col-span-2 text-right">Cant.</span>
            <span className="col-span-2 text-right">Precio unit.</span>
            <span className="col-span-2 text-right">Subtotal</span>
            <span className="col-span-1 text-center">Acc.</span>
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
            {items.map((item) => {
              const rowSubtotal = item.quantity * item.unitPrice;
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-12 gap-2 items-center bg-[var(--paper)] p-2 rounded-md border border-[var(--line)]"
                >
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => handleUpdateItem(item.id, 'description', e.target.value)}
                    aria-label="Concepto"
                    placeholder="Descripción del servicio o producto"
                    className="col-span-12 sm:col-span-5 bg-[var(--card)] border border-[var(--line)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => handleUpdateItem(item.id, 'quantity', Math.max(1, Number(e.target.value) || 1))}
                    aria-label="Cantidad"
                    className="col-span-3 sm:col-span-2 bg-[var(--card)] border border-[var(--line)] rounded px-2 py-1.5 text-xs text-right text-[var(--ink)] tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={item.unitPrice}
                    onChange={(e) => handleUpdateItem(item.id, 'unitPrice', Math.max(0, Number(e.target.value) || 0))}
                    aria-label="Precio unitario"
                    className="col-span-4 sm:col-span-2 bg-[var(--card)] border border-[var(--line)] rounded px-2 py-1.5 text-xs text-right text-[var(--ink)] tabular-nums"
                  />
                  <div className="col-span-4 sm:col-span-2 text-right font-semibold text-[var(--ink)] tabular-nums px-1 truncate">
                    {formatCurrency(rowSubtotal, currency)}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(item.id)}
                    disabled={items.length <= 1}
                    aria-label="Quitar renglón"
                    className="col-span-1 flex justify-center text-[var(--muted)] hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tax & Terms Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label htmlFor="quote-iva" className="block font-semibold text-[var(--ink)] mb-1">
              Alícuota de IVA (ARCA)
            </label>
            <select
              id="quote-iva"
              value={ivaRate}
              onChange={(e) => setIvaRate(Number(e.target.value) as 21 | 10.5 | 0)}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)]"
            >
              <option value={21}>IVA General (21%)</option>
              <option value={10.5}>IVA Reducido (10,5%)</option>
              <option value={0}>Exento / Exportación (0%)</option>
            </select>
          </div>

          <div>
            <label htmlFor="quote-validity" className="block font-semibold text-[var(--ink)] mb-1">
              Validez de la oferta (días)
            </label>
            <input
              id="quote-validity"
              type="number"
              min={1}
              max={90}
              value={validityDays}
              onChange={(e) => setValidityDays(Number(e.target.value) || 15)}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="quote-terms" className="block font-semibold text-[var(--ink)] mb-1">
              Condición de pago
            </label>
            <input
              id="quote-terms"
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)]"
            />
          </div>
        </div>

        {/* Totals Summary Box */}
        <div className="ledger-strip p-4 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 tabular-nums">
          <div className="space-y-0.5">
            <div className="text-[var(--muted)]">
              Subtotal neto: <strong className="text-[var(--ink)]">{formatCurrency(subtotal, currency)}</strong>
            </div>
            <div className="text-[var(--muted)]">
              IVA ({ivaRate}%): <strong className="text-[var(--ink)]">{formatCurrency(ivaAmount, currency)}</strong>
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              Equivalente {currency === 'USD' ? 'ARS' : 'USD'}:{' '}
              <strong className="text-[var(--ink)]">
                {formatCurrency(
                  convertBimonetaryPrice(totalAmount, currency, currency === 'USD' ? 'ARS' : 'USD', bnaSellRate),
                  currency === 'USD' ? 'ARS' : 'USD'
                )}
              </strong>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-[var(--muted)] block">Total final cotizado ({currency})</span>
            <span className="font-display text-2xl font-bold text-[var(--blue)]">
              {formatCurrency(totalAmount, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 border border-[var(--line)] rounded-md text-xs font-medium text-[var(--ink)] hover:bg-[var(--subtle)] cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold btn-whatsapp cursor-pointer"
        >
          <MessageCircle size={14} />
          <span>Enviar resumen por WhatsApp</span>
        </button>
        <button
          type="button"
          onClick={handlePrintPdf}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold cursor-pointer"
        >
          <Printer size={14} />
          <span>Imprimir / Guardar PDF</span>
        </button>
      </div>
    </Modal>
  );
};
