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
    ? 'bg-emerald-600'
    : isLostStage
    ? 'bg-rose-600'
    : stage.order === 1
    ? 'bg-[var(--blue)]'
    : stage.order === 2
    ? 'bg-indigo-500'
    : stage.order === 3
    ? 'bg-purple-500'
    : 'bg-amber-500';

  return (
    <div
      ref={setNodeRef}
      onDragOver={(e) => onNativeDragOver(e, stage.id)}
      onDragLeave={(e) => onNativeDragLeave(e, stage.id)}
      onDrop={(e) => onNativeDrop(e, stage.id)}
      className={`min-w-[320px] max-w-[340px] flex-1 bg-[var(--paper)] border rounded-xl flex flex-col transition-colors duration-150 overflow-hidden shadow-xs ${
        isDragOver
          ? 'border-[var(--blue)] ring-2 ring-[var(--blue)]/40 bg-blue-500/5'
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
            {formatCurrency(stageValue, 'USD')}
          </span>
          <span className="text-xs text-[var(--blue)] font-semibold" title="Chance base de esta etapa">
            {formatPercentage(stage.winProbability)}
          </span>
        </div>
      </div>

      {/* Cards Container (Drop Zone) */}
      <div className="p-3 flex-1 flex flex-col gap-3 min-h-[440px] overflow-y-auto max-h-[700px]">
        {/* Dropzone visual hint when dragging over (tested by qa-frontend.mjs) */}
        {isDragOver && (
          <div className="py-3 px-4 border-2 border-dashed border-[var(--blue)] bg-blue-500/10 rounded-lg text-center text-xs font-semibold text-[var(--blue)] select-none">
            Soltar aquí en {stage.name}
          </div>
        )}

        {stageDeals.length === 0 && !isDragOver ? (
          <div className="h-40 flex flex-col items-center justify-center border-2 border-dashed border-[var(--line)] rounded-lg text-xs text-[var(--muted)] select-none">
            <Layers size={22} className="mb-1.5 opacity-40" />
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
            className="w-full py-2.5 border border-dashed border-[var(--line)] hover:border-[var(--blue)] hover:text-[var(--blue)] text-[var(--muted)] rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition bg-transparent hover:bg-[var(--card)] cursor-pointer"
          >
            <Plus size={14} /> {ES_AR.pipeline.quickAdd}
          </button>
        )}
      </div>
    </div>
  );
};
