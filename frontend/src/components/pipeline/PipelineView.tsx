import React, { useState, useEffect, useRef, useCallback } from 'react';
import { crmStorage } from '../../services/storage';
import { Deal, Stage, Account, User, Contact, Interaction } from '../../types/crm';
import {
  formatCurrency,
  getStoredExchangeRate,
  setStoredExchangeRate,
  toUsdEquivalent,
} from '../../lib/utils';
import {
  fetchBnaOfficialDollar,
  getCachedBnaQuote,
  saveBnaQuote,
  type BnaDollarQuote,
} from '../../services/dolarBnaService';
import { ES_AR } from '../../i18n/es-AR';
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';
import { DealDetailModal } from './DealDetailModal';
import { Modal } from '../common/Modal';
import { UserAvatar } from '../common/UserAvatar';
import { StageColumn } from './StageColumn';
import { DealCard } from './DealCard';
import { NewDealModal, type DealFormData } from './NewDealModal';
import { FunnelVelocityChart, LossReasonAnalyticsChart } from '../common/CrmMotionCharts';
import { ActionTooltip } from '../ui/tooltip';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  rectIntersection,
  closestCorners,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type CollisionDetection,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { toast } from '../ui/sonner';
import {
  Plus,
  Search,
  HelpCircle,
  DollarSign,
  RefreshCw,
  LayoutGrid,
  List,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import confetti from 'canvas-confetti';

const kanbanCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    return pointerCollisions;
  }
  const intersections = rectIntersection(args);
  if (intersections.length > 0) {
    return intersections;
  }
  return closestCorners(args);
};

export const PipelineView: React.FC = () => {
  const [stages, setStages] = useState<Stage[]>(() => crmStorage.getStages());
  const [deals, setDeals] = useState<Deal[]>(() => crmStorage.getDeals());
  const [accounts, setAccounts] = useState<Account[]>(() => crmStorage.getAccounts());
  const [users, setUsers] = useState<User[]>(() =>
    crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id)
  );
  const [contacts, setContacts] = useState<Contact[]>(() => crmStorage.getContacts());
  const [interactions, setInteractions] = useState<Interaction[]>(() => crmStorage.getInteractions());
  const [activeUser, setActiveUser] = useState<User | null>(() => crmStorage.getActiveUser());

  // Reference exchange rate (ARS per 1 USD) & live BNA quote
  const [exchangeRate, setExchangeRate] = useState<number>(() => getStoredExchangeRate());
  const [bnaQuote, setBnaQuote] = useState<BnaDollarQuote>(() => getCachedBnaQuote());
  const [isSyncingBna, setIsSyncingBna] = useState(false);
  const [isEditingRate, setIsEditingRate] = useState(false);
  const [rateDraft, setRateDraft] = useState(String(getStoredExchangeRate()));

  // View mode ("board" by default so Kanban columns are always rendered initially, or "list")
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [showAnalyticsChart, setShowAnalyticsChart] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const boardScrollRef = useRef<HTMLDivElement>(null);
  const [scrollEdges, setScrollEdges] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: true,
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [repFilter, setRepFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Drag and Drop state (both native synthetic & @dnd-kit overlay)
  const [draggedDeal, setDraggedDeal] = useState<Deal | null>(null);
  const [activeDndDeal, setActiveDndDeal] = useState<Deal | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Modals & Detail (read ?dealId= lazily on mount without synchronous setState in effect)
  const [selectedDealForDetail, setSelectedDealForDetail] = useState<Deal | null>(() => {
    const initialDealId = new URLSearchParams(window.location.search).get('dealId');
    return initialDealId ? crmStorage.getDeals().find((d) => d.id === initialDealId) || null : null;
  });
  const [isNewDealModalOpen, setIsNewDealModalOpen] = useState(false);
  const [lossReasonModalDeal, setLossReasonModalDeal] = useState<Deal | null>(null);
  const [lossReasonInput, setLossReasonInput] = useState('');

  // New Deal Default Stage
  const [newDealStageId, setNewDealStageId] = useState('stg_prospeccion_calificada');

  const refreshData = useCallback(() => {
    setStages(crmStorage.getStages());
    setDeals(crmStorage.getDeals());
    setAccounts(crmStorage.getAccounts());
    setUsers(crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id));
    setContacts(crmStorage.getContacts());
    setInteractions(crmStorage.getInteractions());
    setActiveUser(crmStorage.getActiveUser());
  }, []);

  const updateScrollEdges = useCallback(() => {
    const el = boardScrollRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 8;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 8;
    setScrollEdges((prev) =>
      prev.left === canLeft && prev.right === canRight ? prev : { left: canLeft, right: canRight }
    );
  }, []);

  useEffect(() => {
    const unsub = crmStorage.subscribe(refreshData);

    // Fetch live Official Dollar from Banco Nación Argentina on mount
    let mounted = true;
    void fetchBnaOfficialDollar(true).then((quote) => {
      if (!mounted) return;
      setBnaQuote(quote);
      setExchangeRate(quote.venta);
      setRateDraft(String(quote.venta));
    });

    const onBnaEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<BnaDollarQuote>).detail;
      if (detail && Number.isFinite(detail.venta)) {
        setBnaQuote(detail);
        setExchangeRate(detail.venta);
        setRateDraft(String(detail.venta));
      }
    };
    window.addEventListener('mefisto-bna-updated', onBnaEvent);

    const onOpenDealEvent = (evt: Event) => {
      const dealId = (evt as CustomEvent<string>).detail;
      if (dealId) {
        const found = crmStorage.getDeals().find((d) => d.id === dealId);
        if (found) setSelectedDealForDetail(found);
      }
    };
    window.addEventListener('mefisto-open-deal', onOpenDealEvent);

    return () => {
      mounted = false;
      unsub();
      window.removeEventListener('mefisto-bna-updated', onBnaEvent);
      window.removeEventListener('mefisto-open-deal', onOpenDealEvent);
    };
  }, [refreshData]);

  useEffect(() => {
    const el = boardScrollRef.current;
    if (!el || viewMode !== 'board') return;
    const frame = requestAnimationFrame(updateScrollEdges);
    el.addEventListener('scroll', updateScrollEdges, { passive: true });
    window.addEventListener('resize', updateScrollEdges);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', updateScrollEdges);
      window.removeEventListener('resize', updateScrollEdges);
    };
  }, [viewMode, stages.length, updateScrollEdges]);

  const handleSyncBnaRate = async () => {
    setIsSyncingBna(true);
    try {
      const quote = await fetchBnaOfficialDollar(true);
      setBnaQuote(quote);
      setExchangeRate(quote.venta);
      setRateDraft(String(quote.venta));
      toast.success(`Dólar Oficial Banco Nación actualizado: $${quote.venta}`, {
        description: `Compra $${quote.compra} · Venta $${quote.venta} (${quote.sourceLabel})`,
      });
    } finally {
      setIsSyncingBna(false);
    }
  };

  const handleSaveExchangeRate = () => {
    const parsed = Number(rateDraft.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      const rounded = Math.round(parsed);
      setExchangeRate(rounded);
      setStoredExchangeRate(rounded);
      setRateDraft(String(rounded));
      const manualQuote: BnaDollarQuote = {
        compra: Math.max(1, rounded - 50),
        venta: rounded,
        fechaActualizacion: new Date().toISOString(),
        source: 'manual',
        sourceLabel: 'Manual (ajustado)',
      };
      saveBnaQuote(manualQuote, true);
      setBnaQuote(manualQuote);
    } else {
      setRateDraft(String(exchangeRate));
    }
    setIsEditingRate(false);
  };

  const scrollBoardHorizontally = (direction: 'left' | 'right') => {
    if (!boardScrollRef.current) return;
    const offset = direction === 'right' ? 312 : -312;
    boardScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  // Native Synthetic Drag & Drop Handlers (for automated CDP QA compatibility)
  const handleDragStart = (e: React.DragEvent, deal: Deal) => {
    setDraggedDeal(deal);
    e.dataTransfer.setData('text/plain', deal.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedDeal(null);
    setDragOverStageId(null);
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStageId !== stageId) {
      setDragOverStageId(stageId);
    }
  };

  const handleDragLeave = (e: React.DragEvent, stageId: string) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (dragOverStageId === stageId) {
      setDragOverStageId(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetStageId: string) => {
    e.preventDefault();
    setDragOverStageId(null);
    const dealId = e.dataTransfer?.getData('text/plain') || draggedDeal?.id;
    const dealToMove = deals.find((d) => d.id === dealId) || draggedDeal;
    if (!dealToMove || dealToMove.stageId === targetStageId) return;

    handleStageTransition(dealToMove, targetStageId);
    setDraggedDeal(null);
  };

  // @dnd-kit sensors with snappy pointer activation and keyboard navigation
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 4,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDndDragStart = (event: DragStartEvent) => {
    const dealId = String(event.active.id);
    const found = deals.find((d) => d.id === dealId) || null;
    setActiveDndDeal(found);
  };

  const handleDndDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDndDeal(null);
    if (!over) return;
    const dealId = String(active.id);
    const targetStageId = String(over.id);
    const dealToMove = deals.find((d) => d.id === dealId);
    if (!dealToMove || dealToMove.stageId === targetStageId) return;

    handleStageTransition(dealToMove, targetStageId);
  };

  const handleStageTransition = (deal: Deal, targetStageId: string) => {
    const targetStage = stages.find((s) => s.id === targetStageId);
    if (!targetStage) return;

    if (targetStage.winProbability === 0.0) {
      setLossReasonModalDeal(deal);
      setLossReasonInput('');
      return;
    }

    const originStageId = deal.stageId;

    if (targetStage.winProbability === 1.0) {
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        confetti({
          particleCount: 55,
          spread: 60,
          origin: { y: 0.65 },
          colors: ['#1D2CE0', '#059669', '#D97706'],
        });
      }
      toast.success('¡Felicitaciones! Negocio ganado', {
        description: `${deal.title} (${formatCurrency(deal.value, deal.currency || 'USD')})`,
        action: {
          label: 'Deshacer',
          onClick: () => {
            crmStorage.updateDealStage(deal.id, originStageId);
          },
        },
      });
    } else {
      toast.success(`Negocio movido a "${targetStage.name}"`, {
        description: deal.title,
        action: {
          label: 'Deshacer',
          onClick: () => {
            crmStorage.updateDealStage(deal.id, originStageId);
          },
        },
      });
    }

    crmStorage.updateDealStage(deal.id, targetStageId);
    if (selectedDealForDetail && selectedDealForDetail.id === deal.id) {
      setSelectedDealForDetail({ ...deal, stageId: targetStageId });
    }
  };

  const handleAdvanceToNextStage = (deal: Deal) => {
    const currentStageIndex = stages.findIndex((s) => s.id === deal.stageId);
    if (currentStageIndex !== -1 && currentStageIndex < stages.length - 1) {
      const nextStage = stages[currentStageIndex + 1];
      if (nextStage.winProbability > 0) {
        handleStageTransition(deal, nextStage.id);
      }
    }
  };

  const handleConfirmLoss = () => {
    if (!lossReasonModalDeal) return;
    const lostStage = stages.find((s) => s.winProbability === 0.0);
    crmStorage.updateDealStage(
      lossReasonModalDeal.id,
      lostStage?.id || 'stg_cierre_perdido',
      lossReasonInput || 'No especificado'
    );
    setLossReasonModalDeal(null);
  };

  const openNewDealInStage = (stageId: string) => {
    setNewDealStageId(stageId);
    setIsNewDealModalOpen(true);
  };

  const activeFilterCount =
    (repFilter !== 'all' ? 1 : 0) + (priorityFilter !== 'all' ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0 || searchQuery.trim().length > 0;

  const clearAllFilters = () => {
    setRepFilter('all');
    setPriorityFilter('all');
    setSearchQuery('');
  };

  // Filter deals
  const filteredDeals = deals.filter((d) => {
    if (repFilter !== 'all' && d.assignedToId !== repFilter) return false;
    if (priorityFilter !== 'all' && d.priority !== priorityFilter) return false;
    if (searchQuery) {
      const matchTitle = d.title.toLowerCase().includes(searchQuery.toLowerCase());
      const account = accounts.find((a) => a.id === d.accountId);
      const matchAccount = account?.name.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchTitle && !matchAccount) return false;
    }
    return true;
  });

  // Pipeline metrics converted to reference USD
  const activeDeals = filteredDeals.filter((d) => !d.isClosedWon && !d.isClosedLost);
  const totalPipeline = activeDeals.reduce(
    (sum, d) => sum + toUsdEquivalent(d.value, d.currency || 'USD', exchangeRate),
    0
  );
  const weightedPipeline = activeDeals.reduce((sum, d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    const usdVal = toUsdEquivalent(d.value, d.currency || 'USD', exchangeRate);
    return sum + usdVal * (stage ? stage.winProbability : 0.2);
  }, 0);

  const animatedTotalPipeline = useAnimatedNumber(Math.round(totalPipeline));
  const animatedWeightedPipeline = useAnimatedNumber(Math.round(weightedPipeline));

  const activeDndStage = activeDndDeal
    ? stages.find((s) => s.id === activeDndDeal.stageId) || stages[0]
    : undefined;

  return (
    <div className="flex-1 flex flex-col px-3 sm:px-4 lg:px-8 pt-3.5 lg:pt-5 pb-20 md:pb-8 max-w-full mx-auto w-full">
      {/* Top Bar: Compact Title + Ledger Strip + Primary CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[var(--line)] max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-bold font-display text-[var(--ink)] leading-tight">
              {ES_AR.pipeline.title}
            </h1>
            <p className="hidden sm:block text-xs sm:text-sm text-[var(--muted)] mt-0.5 max-w-[68ch]">
              {ES_AR.pipeline.subtitle}
            </p>
          </div>

          {/* Compact New Deal CTA visible inline on mobile 390px */}
          <button
            type="button"
            onClick={() => setIsNewDealModalOpen(true)}
            className="sm:hidden h-9 px-3 flex items-center gap-1.5 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white rounded-md text-xs font-semibold btn-press cursor-pointer shrink-0"
          >
            <Plus size={14} aria-hidden="true" />
            <span>{ES_AR.pipeline.newDeal}</span>
          </button>
        </div>

        {/* Cinta de Pulso Comercial (.ledger-strip) + Acción primaria desktop */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <div className="ledger-strip rounded-md overflow-hidden grid grid-cols-2 sm:flex sm:flex-row items-stretch divide-x divide-[var(--line)] w-full sm:w-auto tabular-nums">
            {/* Live Official Dollar of Banco Nación Argentina (desktop inline; compact in filter bar on mobile) */}
            <div className="hidden sm:flex px-3.5 py-2 flex-col justify-center">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--muted)] font-medium flex items-center gap-1">
                  <DollarSign size={11} className="text-[#065F46] dark:text-[#6EE7B7]" aria-hidden="true" />
                  <span>Dólar BNA</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleSyncBnaRate()}
                  disabled={isSyncingBna}
                  title={`Sincronizar cotización oficial del Banco Nación (${bnaQuote.sourceLabel})`}
                  aria-label="Sincronizar cotización oficial del Banco Nación"
                  className="p-0.5 rounded hover:bg-[var(--subtle)] text-[var(--muted)] hover:text-[var(--blue)] btn-press cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={11} className={isSyncingBna ? 'animate-spin text-[var(--blue)]' : ''} />
                </button>
              </div>
              {isEditingRate ? (
                <div className="flex items-center gap-1 mt-0.5">
                  <input
                    type="number"
                    value={rateDraft}
                    onChange={(e) => setRateDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveExchangeRate();
                      if (e.key === 'Escape') setIsEditingRate(false);
                    }}
                    onBlur={handleSaveExchangeRate}
                    aria-label="Tipo de cambio USD a ARS"
                    className="w-20 bg-[var(--paper)] border border-[var(--blue)] rounded px-1.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex items-baseline gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRateDraft(String(exchangeRate));
                      setIsEditingRate(true);
                    }}
                    title="Clic para ajustar manualmente el tipo de cambio de referencia"
                    className="text-left font-display text-base font-bold text-[var(--ink)] hover:text-[var(--blue)] transition-colors cursor-pointer"
                  >
                    {formatCurrency(exchangeRate, 'ARS')}
                  </button>
                  <span className="text-[11px] text-[var(--muted)]">
                    C ${bnaQuote.compra}
                  </span>
                </div>
              )}
            </div>

            <div className="px-3 sm:px-3.5 py-2 flex flex-col justify-center">
              <span className="text-[11px] text-[var(--muted)] font-medium truncate">
                {ES_AR.pipeline.activePipeline} ({activeDeals.length})
              </span>
              <span className="font-display text-lg sm:text-xl font-bold text-[var(--ink)] leading-tight">
                {formatCurrency(animatedTotalPipeline, 'USD')}
              </span>
            </div>

            <ActionTooltip label={ES_AR.pipeline.weightedForecastTooltip}>
              <div
                className="px-3 sm:px-3.5 py-2 flex flex-col justify-center bg-[var(--blue)]/5 cursor-help"
                title={ES_AR.pipeline.weightedForecastTooltip}
              >
                <span className="text-[11px] text-[var(--blue)] font-medium flex items-center gap-1 truncate">
                  <span>{ES_AR.pipeline.weightedForecast}</span>
                  <HelpCircle size={11} aria-hidden="true" className="shrink-0" />
                </span>
                <span className="font-display text-lg sm:text-xl font-bold text-[var(--blue)] leading-tight">
                  {formatCurrency(animatedWeightedPipeline, 'USD')}
                </span>
              </div>
            </ActionTooltip>
          </div>

          <button
            type="button"
            onClick={() => setIsNewDealModalOpen(true)}
            className="hidden sm:flex h-10 items-center gap-1.5 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 rounded-md text-sm font-semibold btn-press cursor-pointer shrink-0"
          >
            <Plus size={15} aria-hidden="true" />
            <span>{ES_AR.pipeline.newDeal}</span>
          </button>
        </div>
      </div>

      {/* Filter Bar & View Toggle (compact collapsible on mobile 390px) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 py-3 border-b border-[var(--line)] max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
            <input
              type="text"
              placeholder="Buscar negocio o empresa…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 bg-[var(--card)] border border-[var(--line)] rounded-md pl-8.5 pr-3 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)]"
            />
          </div>

          {/* Mobile collapsible filter drawer toggle */}
          <button
            type="button"
            onClick={() => setShowMobileFilters((prev) => !prev)}
            aria-expanded={showMobileFilters}
            aria-label="Mostrar u ocultar filtros de vendedor y prioridad"
            className={`md:hidden h-9 px-2.5 flex items-center gap-1.5 rounded-md border text-xs font-semibold btn-press cursor-pointer shrink-0 ${
              showMobileFilters || activeFilterCount > 0
                ? 'border-[var(--blue)] bg-[var(--blue)]/10 text-[var(--blue)]'
                : 'border-[var(--line)] bg-[var(--card)] text-[var(--ink)]'
            }`}
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[var(--blue)] text-white text-[10px] leading-none tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Board / List / Charts View Toggle */}
          <div
            role="group"
            aria-label="Cambiar vista del embudo"
            className="flex items-center rounded-md border border-[var(--line)] bg-[var(--card)] p-0.5 shrink-0"
          >
            <button
              type="button"
              onClick={() => setViewMode('board')}
              aria-pressed={viewMode === 'board'}
              title="Vista de tablero por etapas"
              className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs font-semibold btn-press cursor-pointer ${
                viewMode === 'board'
                  ? 'bg-[var(--blue)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <LayoutGrid size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Tablero</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              title="Vista de lista compacta"
              className={`flex items-center gap-1 px-2 py-1.5 rounded text-xs font-semibold btn-press cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--blue)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <List size={13} aria-hidden="true" />
              <span className="hidden sm:inline">Lista</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAnalyticsChart((prev) => !prev)}
              aria-pressed={showAnalyticsChart}
              title="Mostrar u ocultar gráficos del embudo y motivos de pérdida"
              className={`hidden sm:flex items-center gap-1 px-2 py-1.5 rounded text-xs font-semibold btn-press cursor-pointer ${
                showAnalyticsChart
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <BarChart3 size={13} aria-hidden="true" />
              <span>Gráficos</span>
            </button>
          </div>
        </div>

        {/* Representative Filter Chips & Priority (always visible md+, collapsible on mobile) */}
        <div
          className={`${
            showMobileFilters ? 'flex' : 'hidden'
          } md:flex flex-wrap md:flex-nowrap items-center gap-1.5 overflow-x-auto w-full md:w-auto scrollbar-none`}
        >
          <button
            type="button"
            onClick={() => setRepFilter('all')}
            className={`h-8 px-2.5 rounded-md text-xs font-medium btn-press shrink-0 cursor-pointer ${
              repFilter === 'all'
                ? 'bg-[var(--ink)] text-[var(--paper)] font-semibold'
                : 'bg-[var(--card)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Todos ({deals.length})
          </button>

          {users.map((u) => {
            const count = deals.filter((d) => d.assignedToId === u.id).length;
            const isSelected = repFilter === u.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setRepFilter(u.id)}
                className={`h-8 flex items-center gap-1.5 px-2.5 rounded-md text-xs font-medium btn-press shrink-0 border cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--card)] border-[var(--blue)] text-[var(--blue)] font-semibold'
                    : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <UserAvatar name={u.name} avatar={u.avatar} size="sm" className="w-5 h-5 text-[10px]" />
                <span>{u.name.split(' ')[0]}</span>
                <span className="font-semibold tabular-nums">({count})</span>
              </button>
            );
          })}

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filtrar por prioridad"
            className="h-8 bg-[var(--card)] border border-[var(--line)] px-2.5 rounded-md text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] cursor-pointer shrink-0"
          >
            <option value="all">Prioridad: Todas</option>
            <option value="high">Alta</option>
            <option value="medium">Media</option>
            <option value="low">Baja</option>
          </select>

          {/* Horizontal Scroll Buttons for Kanban Board */}
          {viewMode === 'board' && (
            <div className="hidden md:flex items-center gap-1 ml-1 shrink-0">
              <button
                type="button"
                onClick={() => scrollBoardHorizontally('left')}
                disabled={!scrollEdges.left}
                aria-label="Desplazar tablero a la izquierda"
                title="Ver etapas anteriores"
                className="h-8 w-8 flex items-center justify-center rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--blue)] btn-press cursor-pointer disabled:opacity-40 disabled:cursor-default"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollBoardHorizontally('right')}
                disabled={!scrollEdges.right}
                aria-label="Desplazar tablero a la derecha"
                title="Ver más etapas a la derecha"
                className="h-8 w-8 flex items-center justify-center rounded-md border border-[var(--line)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--blue)] btn-press cursor-pointer disabled:opacity-40 disabled:cursor-default"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Motion Graphics Panel in PipelineView */}
      {showAnalyticsChart && (
        <div className="max-w-7xl mx-auto w-full pt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 animate-card-enter">
          <FunnelVelocityChart
            stages={stages}
            deals={filteredDeals}
            exchangeRate={exchangeRate}
          />
          <LossReasonAnalyticsChart
            deals={deals}
            users={users}
            exchangeRate={exchangeRate}
          />
        </div>
      )}

      {/* General Empty State when filters return 0 results */}
      {filteredDeals.length === 0 && hasActiveFilters && (
        <div className="max-w-xl mx-auto my-6 p-5 rounded-md border border-dashed border-[var(--line)] bg-[var(--card)] text-center space-y-2.5">
          <p className="text-sm font-semibold text-[var(--ink)]">
            No encontramos negocios con estos filtros
          </p>
          <p className="text-xs text-[var(--muted)]">
            Probá buscando con otra palabra o limpiando los filtros activos para volver a ver todo el embudo.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[var(--blue)] text-white text-xs font-semibold hover:bg-[var(--blue-ink)] btn-press cursor-pointer"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Limpiar filtros</span>
          </button>
        </div>
      )}

      {/* List View Mode */}
      {viewMode === 'list' ? (
        <div className="max-w-7xl mx-auto w-full py-4">
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm tabular-nums">
                <thead className="bg-[var(--paper)] border-b border-[var(--line)] text-xs font-semibold text-[var(--muted)]">
                  <tr>
                    <th className="py-3 px-4">Negocio</th>
                    <th className="py-3 px-4">Empresa</th>
                    <th className="py-3 px-4">Etapa</th>
                    <th className="py-3 px-4">Monto</th>
                    <th className="py-3 px-4">Chance</th>
                    <th className="py-3 px-4">Responsable</th>
                    <th className="py-3 px-4 text-right">Días</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {filteredDeals.map((deal) => {
                    const stg = stages.find((s) => s.id === deal.stageId);
                    const acc = accounts.find((a) => a.id === deal.accountId);
                    const rep = users.find((u) => u.id === deal.assignedToId);
                    const stalled = stg && stg.slaDays > 0 && deal.daysInStage > stg.slaDays;
                    return (
                      <tr
                        key={deal.id}
                        onClick={() => setSelectedDealForDetail(deal)}
                        className="hover:bg-[var(--subtle)]/70 transition-colors duration-150 cursor-pointer"
                      >
                        <td className="py-3 px-4 font-semibold text-[var(--ink)]">{deal.title}</td>
                        <td className="py-3 px-4 text-xs text-[var(--muted)]">{acc?.name || 'Sin empresa'}</td>
                        <td className="py-3 px-4">
                          <span className="text-xs px-2 py-0.5 rounded bg-[var(--subtle)] border border-[var(--line)] font-medium text-[var(--ink)]">
                            {stg?.name || deal.stageId}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-display font-bold text-[var(--ink)]">
                          {formatCurrency(deal.value, deal.currency || 'USD')}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold text-[var(--blue)]">
                          {deal.calculatedProbability}%
                        </td>
                        <td className="py-3 px-4 text-xs text-[var(--ink)]">
                          {rep?.name || 'Sin asignar'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span className={`text-xs px-2 py-0.5 rounded ${stalled ? 'badge-amber font-semibold' : 'text-[var(--muted)]'}`}>
                            {deal.daysInStage}d
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Horizontally Scrollable Kanban Board with scroll-edge fade cues */
        <DndContext
          sensors={sensors}
          collisionDetection={kanbanCollisionDetection}
          onDragStart={handleDndDragStart}
          onDragEnd={handleDndDragEnd}
          onDragCancel={() => setActiveDndDeal(null)}
          accessibility={{
            announcements: {
              onDragStart({ active }) {
                const d = deals.find((deal) => deal.id === active.id);
                return `Seleccionaste el negocio ${d?.title || ''}. Usá las flechas del teclado para moverlo entre etapas.`;
              },
              onDragOver({ over }) {
                if (!over) return '';
                const stg = stages.find((s) => s.id === over.id);
                return `Sobre etapa ${stg?.name || over.id}.`;
              },
              onDragEnd({ over }) {
                if (!over) return 'Movimiento cancelado.';
                const stg = stages.find((s) => s.id === over.id);
                return `Negocio movido a ${stg?.name || over.id}.`;
              },
              onDragCancel() {
                return 'Movimiento cancelado.';
              },
            },
          }}
        >
          <div className="relative max-w-[1440px] mx-auto w-full">
            {/* Scroll-edge fade indicators */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden md:block absolute inset-y-4 left-0 w-8 bg-gradient-to-r from-[var(--paper)] to-transparent z-10 transition-opacity duration-150 ${
                scrollEdges.left ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden md:block absolute inset-y-4 right-0 w-10 bg-gradient-to-l from-[var(--paper)] to-transparent z-10 transition-opacity duration-150 ${
                scrollEdges.right ? 'opacity-100' : 'opacity-0'
              }`}
            />

            <div ref={boardScrollRef} className="w-full overflow-x-auto py-4 pb-8">
              <div className="flex gap-3.5 min-w-max">
                {stages.map((stage) => {
                  const stageDeals = filteredDeals.filter((d) => d.stageId === stage.id);

                  return (
                    <StageColumn
                      key={stage.id}
                      stage={stage}
                      stages={stages}
                      stageDeals={stageDeals}
                      accounts={accounts}
                      users={users}
                      contacts={contacts}
                      exchangeRate={exchangeRate}
                      nativeDragOverStageId={dragOverStageId}
                      onNativeDragStart={handleDragStart}
                      onNativeDragEnd={handleDragEnd}
                      onNativeDragOver={handleDragOver}
                      onNativeDragLeave={handleDragLeave}
                      onNativeDrop={handleDrop}
                      onSelectDeal={(d) => setSelectedDealForDetail(d)}
                      onAdvanceStage={handleAdvanceToNextStage}
                      onMoveStage={(d, targetStageId) => handleStageTransition(d, targetStageId)}
                      onQuickAdd={openNewDealInStage}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Floating Portal Card Preview: 60fps tactile physics */}
          <DragOverlay
            dropAnimation={{
              duration: 180,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {activeDndDeal && activeDndStage ? (
              <DealCard
                deal={activeDndDeal}
                stage={activeDndStage}
                allStages={stages}
                account={accounts.find((a) => a.id === activeDndDeal.accountId)}
                rep={users.find((u) => u.id === activeDndDeal.assignedToId)}
                contact={contacts.find((c) => c.accountId === activeDndDeal.accountId)}
                onDragStart={() => {}}
                onDragEnd={() => {}}
                onClick={() => {}}
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Deal Detail Inspection Drawer / Modal (props preserved for Stream A contract) */}
      {selectedDealForDetail && (
        <DealDetailModal
          deal={selectedDealForDetail}
          stages={stages}
          account={accounts.find((a) => a.id === selectedDealForDetail.accountId)}
          rep={users.find((u) => u.id === selectedDealForDetail.assignedToId)}
          contact={contacts.find((c) => c.accountId === selectedDealForDetail.accountId)}
          interactions={interactions}
          onClose={() => setSelectedDealForDetail(null)}
          onMoveStage={(d, stgId) => {
            handleStageTransition(d, stgId);
          }}
        />
      )}

      {/* New Deal Modal with React Hook Form + Zod */}
      <NewDealModal
        isOpen={isNewDealModalOpen}
        onClose={() => setIsNewDealModalOpen(false)}
        stages={stages}
        accounts={accounts}
        users={users}
        defaultStageId={newDealStageId}
        defaultRepId={activeUser?.id}
        onSubmit={(data: DealFormData) => {
          crmStorage.addDeal({
            title: data.title,
            value: data.value,
            currency: data.currency,
            stageId: data.stageId,
            accountId: data.accountId,
            assignedToId: data.assignedToId,
            priority: data.priority,
            expectedCloseDate: data.expectedCloseDate,
            tags: ['nuevo'],
          });
          toast.success('Negocio registrado con éxito', {
            description: data.title,
          });
        }}
      />

      {/* Loss Reason Modal */}
      <Modal
        open={Boolean(lossReasonModalDeal)}
        onClose={() => setLossReasonModalDeal(null)}
        labelledBy="loss-reason-title"
        maxWidthClass="max-w-sm"
        panelClassName="p-5 sm:p-6"
      >
        <h3 id="loss-reason-title" className="text-base font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
          Registrar motivo de pérdida
        </h3>
        <p className="text-xs text-[var(--muted)] mt-1">
          ¿Por qué no se cerró el negocio con {accounts.find((a) => a.id === lossReasonModalDeal?.accountId)?.name}?
        </p>

        <div className="mt-3 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {[
              'Precio / Falta de presupuesto',
              'Eligió a un competidor',
              'Proyecto postergado',
              'Alcance técnico',
            ].map((reasonChip) => (
              <button
                key={reasonChip}
                type="button"
                onClick={() => setLossReasonInput(reasonChip)}
                className={`px-2.5 py-1 rounded-md text-xs border btn-press cursor-pointer ${
                  lossReasonInput === reasonChip
                    ? 'bg-[#991B1B] text-white border-[#991B1B] font-semibold'
                    : 'bg-[var(--paper)] border-[var(--line)] text-[var(--ink)] hover:border-[#991B1B]'
                }`}
              >
                {reasonChip}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Ej. Precio, falta de presupuesto o competidor"
            value={lossReasonInput}
            onChange={(e) => setLossReasonInput(e.target.value)}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[#991B1B]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={() => setLossReasonModalDeal(null)}
            className="px-3 py-1.5 rounded-md text-xs text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] btn-press cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmLoss}
            className="px-4 py-2 bg-[#991B1B] text-white rounded-md text-xs font-semibold hover:bg-[#7F1D1D] btn-press cursor-pointer"
          >
            Confirmar pérdida
          </button>
        </div>
      </Modal>
    </div>
  );
};
