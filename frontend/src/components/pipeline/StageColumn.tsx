import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Deal, Stage, Account, User, Contact } from '../../types/crm';
import { formatCurrency, formatPercentage, toUsdEquivalent } from '../../lib/utils';
import { ES_AR } from '../../i18n/es-AR';
import { DealCard } from './DealCard';
import { Layers, Plus } from 'lucide-react';

interface StageColumnProps {
  stage: Stage;
  stages: Stage[];
  stageDeals: Deal[];
  accounts: Account[];
  users: User[];
  contacts: Contact[];
  exchangeRate?: number;
  nativeDragOverStageId: string | null;
  onNativeDragStart: (e: React.DragEvent, deal: Deal) => void;
  onNativeDragEnd: (e: React.DragEvent) => void;
  onNativeDragOver: (e: React.DragEvent, stageId: string) => void;
  onNativeDragLeave: (e: React.DragEvent, stageId: string) => void;
  onNativeDrop: (e: React.DragEvent, stageId: string) => void;
  onSelectDeal: (deal: Deal) => void;
  onAdvanceStage: (deal: Deal) => void;
  onMoveStage: (deal: Deal, targetStageId: string) => void;
  onQuickAdd: (stageId: string) => void;
}

export const StageColumn: React.FC<StageColumnProps> = ({
  stage,
  stages,
  stageDeals,
  accounts,
  users,
  contacts,
  exchangeRate,
  nativeDragOverStageId,
  onNativeDragStart,
  onNativeDragEnd,
  onNativeDragOver,
  onNativeDragLeave,
  onNativeDrop,
  onSelectDeal,
  onAdvanceStage,
  onMoveStage,
  onQuickAdd,
}) => {
  const { setNodeRef, isOver: isDndOver } = useDroppable({
    id: stage.id,
    data: { type: 'stage', stage },
  });

  const isDragOver = nativeDragOverStageId === stage.id || isDndOver;
  const stageValue = stageDeals.reduce(
    (sum, d) => sum + toUsdEquivalent(d.value, d.currency || 'USD', exchangeRate),
    0
  );

  const isWonStage = stage.winProbability === 1.0;
  const isLostStage = stage.winProbability === 0.0;

  const accentClass = isWonStage
    ? 'bg-[#059669]'
    : isLostStage
    ? 'bg-[#991B1B] dark:bg-[#FCA5A5]'
    : stage.order === 1
    ? 'bg-[var(--muted)]'
    : stage.order === 2
    ? 'bg-[var(--ink)]/70'
    : stage.order === 3
    ? 'bg-[var(--blue)]/75'
    : 'bg-[var(--blue)]';

  return (
    <div
      ref={setNodeRef}
      onDragOver={(e) => onNativeDragOver(e, stage.id)}
      onDragLeave={(e) => onNativeDragLeave(e, stage.id)}
      onDrop={(e) => onNativeDrop(e, stage.id)}
      className={`w-[296px] shrink-0 bg-[var(--paper)] border rounded-md flex flex-col transition-[border-color,background-color,box-shadow] duration-150 overflow-hidden ${
        isDragOver
          ? 'border-[var(--blue)] ring-1 ring-[var(--blue)]/40 bg-[var(--blue)]/[0.04]'
          : 'border-[var(--line)]'
      }`}
    >
      {/* Column Top Accent Hairline */}
      <div className={`h-[3px] w-full ${accentClass}`} />

      {/* Column Header */}
      <div className="px-3.5 py-3 bg-[var(--card)] border-b border-[var(--line)] flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-sm text-[var(--ink)] truncate">
            {stage.name}
          </span>
          <span className="text-xs font-semibold bg-[var(--subtle)] border border-[var(--line)] px-2 py-0.5 rounded text-[var(--ink)] tabular-nums leading-none shrink-0">
            {stageDeals.length}
          </span>
        </div>

        {/* Stage Metrics */}
        <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--line)]/60 tabular-nums">
          <span className="font-display font-bold text-sm text-[var(--ink)]">
            {formatCurrency(Math.round(stageValue), 'USD')}
          </span>
          <span className="text-xs text-[var(--blue)] font-semibold" title="Chance base de esta etapa">
            {formatPercentage(stage.winProbability)}
          </span>
        </div>
      </div>

      {/* Cards Container (Drop Zone) */}
      <div className="p-2.5 flex-1 flex flex-col gap-2.5 min-h-[380px] overflow-y-auto max-h-[680px]">
        {/* Dropzone visual hint when dragging over */}
        {isDragOver && (
          <div className="py-2.5 px-3 border border-dashed border-[var(--blue)] bg-[var(--blue)]/10 rounded-md text-center text-xs font-semibold text-[var(--blue)] select-none animate-card-enter">
            Soltar aquí en {stage.name}
          </div>
        )}

        {stageDeals.length === 0 && !isDragOver ? (
          <div className="h-36 flex flex-col items-center justify-center border border-dashed border-[var(--line)] rounded-md text-xs text-[var(--muted)] select-none">
            <Layers size={20} className="mb-1.5 opacity-40" aria-hidden="true" />
            <span>{ES_AR.pipeline.emptyStage}</span>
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
                allStages={stages}
                account={account}
                rep={rep}
                contact={contact}
                onDragStart={onNativeDragStart}
                onDragEnd={onNativeDragEnd}
                onClick={onSelectDeal}
                onAdvanceStage={onAdvanceStage}
                onMoveStage={onMoveStage}
              />
            );
          })
        )}

        {/* Quick Add Button inside Column */}
        {!isWonStage && !isLostStage && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd(stage.id);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full py-2 border border-dashed border-[var(--line)] hover:border-[var(--blue)] hover:text-[var(--blue)] text-[var(--muted)] rounded-md text-xs font-medium flex items-center justify-center gap-1.5 btn-press bg-transparent hover:bg-[var(--card)] cursor-pointer"
          >
            <Plus size={13} aria-hidden="true" /> {ES_AR.pipeline.quickAdd}
          </button>
        )}
      </div>
    </div>
  );
};
