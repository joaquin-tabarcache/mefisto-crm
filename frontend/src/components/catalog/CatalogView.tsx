import React, { useEffect, useMemo, useState } from 'react';
import { useCrmStore } from '../../store/crmStore';
import type { Product, ProductIvaRate } from '../../types/crm';
import { ES_AR, pluralize } from '../../i18n/es-AR';
import { formatCurrency } from '../../lib/utils';
import {
  convertBimonetaryPrice,
  fetchBnaOfficialDollar,
  getCachedBnaQuote,
  type BnaDollarQuote,
} from '../../services/dolarBnaService';
import { Modal } from '../common/Modal';
import { toast } from '../ui/sonner';
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Check,
  Tag,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';

type DisplayCurrencyMode = 'ORIGINAL' | 'USD' | 'ARS';

interface ProductDraft {
  sku: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  currency: 'USD' | 'ARS';
  ivaRate: ProductIvaRate;
  active: boolean;
  description: string;
}

const DEFAULT_CATEGORIES = [
  'Software y Licencias',
  'Implementación',
  'Hardware y Sensores',
  'Soporte y Abonos',
  'Consultoría',
];

const EMPTY_DRAFT: ProductDraft = {
  sku: '',
  name: '',
  category: 'Software y Licencias',
  unit: 'Unidad',
  price: 1000,
  currency: 'USD',
  ivaRate: 21,
  active: true,
  description: '',
};

export const CatalogView: React.FC = () => {
  const { products, addProduct, saveProduct, deleteProduct } = useCrmStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [displayMode, setDisplayMode] = useState<DisplayCurrencyMode>('ORIGINAL');
  const [bnaQuote, setBnaQuote] = useState<BnaDollarQuote>(() => getCachedBnaQuote());
  const [isRefreshingBna, setIsRefreshingBna] = useState(false);

  // Add / Edit modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [formError, setFormError] = useState<string | null>(null);

  // 2-step inline delete confirmation
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const onBnaUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent<BnaDollarQuote>).detail;
      if (detail && detail.venta > 0) {
        setBnaQuote(detail);
      } else {
        setBnaQuote(getCachedBnaQuote());
      }
    };
    window.addEventListener('mefisto-bna-updated', onBnaUpdate);
    return () => window.removeEventListener('mefisto-bna-updated', onBnaUpdate);
  }, []);

  const handleRefreshBna = async () => {
    setIsRefreshingBna(true);
    try {
      const quote = await fetchBnaOfficialDollar(true);
      setBnaQuote(quote);
      toast.success(`Dólar BNA actualizado: $ ${quote.venta.toLocaleString('es-AR')}`, {
        description: `Compra $ ${quote.compra.toLocaleString('es-AR')} · ${quote.sourceLabel}`,
      });
    } finally {
      setIsRefreshingBna(false);
    }
  };

  const categories = useMemo(() => {
    const set = new Set<string>(products.map((p) => p.category));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es-AR'));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const stats = useMemo(() => {
    const activeCount = products.filter((p) => p.active).length;
    const usdCount = products.filter((p) => p.currency === 'USD').length;
    const arsCount = products.filter((p) => p.currency === 'ARS').length;
    return { activeCount, usdCount, arsCount };
  }, [products]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setDraft({
      ...EMPTY_DRAFT,
      sku: `PRD-${String(products.length + 1).padStart(3, '0')}`,
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setDraft({
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      price: product.price,
      currency: product.currency,
      ivaRate: product.ivaRate,
      active: product.active,
      description: product.description || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSku = draft.sku.trim().toUpperCase();
    const cleanName = draft.name.trim();
    const cleanCategory = draft.category.trim();
    const cleanUnit = draft.unit.trim() || 'Unidad';

    if (cleanSku.length < 2) {
      setFormError('Ingresá un código SKU válido (mínimo 2 caracteres).');
      return;
    }
    if (cleanName.length < 2) {
      setFormError('Ingresá el nombre del producto o servicio.');
      return;
    }
    if (!Number.isFinite(draft.price) || draft.price < 0) {
      setFormError('El precio debe ser un número mayor o igual a 0.');
      return;
    }

    if (editingProduct) {
      await saveProduct({
        ...editingProduct,
        sku: cleanSku,
        name: cleanName,
        category: cleanCategory || 'General',
        unit: cleanUnit,
        price: draft.price,
        currency: draft.currency,
        ivaRate: draft.ivaRate,
        active: draft.active,
        description: draft.description.trim() || undefined,
      });
      toast.success(`Ítem "${cleanName}" actualizado`);
    } else {
      await addProduct({
        sku: cleanSku,
        name: cleanName,
        category: cleanCategory || 'General',
        unit: cleanUnit,
        price: draft.price,
        currency: draft.currency,
        ivaRate: draft.ivaRate,
        active: draft.active,
        description: draft.description.trim() || undefined,
      });
      toast.success(`Ítem "${cleanName}" agregado al catálogo`);
    }

    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleToggleActive = async (product: Product) => {
    await saveProduct({ ...product, active: !product.active });
    toast.success(
      product.active ? `"${product.name}" pausado del catálogo` : `"${product.name}" reactivado`
    );
  };

  const handleConfirmDelete = async (product: Product) => {
    await deleteProduct(product.id);
    setPendingDeleteId(null);
    toast.success(`Ítem "${product.name}" eliminado del catálogo`);
  };

  const bnaRate = bnaQuote.venta;

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            {ES_AR.catalog.title}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">{ES_AR.catalog.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleRefreshBna()}
            disabled={isRefreshingBna}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[var(--line)] bg-[var(--card)] hover:border-[var(--blue)] text-xs font-medium text-[var(--ink)] transition cursor-pointer tabular-nums"
          >
            <RefreshCw size={13} className={isRefreshingBna ? 'animate-spin text-[var(--blue)]' : 'text-[var(--blue)]'} />
            <span>Dólar BNA: $ {bnaRate.toLocaleString('es-AR')}</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-md text-sm font-semibold shadow-xs transition active:scale-98 cursor-pointer"
          >
            <Plus size={16} />
            <span>{ES_AR.catalog.newProduct}</span>
          </button>
        </div>
      </div>

      {/* Ledger summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)] ledger-strip rounded-md mt-5 tabular-nums">
        <div className="p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-semibold block">
            Ítems activos
          </span>
          <strong className="font-display text-xl font-bold text-[var(--ink)] mt-0.5 block">
            {stats.activeCount} / {products.length}
          </strong>
        </div>
        <div className="p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-semibold block">
            Lista en Dólares (USD)
          </span>
          <strong className="font-display text-xl font-bold text-[var(--blue)] mt-0.5 block">
            {pluralize(stats.usdCount, 'ítem')}
          </strong>
        </div>
        <div className="p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-semibold block">
            Lista en Pesos (ARS)
          </span>
          <strong className="font-display text-xl font-bold text-[var(--ink)] mt-0.5 block">
            {pluralize(stats.arsCount, 'ítem')}
          </strong>
        </div>
        <div className="p-3.5">
          <span className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-semibold block">
            Conversión oficial (BNA Venta)
          </span>
          <strong className="font-display text-xl font-bold text-[var(--ink)] mt-0.5 block">
            1 USD = $ {bnaRate.toLocaleString('es-AR')}
          </strong>
        </div>
      </div>

      {/* Controls: Search, Display Currency Toggle & Category Pills */}
      <div className="flex flex-col gap-3 py-4 border-b border-[var(--line)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Buscar producto o servicio"
              placeholder="Buscar por nombre, SKU o rubro..."
              className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md pl-9 pr-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)]"
            />
          </div>

          {/* Display currency toggle */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[var(--muted)] font-medium mr-1">Ver precios en:</span>
            <div className="inline-flex rounded-md border border-[var(--line)] bg-[var(--card)] p-0.5">
              {(
                [
                  { key: 'ORIGINAL', label: 'Base (USD/ARS)' },
                  { key: 'USD', label: 'Todo USD' },
                  { key: 'ARS', label: 'Todo ARS' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setDisplayMode(opt.key)}
                  aria-pressed={displayMode === opt.key}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                    displayMode === opt.key
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-[var(--blue)] text-white border-[var(--blue)]'
                : 'bg-[var(--card)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--blue)]'
            }`}
          >
            Todas ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat).length;
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[var(--blue)] text-white border-[var(--blue)]'
                    : 'bg-[var(--card)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--blue)]'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Product List */}
      <div className="pt-5 pb-12">
        {filteredProducts.length === 0 ? (
          <div className="p-10 bg-[var(--card)] border border-dashed border-[var(--line)] rounded-md text-center flex flex-col items-center gap-3">
            <div className="p-3 rounded-md bg-[var(--paper)] border border-[var(--line)] text-[var(--muted)]">
              <Package size={24} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                No encontramos productos con ese filtro
              </h2>
              <p className="text-xs text-[var(--muted)] mt-1">
                Probá limpiar la búsqueda o cargá un nuevo producto o servicio en tu lista de precios.
              </p>
            </div>
            <div className="flex items-center gap-2 mt-1">
              {(searchQuery || selectedCategory !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('ALL');
                  }}
                  className="px-3.5 py-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--subtle)] cursor-pointer"
                >
                  Limpiar filtros
                </button>
              )}
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[var(--blue)] text-white text-xs font-semibold hover:bg-[var(--blue-ink)] cursor-pointer"
              >
                <Plus size={14} /> Nuevo ítem
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-md overflow-hidden divide-y divide-[var(--line)]">
            {filteredProducts.map((product) => {
              const targetCurrency =
                displayMode === 'ORIGINAL' ? product.currency : displayMode;
              const primaryPrice = convertBimonetaryPrice(
                product.price,
                product.currency,
                targetCurrency,
                bnaRate
              );
              const secondaryCurrency: 'USD' | 'ARS' =
                targetCurrency === 'USD' ? 'ARS' : 'USD';
              const secondaryPrice = convertBimonetaryPrice(
                product.price,
                product.currency,
                secondaryCurrency,
                bnaRate
              );
              const isConfirmingDelete = pendingDeleteId === product.id;

              return (
                <div
                  key={product.id}
                  className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition ${
                    product.active ? 'hover:bg-[var(--paper)]/60' : 'opacity-65 bg-[var(--paper)]/40'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-[var(--paper)] border border-[var(--line)] text-[var(--ink)]">
                        {product.sku}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[var(--subtle)] text-[var(--ink)] inline-flex items-center gap-1">
                        <Tag size={11} className="text-[var(--blue)]" />
                        {product.category}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded border border-[var(--line)] text-[var(--muted)]">
                        IVA {product.ivaRate === 10.5 ? '10,5%' : `${product.ivaRate}%`}
                      </span>
                      {!product.active && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded badge-amber">
                          Pausado
                        </span>
                      )}
                    </div>

                    <div className="font-semibold text-sm text-[var(--ink)]">{product.name}</div>
                    {product.description && (
                      <p className="text-xs text-[var(--muted)] max-w-[70ch]">{product.description}</p>
                    )}
                    <div className="text-[11px] text-[var(--muted)]">
                      Unidad: <strong className="text-[var(--ink)]">{product.unit}</strong> · Precio lista:{' '}
                      <strong className="text-[var(--ink)] tabular-nums">
                        {formatCurrency(product.price, product.currency)} ({product.currency})
                      </strong>
                    </div>
                  </div>

                  {/* Pricing & Actions */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between md:justify-end gap-4 shrink-0">
                    <div className="text-left md:text-right tabular-nums">
                      <div className="font-display text-lg font-bold text-[var(--ink)]">
                        {formatCurrency(primaryPrice, targetCurrency)}
                      </div>
                      <div className="text-[11px] text-[var(--muted)]">
                        ≈ {formatCurrency(secondaryPrice, secondaryCurrency)} ({secondaryCurrency})
                      </div>
                    </div>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5">
                        <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                          ¿Eliminar?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleConfirmDelete(product)}
                          aria-label={`Confirmar eliminación de ${product.name}`}
                          className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                        >
                          <Check size={12} /> Sí
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          aria-label="Cancelar eliminación"
                          className="px-2 py-1 rounded border border-[var(--line)] bg-[var(--card)] text-[11px] font-medium text-[var(--ink)] cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(product)}
                          aria-label={
                            product.active
                              ? `Pausar ${product.name}`
                              : `Activar ${product.name}`
                          }
                          title={product.active ? 'Pausar ítem' : 'Activar ítem'}
                          className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--blue)] transition cursor-pointer"
                        >
                          {product.active ? (
                            <ToggleRight size={16} className="text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <ToggleLeft size={16} className="text-[var(--muted)]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          aria-label={`Editar ${product.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] hover:border-[var(--blue)] text-xs font-medium text-[var(--ink)] transition cursor-pointer"
                        >
                          <Pencil size={13} />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(product.id)}
                          aria-label={`Eliminar ${product.name}`}
                          className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-rose-600 hover:border-rose-400 transition cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        labelledBy="catalog-product-modal-title"
        maxWidthClass="max-w-lg"
        panelClassName="p-6 text-sm"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
          <div>
            <h2 id="catalog-product-modal-title" className="text-lg font-semibold text-[var(--ink)]">
              {editingProduct ? 'Editar ítem del catálogo' : 'Nuevo producto o servicio'}
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Disponible para cotizar en USD o ARS con conversión automática BNA.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsModalOpen(false)}
            aria-label="Cerrar ventana"
            className="p-1 rounded text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSaveModal(e)} className="space-y-3.5 mt-4 text-xs">
          {formError && (
            <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="prod-sku" className="block font-semibold text-[var(--ink)] mb-1">
                Código SKU *
              </label>
              <input
                id="prod-sku"
                type="text"
                value={draft.sku}
                onChange={(e) => setDraft((d) => ({ ...d, sku: e.target.value }))}
                placeholder="WMS-001"
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs font-mono text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="prod-name" className="block font-semibold text-[var(--ink)] mb-1">
                Nombre del producto / servicio *
              </label>
              <input
                id="prod-name"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                placeholder="Ej. Licencia WMS Pro — Gestión de stock"
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prod-category" className="block font-semibold text-[var(--ink)] mb-1">
                Categoría *
              </label>
              <input
                id="prod-category"
                list="catalog-category-options"
                type="text"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              />
              <datalist id="catalog-category-options">
                {Array.from(new Set([...DEFAULT_CATEGORIES, ...categories])).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="prod-unit" className="block font-semibold text-[var(--ink)] mb-1">
                Unidad de venta
              </label>
              <input
                id="prod-unit"
                type="text"
                value={draft.unit}
                onChange={(e) => setDraft((d) => ({ ...d, unit: e.target.value }))}
                placeholder="Licencia / mes, Proyecto, Kit..."
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="prod-currency" className="block font-semibold text-[var(--ink)] mb-1">
                Moneda lista *
              </label>
              <select
                id="prod-currency"
                value={draft.currency}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, currency: e.target.value as 'USD' | 'ARS' }))
                }
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              >
                <option value="USD">USD (Dólares)</option>
                <option value="ARS">ARS (Pesos)</option>
              </select>
            </div>
            <div>
              <label htmlFor="prod-price" className="block font-semibold text-[var(--ink)] mb-1">
                Precio unitario neto *
              </label>
              <input
                id="prod-price"
                type="number"
                min={0}
                step="any"
                value={draft.price}
                onChange={(e) => setDraft((d) => ({ ...d, price: Number(e.target.value) || 0 }))}
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] tabular-nums focus:outline-none focus:border-[var(--blue)]"
              />
            </div>
            <div>
              <label htmlFor="prod-iva" className="block font-semibold text-[var(--ink)] mb-1">
                IVA (ARCA)
              </label>
              <select
                id="prod-iva"
                value={draft.ivaRate}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, ivaRate: Number(e.target.value) as ProductIvaRate }))
                }
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              >
                <option value={21}>IVA 21%</option>
                <option value={10.5}>IVA 10,5%</option>
                <option value={0}>Exento (0%)</option>
              </select>
            </div>
          </div>

          <div className="p-2.5 rounded-md bg-[var(--paper)] border border-[var(--line)] text-[11px] text-[var(--muted)] flex items-center justify-between tabular-nums">
            <span>Equivalente estimado al Dólar BNA ($ {bnaRate.toLocaleString('es-AR')}):</span>
            <strong className="text-[var(--ink)]">
              {formatCurrency(
                convertBimonetaryPrice(
                  draft.price,
                  draft.currency,
                  draft.currency === 'USD' ? 'ARS' : 'USD',
                  bnaRate
                ),
                draft.currency === 'USD' ? 'ARS' : 'USD'
              )}
            </strong>
          </div>

          <div>
            <label htmlFor="prod-desc" className="block font-semibold text-[var(--ink)] mb-1">
              Descripción breve (opcional)
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={draft.description}
              onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
              placeholder="Alcance, entregables o condiciones comerciales del ítem..."
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] resize-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--ink)] font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={draft.active}
              onChange={(e) => setDraft((d) => ({ ...d, active: e.target.checked }))}
              className="rounded border-[var(--line)]"
            />
            <span>Ítem activo y visible en presupuestos</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--subtle)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold cursor-pointer"
            >
              {editingProduct ? 'Guardar cambios' : 'Crear ítem'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
