import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { Deal, Stage, Account, User, Contact, Interaction } from '../../types/crm';
import {
  formatCurrency,
  getStoredExchangeRate,
  setStoredExchangeRate,
  toUsdEquivalent,
} from '../../lib/utils';
import { ES_AR, pluralize } from '../../i18n/es-AR';
import { DealDetailModal } from './DealDetailModal';
import { Modal } from '../common/Modal';
import { UserAvatar } from '../common/UserAvatar';
import { StageColumn } from './StageColumn';
import { DealCard } from './DealCard';
import { NewDealModal, type DealFormData } from './NewDealModal';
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
import { Plus, Search, HelpCircle, DollarSign } from 'lucide-react';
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
  const [stages, setStages] = useState<Stage[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [activeUser, setActiveUser] = useState<User | null>(null);

  // Reference exchange rate (ARS per 1 USD)
  const [exchangeRate, setExchangeRate] = useState<number>(() => getStoredExchangeRate());
  const [isEditingRate, setIsEditingRate] = useState(false);
  const [rateDraft, setRateDraft] = useState(String(getStoredExchangeRate()));

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [repFilter, setRepFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Drag and Drop state (both native synthetic & @dnd-kit overlay)
  const [draggedDeal, setDraggedDeal] = useState<Deal | null>(null);
  const [activeDndDeal, setActiveDndDeal] = useState<Deal | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Modals & Detail
  const [selectedDealForDetail, setSelectedDealForDetail] = useState<Deal | null>(null);
  const [isNewDealModalOpen, setIsNewDealModalOpen] = useState(false);
  const [lossReasonModalDeal, setLossReasonModalDeal] = useState<Deal | null>(null);
  const [lossReasonInput, setLossReasonInput] = useState('');

  // New Deal Default Stage
  const [newDealStageId, setNewDealStageId] = useState('stg_prospeccion_calificada');

  const refreshData = () => {
    setStages(crmStorage.getStages());
    setDeals(crmStorage.getDeals());
    setAccounts(crmStorage.getAccounts());
    setUsers(crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id));
    setContacts(crmStorage.getContacts());
    setInteractions(crmStorage.getInteractions());
    setActiveUser(crmStorage.getActiveUser());
  };

  useEffect(() => {
    refreshData();
    const unsub = crmStorage.subscribe(refreshData);
    return () => unsub();
  }, []);

  const handleSaveExchangeRate = () => {
    const parsed = Number(rateDraft.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      const rounded = Math.round(parsed);
      setExchangeRate(rounded);
      setStoredExchangeRate(rounded);
      setRateDraft(String(rounded));
    } else {
      setRateDraft(String(exchangeRate));
    }
    setIsEditingRate(false);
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
      });
    } else {
      const originStageId = deal.stageId;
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

  const activeDndStage = activeDndDeal
    ? stages.find((s) => s.id === activeDndDeal.stageId) || stages[0]
    : undefined;

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-full mx-auto w-full">
      {/* Top Bar: Headline & Libro Mayor Comercial (Signature focal piece) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[var(--line)] max-w-7xl mx-auto w-full">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            {ES_AR.pipeline.title}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1 max-w-[68ch]">
            {ES_AR.pipeline.subtitle}
          </p>
        </div>

        {/* Cinta de Pulso Comercial (.ledger-strip) + Acción primaria */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="ledger-strip rounded-md overflow-hidden flex flex-col sm:flex-row items-stretch divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] w-full sm:w-auto">
            {/* Reference Exchange Rate ARS/USD */}
            <div className="px-4 py-2.5 flex flex-col justify-center">
              <span className="text-[11px] text-[var(--muted)] font-medium flex items-center gap-1">
                <DollarSign size={11} className="text-[#065F46] dark:text-[#6EE7B7]" />
                {ES_AR.pipeline.exchangeRateLabel} (USD/ARS)
              </span>
              {isEditingRate ? (
                <div className="flex items-center gap-1.5 mt-0.5">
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
                <button
                  type="button"
                  onClick={() => {
                    setRateDraft(String(exchangeRate));
                    setIsEditingRate(true);
                  }}
                  title="Clic para editar el tipo de cambio de referencia"
                  className="text-left font-display text-base font-bold text-[var(--ink)] hover:text-[var(--blue)] transition cursor-pointer tabular-nums"
                >
                  {formatCurrency(exchangeRate, 'ARS')}
                </button>
              )}
            </div>

            <div className="px-4 py-2.5 flex flex-col justify-center">
              <span className="text-xs text-[var(--muted)] font-medium">
                {ES_AR.pipeline.activePipeline} ({pluralize(activeDeals.length, 'negocio')})
              </span>
              <span className="font-display text-xl font-bold text-[var(--ink)] tabular-nums">
                {formatCurrency(totalPipeline, 'USD')}
              </span>
            </div>

            <ActionTooltip label={ES_AR.pipeline.weightedForecastTooltip}>
              <div
                className="px-4 py-2.5 flex flex-col justify-center bg-[var(--blue)]/5 cursor-help"
                title={ES_AR.pipeline.weightedForecastTooltip}
              >
                <span className="text-xs text-[var(--blue)] font-medium flex items-center gap-1">
                  <span>{ES_AR.pipeline.weightedForecast}</span>
                  <HelpCircle size={12} aria-hidden="true" />
                </span>
                <span className="font-display text-xl font-bold text-[var(--blue)] tabular-nums">
                  {formatCurrency(Math.round(weightedPipeline), 'USD')}
                </span>
              </div>
            </ActionTooltip>
          </div>

          <button
            onClick={() => setIsNewDealModalOpen(true)}
            className="w-full sm:w-auto justify-center min-h-[44px] flex items-center gap-2 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2.5 rounded-md text-sm font-semibold transition active:scale-98 cursor-pointer"
          >
            <Plus size={16} />
            {ES_AR.pipeline.newDeal}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 py-4 border-b border-[var(--line)] max-w-7xl mx-auto w-full">
        <div className="relative w-full md:w-80">
          <Search size={15} className="absolute left-3.5 top-3 text-[var(--muted)]" />
          <input
            type="text"
            placeholder="Buscar por negocio o empresa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg pl-9 pr-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)] focus:ring-1 focus:ring-[var(--blue)]"
          />
        </div>

        {/* Representative Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto scrollbar-none">
          <button
            onClick={() => setRepFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 cursor-pointer ${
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
                onClick={() => setRepFilter(u.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 border cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--card)] border-[var(--blue)] text-[var(--blue)] font-semibold ring-1 ring-[var(--blue)]'
                    : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <UserAvatar name={u.name} avatar={u.avatar} size="sm" className="w-5 h-5 text-[11px]" />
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
            className="bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 rounded-lg text-xs text-[var(--ink)] focus:outline-none cursor-pointer shrink-0 ml-1"
          >
            <option value="all">Prioridad: Todas</option>
            <option value="high">Alta</option>
            <option value="medium">Media</option>
            <option value="low">Baja</option>
          </select>
        </div>
      </div>

      {/* Spacious Horizontally Scrollable Kanban Board with @dnd-kit + Portal DragOverlay */}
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
        <div className="w-full overflow-x-auto py-6 pb-12 scrollbar-thin">
          <div className="flex gap-4 min-w-max px-2">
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

        {/* Floating Portal Card Preview: 60fps, never clipped by column overflow, zero CSS lag */}
        <DragOverlay
          dropAnimation={{
            duration: 160,
            easing: 'cubic-bezier(0.2, 0, 0, 1)',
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

      {/* Deal Detail Inspection Drawer / Modal */}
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
        panelClassName="p-6"
      >
        <h3 id="loss-reason-title" className="text-base font-semibold text-rose-600 dark:text-rose-400">
          Registrar motivo de pérdida
        </h3>
        <p className="text-xs text-[var(--muted)] mt-1">
          ¿Por qué no se cerró el negocio con {accounts.find((a) => a.id === lossReasonModalDeal?.accountId)?.name}?
        </p>

        <div className="mt-3">
          <input
            type="text"
            placeholder="Ej. Precio, falta de presupuesto o competidor"
            value={lossReasonInput}
            onChange={(e) => setLossReasonInput(e.target.value)}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-rose-500"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-4">
          <button
            onClick={() => setLossReasonModalDeal(null)}
            className="px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)]"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirmLoss}
            className="px-4 py-2 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700 transition duration-150"
          >
            Confirmar pérdida
          </button>
        </div>
      </Modal>
    </div>
  );
};
