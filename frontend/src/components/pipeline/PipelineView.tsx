import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { Deal, Stage, Account, User, Contact, Interaction } from '../../types/crm';
import { formatCurrency, formatPercentage } from '../../lib/utils';
import { DealCard } from './DealCard';
import { DealDetailModal } from './DealDetailModal';
import { Modal } from '../common/Modal';
import {
  Plus,
  TrendingUp,
  Search,
  Layers,
  ArrowRight,
  Filter,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const PipelineView: React.FC = () => {
  const [stages, setStages] = useState<Stage[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [activeUser, setActiveUser] = useState<User | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [repFilter, setRepFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Drag and Drop state
  const [draggedDeal, setDraggedDeal] = useState<Deal | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  // Modals & Detail
  const [selectedDealForDetail, setSelectedDealForDetail] = useState<Deal | null>(null);
  const [isNewDealModalOpen, setIsNewDealModalOpen] = useState(false);
  const [lossReasonModalDeal, setLossReasonModalDeal] = useState<Deal | null>(null);
  const [lossReasonInput, setLossReasonInput] = useState('');

  // New Deal Form State
  const [newDealTitle, setNewDealTitle] = useState('');
  const [newDealValue, setNewDealValue] = useState<number>(45000);
  const [newDealAccountId, setNewDealAccountId] = useState('');
  const [newDealStageId, setNewDealStageId] = useState('stg_prospeccion_calificada');
  const [newDealRepId, setNewDealRepId] = useState('');
  const [newDealPriority, setNewDealPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newDealCloseDate, setNewDealCloseDate] = useState('2026-11-30');

  const refreshData = () => {
    setStages(crmStorage.getStages());
    setDeals(crmStorage.getDeals());
    setAccounts(crmStorage.getAccounts());
    setUsers(crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id));
    setContacts(crmStorage.getContacts());
    setInteractions(crmStorage.getInteractions());
    const currUser = crmStorage.getActiveUser();
    setActiveUser(currUser);
    if (!newDealRepId && currUser) setNewDealRepId(currUser.id);
    if (!newDealAccountId && crmStorage.getAccounts().length > 0) {
      setNewDealAccountId(crmStorage.getAccounts()[0].id);
    }
  };

  useEffect(() => {
    refreshData();
    const unsub = crmStorage.subscribe(refreshData);
    return () => unsub();
  }, []);

  // Drag & Drop Handlers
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

  const handleStageTransition = (deal: Deal, targetStageId: string) => {
    const targetStage = stages.find((s) => s.id === targetStageId);
    if (!targetStage) return;

    if (targetStage.winProbability === 0.0) {
      setLossReasonModalDeal(deal);
      setLossReasonInput('');
      return;
    }

    if (targetStage.winProbability === 1.0) {
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#2323FF', '#10B981', '#F59E0B', '#3B82F6'],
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

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDealTitle || !newDealAccountId) return;

    crmStorage.addDeal({
      accountId: newDealAccountId,
      title: newDealTitle,
      value: Number(newDealValue) || 0,
      stageId: newDealStageId,
      assignedToId: newDealRepId || (activeUser?.id ?? 'user-gerardo'),
      expectedCloseDate: newDealCloseDate,
      priority: newDealPriority,
      tags: ['Nuevo'],
    });

    setIsNewDealModalOpen(false);
    setNewDealTitle('');
    setNewDealValue(45000);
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

  // Pipeline metrics
  const activeDeals = filteredDeals.filter((d) => !d.isClosedWon && !d.isClosedLost);
  const totalPipeline = activeDeals.reduce((sum, d) => sum + d.value, 0);
  const weightedPipeline = activeDeals.reduce((sum, d) => {
    const stage = stages.find((s) => s.id === d.stageId);
    return sum + d.value * (stage ? stage.winProbability : 0.2);
  }, 0);

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-full mx-auto w-full">
      {/* Top Bar: Headline & Quick Stats */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[var(--line)] max-w-7xl mx-auto w-full">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            Pipeline de ventas
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Gestión visual de oportunidades comerciales y seguimiento de etapas.
          </p>
        </div>

        {/* Aggregate Pipeline Badges */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-[var(--card)] border border-[var(--line)] px-4 py-2.5 rounded-lg flex flex-col shadow-xs">
            <span className="text-xs text-[var(--muted)] font-medium">
              Pipeline activo ({activeDeals.length})
            </span>
            <span className="font-display text-xl font-bold text-[var(--ink)]">
              {formatCurrency(totalPipeline)}
            </span>
          </div>

          <div className="bg-[var(--card)] border border-[var(--blue)]/30 px-4 py-2.5 rounded-lg flex flex-col bg-[var(--blue)]/5 shadow-xs">
            <span className="text-xs text-[var(--blue)] font-medium">
              Pronóstico ponderado
            </span>
            <span className="font-display text-xl font-bold text-[var(--blue)]">
              {formatCurrency(weightedPipeline)}
            </span>
          </div>

          <button
            onClick={() => setIsNewDealModalOpen(true)}
            className="flex items-center gap-2 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition active:scale-98"
          >
            <Plus size={16} />
            Nueva oportunidad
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
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 ${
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
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition shrink-0 border ${
                  isSelected
                    ? 'bg-[var(--card)] border-[var(--blue)] text-[var(--blue)] font-semibold ring-1 ring-[var(--blue)]'
                    : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <img src={u.avatar} alt={u.name} className="w-4 h-4 rounded-full object-cover" />
                <span>{u.name.split(' ')[0]}</span>
                <span className="opacity-70 font-semibold">({count})</span>
              </button>
            );
          })}

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 rounded-lg text-xs text-[var(--ink)] focus:outline-none cursor-pointer shrink-0 ml-1"
          >
            <option value="all">Prioridad: Todas</option>
            <option value="high">Alta</option>
            <option value="medium">Media</option>
            <option value="low">Baja</option>
          </select>
        </div>
      </div>

      {/* Spacious Horizontally Scrollable Kanban Board */}
      <div className="w-full overflow-x-auto py-6 pb-12 scrollbar-thin">
        <div className="flex gap-4 min-w-max px-2">
          {stages.map((stage) => {
            const stageDeals = filteredDeals.filter((d) => d.stageId === stage.id);
            const stageValue = stageDeals.reduce((sum, d) => sum + d.value, 0);
            const isDragOver = dragOverStageId === stage.id;
            const isWonStage = stage.winProbability === 1.0;
            const isLostStage = stage.winProbability === 0.0;

            // Hermes V2 uses one accent only. Stage colour is reserved for the
            // two terminal states, which are genuinely semantic.
            const accentClass = isWonStage
              ? 'bg-emerald-500'
              : isLostStage
              ? 'bg-rose-500'
              : 'bg-[var(--blue)]';

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={(e) => handleDragLeave(e, stage.id)}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`flex flex-col w-[320px] min-w-[320px] bg-[var(--paper)] border rounded-xl transition-all duration-150 overflow-hidden ${
                  isDragOver
                    ? 'border-[var(--blue)] ring-2 ring-[var(--blue)]/40 bg-blue-500/5 scale-[1.01]'
                    : 'border-[var(--line)]'
                }`}
              >
                {/* Column Top Accent Line */}
                <div className={`h-1 w-full ${accentClass}`} />

                {/* Column Header */}
                <div className="p-4 bg-[var(--card)] border-b border-[var(--line)] flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--ink)]">
                        {stage.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold bg-[var(--subtle)] px-2.5 py-0.5 rounded-full text-[var(--muted)]">
                      {stageDeals.length}
                    </span>
                  </div>

                  {/* Stage Metrics */}
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--line)]/50">
                    <span className="font-bold text-sm text-[var(--ink)]">
                      {formatCurrency(stageValue)}
                    </span>
                    <span className="text-xs text-[var(--blue)] font-semibold">
                      {formatPercentage(stage.winProbability)}
                    </span>
                  </div>
                </div>

                {/* Cards Container (Drop Zone) */}
                <div className="p-3 flex-1 flex flex-col gap-3 min-h-[440px] overflow-y-auto max-h-[700px]">
                  {/* Dropzone visual hint when dragging over */}
                  {isDragOver && (
                    <div className="py-3 px-4 border-2 border-dashed border-[var(--blue)] bg-blue-500/10 rounded-lg text-center text-xs font-semibold text-[var(--blue)] animate-pulse">
                      Soltar aquí en {stage.name}
                    </div>
                  )}

                  {stageDeals.length === 0 && !isDragOver ? (
                    <div className="h-40 flex flex-col items-center justify-center border-2 border-dashed border-[var(--line)] rounded-lg text-xs text-[var(--muted)]">
                      <Layers size={22} className="mb-1.5 opacity-40" />
                      <span>Sin oportunidades</span>
                    </div>
                  ) : (
                    stageDeals.map((deal) => {
                      const account = accounts.find((a) => a.id === deal.accountId);
                      const rep = users.find((u) => u.id === deal.assignedToId);
                      const contact = contacts.find((c) => c.accountId === deal.accountId);

                      return (
                        <DealCard
                          key={deal.id}
                          deal={deal}
                          stage={stage}
                          account={account}
                          rep={rep}
                          contact={contact}
                          onDragStart={handleDragStart}
                          onDragEnd={handleDragEnd}
                          onClick={(d) => setSelectedDealForDetail(d)}
                          onAdvanceStage={handleAdvanceToNextStage}
                        />
                      );
                    })
                  )}

                  {/* Quick Add Button inside Column */}
                  {!isWonStage && !isLostStage && (
                    <button
                      onClick={() => openNewDealInStage(stage.id)}
                      className="w-full py-2.5 border border-dashed border-[var(--line)] hover:border-[var(--blue)] hover:text-[var(--blue)] text-[var(--muted)] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition bg-transparent hover:bg-[var(--card)]"
                    >
                      <Plus size={14} /> Añadir oportunidad
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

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

      {/* New Deal Modal */}
      <Modal
        open={isNewDealModalOpen}
        onClose={() => setIsNewDealModalOpen(false)}
        labelledBy="new-deal-title"
        maxWidthClass="max-w-md"
        panelClassName="p-6"
      >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <h2 id="new-deal-title" className="text-lg font-semibold text-[var(--ink)]">
                Nueva oportunidad comercial
              </h2>
              <button
                onClick={() => setIsNewDealModalOpen(false)}
                aria-label="Cerrar"
                className="text-[var(--muted)] hover:text-[var(--ink)] p-1 rounded-md"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateDeal} className="flex flex-col gap-4 mt-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Nombre de la oportunidad *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Implementación ERP Cloud Q4"
                  value={newDealTitle}
                  onChange={(e) => setNewDealTitle(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Valor estimado ($ USD)
                  </label>
                  <input
                    type="number"
                    min="1000"
                    step="1000"
                    value={newDealValue}
                    onChange={(e) => setNewDealValue(Number(e.target.value))}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Prioridad
                  </label>
                  <select
                    value={newDealPriority}
                    onChange={(e) => setNewDealPriority(e.target.value as any)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  >
                    <option value="high">Alta</option>
                    <option value="medium">Media</option>
                    <option value="low">Baja</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Cliente o empresa *
                </label>
                <select
                  value={newDealAccountId}
                  onChange={(e) => setNewDealAccountId(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.industry})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Etapa inicial
                  </label>
                  <select
                    value={newDealStageId}
                    onChange={(e) => setNewDealStageId(e.target.value)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  >
                    {stages.map((stg) => (
                      <option key={stg.id} value={stg.id}>
                        {stg.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Responsable
                  </label>
                  <select
                    value={newDealRepId}
                    onChange={(e) => setNewDealRepId(e.target.value)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Cierre estimado
                </label>
                <input
                  type="date"
                  value={newDealCloseDate}
                  onChange={(e) => setNewDealCloseDate(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)] mt-2">
                <button
                  type="button"
                  onClick={() => setIsNewDealModalOpen(false)}
                  className="px-4 py-2 border border-[var(--line)] rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white rounded-lg text-sm font-semibold transition duration-150"
                >
                  Crear oportunidad
                </button>
              </div>
            </form>
      </Modal>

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
              ¿Por qué no prosperó la oportunidad con {accounts.find((a) => a.id === lossReasonModalDeal?.accountId)?.name}?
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
