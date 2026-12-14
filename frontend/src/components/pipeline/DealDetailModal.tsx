import React, { useState } from 'react';
import {
  Deal,
  Stage,
  Account,
  User,
  Contact,
  Interaction,
  DealPriority,
  InteractionType,
} from '../../types/crm';
import { formatCurrency, formatPercentage } from '../../lib/utils';
import { ES_AR, formatDecisionRole, pluralize } from '../../i18n/es-AR';
import { useCrmStore } from '../../store/crmStore';
import { Modal } from '../common/Modal';
import { QuoteGeneratorModal } from './QuoteGeneratorModal';
import { toast } from '../ui/sonner';
import {
  X,
  Building2,
  User as UserIcon,
  Clock,
  MessageSquare,
  MessageCircle,
  FileText,
  Pencil,
  Trash2,
  Plus,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface DealDetailModalProps {
  deal: Deal;
  stages: Stage[];
  account?: Account;
  rep?: User;
  contact?: Contact;
  interactions: Interaction[];
  onClose: () => void;
  onMoveStage: (deal: Deal, stageId: string) => void;
}

export const DealDetailModal: React.FC<DealDetailModalProps> = ({
  deal,
  stages,
  account,
  rep,
  contact,
  interactions,
  onClose,
  onMoveStage,
}) => {
  const {
    deals: storeDeals,
    users,
    activeUser,
    activeTenant,
    interactions: storeInteractions,
    saveDeal,
    deleteDeal,
    addInteraction,
  } = useCrmStore();

  const liveDeal = storeDeals.find((d) => d.id === deal.id) || deal;
  const liveRep = users.find((u) => u.id === liveDeal.assignedToId) || rep;

  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);

  // Inline Edit Deal state
  const [isEditingDeal, setIsEditingDeal] = useState(false);
  const [editTitle, setEditTitle] = useState(liveDeal.title);
  const [editValue, setEditValue] = useState(liveDeal.value);
  const [editCurrency, setEditCurrency] = useState<'USD' | 'ARS'>(liveDeal.currency || 'USD');
  const [editPriority, setEditPriority] = useState<DealPriority>(liveDeal.priority);
  const [editRepId, setEditRepId] = useState(liveDeal.assignedToId);
  const [editCloseDate, setEditCloseDate] = useState(liveDeal.expectedCloseDate);

  // 2-step inline Delete Deal confirm
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Quick "+ Anotar contacto" inline form
  const [showQuickLog, setShowQuickLog] = useState(false);
  const [logType, setLogType] = useState<InteractionType>('call');
  const [logTitle, setLogTitle] = useState('');
  const [logContent, setLogContent] = useState('');

  const currentStage = stages.find((s) => s.id === liveDeal.stageId);
  const allInteractions = storeInteractions.length > 0 ? storeInteractions : interactions;
  const dealInteractions = allInteractions.filter((i) => i.dealId === liveDeal.id);

  const openEditForm = () => {
    setEditTitle(liveDeal.title);
    setEditValue(liveDeal.value);
    setEditCurrency(liveDeal.currency || 'USD');
    setEditPriority(liveDeal.priority);
    setEditRepId(liveDeal.assignedToId);
    setEditCloseDate(liveDeal.expectedCloseDate);
    setConfirmDelete(false);
    setIsEditingDeal(true);
  };

  const handleSaveDealEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (trimmedTitle.length < 3) {
      toast.error('El título del negocio debe tener al menos 3 caracteres.');
      return;
    }
    if (!Number.isFinite(editValue) || editValue < 0) {
      toast.error('Ingresá un monto válido.');
      return;
    }

    await saveDeal({
      ...liveDeal,
      title: trimmedTitle,
      value: editValue,
      currency: editCurrency,
      priority: editPriority,
      assignedToId: editRepId || liveDeal.assignedToId,
      expectedCloseDate: editCloseDate || liveDeal.expectedCloseDate,
    });
    setIsEditingDeal(false);
    toast.success('Negocio actualizado correctamente');
  };

  const handleConfirmDeleteDeal = async () => {
    await deleteDeal(liveDeal.id);
    toast.success(`Negocio "${liveDeal.title}" eliminado`);
    onClose();
  };

  const handleQuickLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = logTitle.trim();
    if (cleanTitle.length < 2) {
      toast.error('Ingresá un título breve para el contacto.');
      return;
    }
    await addInteraction({
      accountId: liveDeal.accountId,
      dealId: liveDeal.id,
      contactId: contact?.id,
      type: logType,
      title: cleanTitle,
      content: logContent.trim() || 'Contacto registrado desde la ficha del negocio.',
      authorId: activeUser?.id || liveDeal.assignedToId,
      sentimentRating: 'positive',
    });
    setLogTitle('');
    setLogContent('');
    setShowQuickLog(false);
    toast.success('Contacto anotado en el historial del negocio');
  };

  const handleStageSelect = (stageId: string) => {
    const target = stages.find((s) => s.id === stageId);
    if (
      target?.winProbability === 1.0 &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#1D2CE0', '#059669', '#D97706'],
      });
    }
    onMoveStage(liveDeal, stageId);
  };

  return (
    <Modal
      open
      onClose={onClose}
      labelledBy="deal-detail-title"
      maxWidthClass="max-w-2xl"
      panelClassName="p-6 flex flex-col max-h-[90vh] overflow-y-auto"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--line)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span
              className={`text-xs px-2.5 py-0.5 rounded font-medium ${
                liveDeal.priority === 'high'
                  ? 'badge-rose'
                  : liveDeal.priority === 'medium'
                  ? 'badge-amber'
                  : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
              }`}
            >
              Prioridad{' '}
              {liveDeal.priority === 'high'
                ? 'alta'
                : liveDeal.priority === 'medium'
                ? 'media'
                : 'baja'}
            </span>
            <span className="text-xs text-[var(--blue)] font-semibold bg-[var(--blue)]/10 px-2.5 py-0.5 rounded">
              {currentStage?.name}
            </span>
            {liveRep && (
              <span className="text-xs text-[var(--muted)]">
                Resp.: <strong className="text-[var(--ink)]">{liveRep.name}</strong>
              </span>
            )}
          </div>
          <h2 id="deal-detail-title" className="text-xl lg:text-2xl font-bold text-[var(--ink)] leading-snug">
            {liveDeal.title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isEditingDeal && !confirmDelete && (
            <>
              <button
                type="button"
                onClick={openEditForm}
                aria-label="Editar negocio"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] hover:border-[var(--blue)] text-xs font-semibold text-[var(--ink)] transition cursor-pointer"
              >
                <Pencil size={13} />
                <span className="hidden sm:inline">Editar</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Eliminar negocio"
                className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-rose-600 hover:border-rose-400 transition cursor-pointer"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha"
            className="p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150 cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* 2-step Inline Delete Confirmation Banner */}
      {confirmDelete && (
        <div className="mt-4 p-3.5 rounded-md border border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-rose-800 dark:text-rose-200">
            ¿Eliminar definitivamente "{liveDeal.title}" del embudo?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleConfirmDeleteDeal()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Check size={13} /> Sí, eliminar
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Inline Edit Form */}
      {isEditingDeal && (
        <form
          onSubmit={(e) => void handleSaveDealEdit(e)}
          className="mt-4 p-4 rounded-md bg-[var(--paper)] border border-[var(--blue)]/40 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--ink)]">Editar datos del negocio</span>
            <button
              type="button"
              onClick={() => setIsEditingDeal(false)}
              className="text-[var(--muted)] hover:text-[var(--ink)] text-xs cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div>
            <label htmlFor="edit-deal-title" className="block font-semibold text-[var(--ink)] mb-1">
              Título *
            </label>
            <input
              id="edit-deal-title"
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="edit-deal-currency" className="block font-semibold text-[var(--ink)] mb-1">
                Moneda
              </label>
              <select
                id="edit-deal-currency"
                value={editCurrency}
                onChange={(e) => setEditCurrency(e.target.value as 'USD' | 'ARS')}
                className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md px-2 py-1.5 text-xs text-[var(--ink)]"
              >
                <option value="USD">USD (US$)</option>
                <option value="ARS">ARS ($)</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-deal-value" className="block font-semibold text-[var(--ink)] mb-1">
                Monto
              </label>
              <input
                id="edit-deal-value"
                type="number"
                min={0}
                value={editValue}
                onChange={(e) => setEditValue(Number(e.target.value) || 0)}
                className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md px-2.5 py-1.5 text-xs text-[var(--ink)] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="edit-deal-priority" className="block font-semibold text-[var(--ink)] mb-1">
                Prioridad
              </label>
              <select
                id="edit-deal-priority"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as DealPriority)}
                className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md px-2 py-1.5 text-xs text-[var(--ink)]"
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="edit-deal-rep" className="block font-semibold text-[var(--ink)] mb-1">
                Responsable
              </label>
              <select
                id="edit-deal-rep"
                value={editRepId}
                onChange={(e) => setEditRepId(e.target.value)}
                className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md px-2 py-1.5 text-xs text-[var(--ink)]"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-deal-close" className="block font-semibold text-[var(--ink)] mb-1">
                Cierre estimado
              </label>
              <input
                id="edit-deal-close"
                type="date"
                value={editCloseDate}
                onChange={(e) => setEditCloseDate(e.target.value)}
                className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md px-2.5 py-1.5 text-xs text-[var(--ink)] tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingDeal(false)}
              className="px-3 py-1.5 rounded-md border border-[var(--line)] bg-[var(--card)] text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold cursor-pointer"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      )}

      {/* Financial & Probability Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-5 p-4 ledger-strip rounded-md">
        <div>
          <span className="text-xs text-[var(--muted)] block font-medium">Monto del negocio</span>
          <span className="font-display text-2xl font-bold text-[var(--ink)] mt-0.5 block tabular-nums">
            {formatCurrency(liveDeal.value, liveDeal.currency || 'USD')}
          </span>
        </div>

        <div>
          <span className="text-xs text-[var(--muted)] block font-medium">Chance de cierre</span>
          <div className="flex items-center gap-2 mt-0.5 tabular-nums">
            <span className="font-display text-2xl font-bold text-[var(--blue)]">
              {liveDeal.calculatedProbability}%
            </span>
            <span className="text-xs text-[var(--muted)]">
              (Base: {formatPercentage(currentStage?.winProbability || 0)})
            </span>
          </div>
        </div>

        <div>
          <span className="text-xs text-[var(--muted)] block font-medium">Tiempo en esta etapa</span>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-base font-semibold text-[var(--ink)] tabular-nums">
            <Clock size={16} className="text-[var(--muted)]" />
            <span>{pluralize(liveDeal.daysInStage, 'día')}</span>
            {currentStage?.slaDays && liveDeal.daysInStage > currentStage.slaDays ? (
              <span className="text-xs px-2 py-0.5 rounded badge-amber">
                {ES_AR.pipeline.stalledBadge}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Client & Stakeholders Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-1">
        <div className="p-4 bg-[var(--paper)] border border-[var(--line)] rounded-md">
          <span className="text-xs text-[var(--muted)] block mb-1.5 font-medium">
            Empresa / Cliente
          </span>
          <div className="font-semibold text-base text-[var(--ink)] flex items-center gap-2">
            <Building2 size={16} className="text-[var(--blue)]" />
            {account?.name || 'Cliente sin asignar'}
          </div>
          <div className="text-xs text-[var(--muted)] mt-1">{account?.industry}</div>
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-2">
            {ES_AR.accounts.healthScore}: {account?.healthScore}%
          </div>
        </div>

        <div className="p-4 bg-[var(--paper)] border border-[var(--line)] rounded-md">
          <span className="text-xs text-[var(--muted)] block mb-1.5 font-medium">
            Contacto principal
          </span>
          <div className="font-semibold text-base text-[var(--ink)] flex items-center gap-2">
            <UserIcon size={16} className="text-[var(--blue)]" />
            {contact?.name || 'Sin contacto directo'}
          </div>
          <div className="text-xs text-[var(--muted)] mt-1">{contact?.role}</div>
          {contact?.decisionRole && (
            <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded bg-[var(--blue)]/10 text-[var(--blue)] font-medium">
              {formatDecisionRole(contact.decisionRole)}
            </span>
          )}
          {contact?.phone && (
            <div className="mt-3 pt-2.5 border-t border-[var(--line)] flex items-center justify-between">
              <span className="text-xs text-[var(--muted)]">{contact.phone}</span>
              <a
                href={`https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Enviar mensaje por WhatsApp a ${contact.name}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold btn-whatsapp group/wa shadow-xs"
              >
                <MessageCircle
                  size={13}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover/wa:scale-115 group-hover/wa:-rotate-12"
                />
                <span>WhatsApp</span>
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Stage Navigation Stepper (Move deal with 1-click) */}
      <div className="my-5 pt-5 border-t border-[var(--line)]">
        <span className="text-sm font-semibold text-[var(--ink)] block mb-3">
          Mover a otra etapa del embudo:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {stages.map((stg) => {
            const isCurrent = stg.id === liveDeal.stageId;
            const isWonStage = stg.winProbability === 1.0;
            const isLostStage = stg.winProbability === 0.0;

            return (
              <button
                key={stg.id}
                type="button"
                onClick={() => handleStageSelect(stg.id)}
                className={`p-3 rounded-md text-left border transition flex flex-col justify-between cursor-pointer ${
                  isCurrent
                    ? 'bg-[var(--blue)] text-white border-[var(--blue)] font-semibold shadow-sm'
                    : isWonStage
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20'
                    : isLostStage
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-800 dark:text-rose-300 hover:bg-rose-500/20'
                    : 'bg-[var(--paper)] border-[var(--line)] text-[var(--ink)] hover:border-[var(--blue)]'
                }`}
              >
                <span className="truncate block text-sm font-medium">{stg.name}</span>
                <span className="text-xs opacity-80 mt-1 block">
                  {formatPercentage(stg.winProbability)} chance
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interaction History + Quick "+ Anotar contacto" form */}
      <div className="mt-1 pt-4 border-t border-[var(--line)]">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-sm font-semibold text-[var(--ink)] flex items-center gap-2">
            <MessageSquare size={16} className="text-[var(--blue)]" />
            {ES_AR.tasks.interactionsTitle} ({dealInteractions.length})
          </h4>
          <button
            type="button"
            onClick={() => setShowQuickLog((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--blue)] hover:underline cursor-pointer"
          >
            <Plus size={13} />
            <span>{showQuickLog ? 'Cerrar formulario' : 'Anotar contacto'}</span>
          </button>
        </div>

        {showQuickLog && (
          <form
            onSubmit={(e) => void handleQuickLogSubmit(e)}
            className="mb-3 p-3 rounded-md bg-[var(--paper)] border border-[var(--blue)]/40 space-y-2.5 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={logType}
                onChange={(e) => setLogType(e.target.value as InteractionType)}
                aria-label="Canal de contacto"
                className="bg-[var(--card)] border border-[var(--line)] rounded px-2 py-1.5 text-xs text-[var(--ink)]"
              >
                <option value="call">Llamada</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Correo</option>
                <option value="meeting">Reunión</option>
                <option value="note">Nota interna</option>
              </select>
              <input
                type="text"
                value={logTitle}
                onChange={(e) => setLogTitle(e.target.value)}
                placeholder="Resumen breve del contacto *"
                aria-label="Resumen del contacto"
                className="sm:col-span-2 bg-[var(--card)] border border-[var(--line)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              />
            </div>
            <textarea
              rows={2}
              value={logContent}
              onChange={(e) => setLogContent(e.target.value)}
              placeholder="Acuerdos, próximos pasos o notas..."
              aria-label="Detalle del contacto"
              className="w-full bg-[var(--card)] border border-[var(--line)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowQuickLog(false)}
                className="px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--card)] text-xs text-[var(--ink)] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3 py-1 rounded bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold cursor-pointer"
              >
                Guardar contacto
              </button>
            </div>
          </form>
        )}

        {dealInteractions.length === 0 ? (
          <div className="text-sm text-[var(--muted)] p-4 bg-[var(--paper)] rounded-md border border-dashed border-[var(--line)] text-center">
            No hay contactos anotados todavía para este negocio.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 max-h-48 overflow-y-auto">
            {dealInteractions.map((int) => (
              <div
                key={int.id}
                className="p-3 bg-[var(--paper)] border border-[var(--line)] rounded-md text-sm"
              >
                <div className="flex items-center justify-between font-semibold text-[var(--ink)]">
                  <span>{int.title}</span>
                  <span className="text-xs text-[var(--muted)] font-normal tabular-nums">
                    {new Date(int.createdAt).toLocaleDateString('es-AR')}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">{int.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-5 mt-5 border-t border-[var(--line)]">
        <button
          type="button"
          onClick={() => setIsQuoteModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold transition cursor-pointer"
        >
          <FileText size={15} />
          <span>Emitir presupuesto PDF</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 border border-[var(--line)] rounded-md text-sm font-medium text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150 cursor-pointer"
        >
          Cerrar ficha
        </button>
      </div>

      <QuoteGeneratorModal
        open={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        deal={liveDeal}
        account={account}
        contact={contact}
        rep={liveRep}
        tenantName={activeTenant?.name || 'Mefisto CRM'}
      />
    </Modal>
  );
};
