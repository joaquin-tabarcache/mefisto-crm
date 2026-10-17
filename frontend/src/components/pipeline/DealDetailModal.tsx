import React, { useState } from 'react';
import { Deal, Stage, Account, User, Contact, Interaction } from '../../types/crm';
import { formatCurrency, formatPercentage } from '../../lib/utils';
import { ES_AR, formatDecisionRole, pluralize } from '../../i18n/es-AR';
import { crmStorage } from '../../services/storage';
import { Modal } from '../common/Modal';
import { QuoteGeneratorModal } from './QuoteGeneratorModal';
import {
  X,
  Building2,
  User as UserIcon,
  Clock,
  MessageSquare,
  MessageCircle,
  FileText,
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
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const currentStage = stages.find((s) => s.id === deal.stageId);
  const dealInteractions = interactions.filter((i) => i.dealId === deal.id);

  const handleStageSelect = (stageId: string) => {
    const target = stages.find((s) => s.id === stageId);
    if (target?.winProbability === 1.0 && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.65 },
        colors: ['#1D2CE0', '#059669', '#D97706'],
      });
    }
    onMoveStage(deal, stageId);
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
      <div className="flex items-start justify-between pb-4 border-b border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`text-xs px-2.5 py-0.5 rounded font-medium ${
                deal.priority === 'high'
                  ? 'badge-rose'
                  : deal.priority === 'medium'
                  ? 'badge-amber'
                  : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
              }`}
            >
              Prioridad {deal.priority === 'high' ? 'alta' : deal.priority === 'medium' ? 'media' : 'baja'}
            </span>
            <span className="text-xs text-[var(--blue)] font-semibold bg-[var(--blue)]/10 px-2.5 py-0.5 rounded">
              {currentStage?.name}
            </span>
          </div>
          <h2 id="deal-detail-title" className="text-xl lg:text-2xl font-bold text-[var(--ink)] leading-snug">
            {deal.title}
          </h2>
        </div>

        <button
          onClick={onClose}
          aria-label="Cerrar ficha"
          className="p-1.5 rounded text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150"
        >
          <X size={20} />
        </button>
      </div>

      {/* Financial & Probability Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 my-5 p-4 ledger-strip rounded-md">
        <div>
          <span className="text-xs text-[var(--muted)] block font-medium">Monto del negocio</span>
          <span className="font-display text-2xl font-bold text-[var(--ink)] mt-0.5 block tabular-nums">
            {formatCurrency(deal.value, deal.currency || 'USD')}
          </span>
        </div>

        <div>
          <span className="text-xs text-[var(--muted)] block font-medium">Chance de cierre</span>
          <div className="flex items-center gap-2 mt-0.5 tabular-nums">
            <span className="font-display text-2xl font-bold text-[var(--blue)]">
              {deal.calculatedProbability}%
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
            <span>{pluralize(deal.daysInStage, 'día')}</span>
            {currentStage?.slaDays && deal.daysInStage > currentStage.slaDays ? (
              <span className="text-xs px-2 py-0.5 rounded badge-amber">
                {ES_AR.pipeline.stalledBadge}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Client & Stakeholders Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-1">
        <div className="p-4 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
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

        <div className="p-4 bg-[var(--paper)] border border-[var(--line)] rounded-xl">
          <span className="text-xs text-[var(--muted)] block mb-1.5 font-medium">
            Contacto principal
          </span>
          <div className="font-semibold text-base text-[var(--ink)] flex items-center gap-2">
            <UserIcon size={16} className="text-[var(--blue)]" />
            {contact?.name || 'Sin contacto directo'}
          </div>
          <div className="text-xs text-[var(--muted)] mt-1">{contact?.role}</div>
          {contact?.decisionRole && (
            <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-[var(--blue)]/10 text-[var(--blue)] font-medium">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-whatsapp group/wa shadow-xs"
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
            const isCurrent = stg.id === deal.stageId;
            const isWonStage = stg.winProbability === 1.0;
            const isLostStage = stg.winProbability === 0.0;

            return (
              <button
                key={stg.id}
                onClick={() => handleStageSelect(stg.id)}
                className={`p-3 rounded-xl text-left border transition flex flex-col justify-between cursor-pointer ${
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

      {/* Interaction History for this deal */}
      <div className="mt-1 pt-4 border-t border-[var(--line)]">
        <h4 className="text-sm font-semibold text-[var(--ink)] mb-3 flex items-center gap-2">
          <MessageSquare size={16} className="text-[var(--blue)]" />
          {ES_AR.tasks.interactionsTitle} ({dealInteractions.length})
        </h4>

        {dealInteractions.length === 0 ? (
          <div className="text-sm text-[var(--muted)] p-4 bg-[var(--paper)] rounded-xl border border-dashed border-[var(--line)] text-center">
            No hay contactos anotados todavía para este negocio.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 max-h-48 overflow-y-auto">
            {dealInteractions.map((int) => (
              <div
                key={int.id}
                className="p-3 bg-[var(--paper)] border border-[var(--line)] rounded-xl text-sm"
              >
                <div className="flex items-center justify-between font-semibold text-[var(--ink)]">
                  <span>{int.title}</span>
                  <span className="text-xs text-[var(--muted)] font-normal">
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
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold transition cursor-pointer"
        >
          <FileText size={15} />
          <span>Emitir presupuesto PDF</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 border border-[var(--line)] rounded-lg text-sm font-medium text-[var(--ink)] hover:bg-[var(--subtle)] transition duration-150 cursor-pointer"
        >
          Cerrar ficha
        </button>
      </div>

      <QuoteGeneratorModal
        open={isQuoteModalOpen}
        onClose={() => setIsQuoteModalOpen(false)}
        deal={deal}
        account={account}
        contact={contact}
        rep={rep}
        tenantName={crmStorage.getActiveTenant().name}
      />
    </Modal>
  );
};
