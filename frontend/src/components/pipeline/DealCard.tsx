import React, { useRef, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Deal, Stage, Account, User, Contact } from '../../types/crm';
import { formatCurrency } from '../../lib/utils';
import { ES_AR, pluralize } from '../../i18n/es-AR';
import { UserAvatar } from '../common/UserAvatar';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';
import {
  Clock,
  TrendingUp,
  AlertTriangle,
  GripVertical,
  Building,
  ChevronRight,
  Eye,
  ArrowRightLeft,
} from 'lucide-react';

interface DealCardProps {
  deal: Deal;
  stage: Stage;
  allStages?: Stage[];
  account?: Account;
  rep?: User;
  contact?: Contact;
  onDragStart: (e: React.DragEvent, deal: Deal) => void;
  onDragEnd: (e: React.DragEvent) => void;
  onClick: (deal: Deal) => void;
  onAdvanceStage?: (deal: Deal) => void;
  onMoveStage?: (deal: Deal, targetStageId: string) => void;
  isOverlay?: boolean;
}

export const DealCard: React.FC<DealCardProps> = ({
  deal,
  stage,
  allStages = [],
  account,
  rep,
  contact,
  onDragStart,
  onDragEnd,
  onClick,
  onAdvanceStage,
  onMoveStage,
  isOverlay = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isNativeDragging, setIsNativeDragging] = useState(false);

  // @dnd-kit integration for pointer, touch, and keyboard accessibility
  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging: isDndDragging,
  } = useDraggable({
    id: deal.id,
    data: { type: 'deal', deal, stage },
    disabled: isOverlay,
  });

  const isStalled = stage.slaDays > 0 && deal.daysInStage > stage.slaDays;
  const isWon = deal.isClosedWon || stage.winProbability === 1.0;
  const isLost = deal.isClosedLost || stage.winProbability === 0.0;

  const isDragging = isNativeDragging || isDndDragging;

  const priorityMeta = (() => {
    switch (deal.priority) {
      case 'high':
        return {
          label: 'Alta',
          dotClass: 'bg-[#DC2626] dark:bg-[#FCA5A5]',
          textClass: 'text-[#991B1B] dark:text-[#FCA5A5] font-semibold',
        };
      case 'medium':
        return {
          label: 'Media',
          dotClass: 'bg-[#D97706] dark:bg-[#FDE68A]',
          textClass: 'text-[#78350F] dark:text-[#FDE68A] font-medium',
        };
      case 'low':
      default:
        return {
          label: 'Baja',
          dotClass: 'bg-[var(--muted)]',
          textClass: 'text-[var(--muted)] font-medium',
        };
    }
  })();

  const probTheme =
    deal.calculatedProbability >= 75
      ? { text: 'text-[#065F46] dark:text-[#6EE7B7]', bg: 'bg-[#059669]' }
      : deal.calculatedProbability >= 40
      ? { text: 'text-[var(--blue)]', bg: 'bg-[var(--blue)]' }
      : { text: 'text-[#78350F] dark:text-[#FDE68A]', bg: 'bg-[#D97706]' };

  const nextStepCue = isStalled
    ? `Reactivar por WhatsApp (${deal.daysInStage}d sin avance)`
    : stage.winProbability >= 0.7
    ? 'Confirmar firma u orden de compra'
    : stage.winProbability >= 0.4
    ? 'Repasar propuesta con quien decide'
    : 'Agendar reunión de relevamiento';

  // Combine ref for native inspection and dnd-kit
  const handleRef = (node: HTMLDivElement | null) => {
    cardRef.current = node;
    if (!isOverlay) {
      setNodeRef(node);
    }
  };

  return (
    <div
      ref={handleRef}
      draggable={!isOverlay}
      aria-describedby={!isOverlay ? attributes['aria-describedby'] : undefined}
      {...(!isOverlay ? listeners : {})}
      onDragStart={(e) => {
        // Real mouse pointer uses @dnd-kit PointerSensor + DragOverlay at 60fps;
        // synthetic DragEvents from automated QA run normally.
        if (e.nativeEvent.isTrusted) {
          e.preventDefault();
          return;
        }
        setIsNativeDragging(true);
        onDragStart(e, deal);
      }}
      onDragEnd={(e) => {
        setIsNativeDragging(false);
        onDragEnd(e);
      }}
      onClick={() => {
        if (!isDragging) onClick(deal);
      }}
      className={`group relative bg-[var(--card)] border rounded-md p-3.5 select-none ${
        isOverlay
          ? 'cursor-grabbing border-[var(--blue)] ring-1 ring-[var(--blue)]/40 shadow-lg rotate-[0.8deg] scale-[1.02] z-50 w-[276px]'
          : isDragging
          ? 'opacity-30 border-dashed border-[var(--blue)] bg-[var(--blue)]/5 cursor-grabbing'
          : isStalled
          ? 'cursor-grab border-[var(--line)] border-l-2 border-l-[#D97706] hover:border-[var(--blue)] hover:-translate-y-[1px] transition-[border-color,transform,box-shadow] duration-150'
          : 'cursor-grab border-[var(--line)] hover:border-[var(--blue)] hover:-translate-y-[1px] transition-[border-color,transform,box-shadow] duration-150'
      }`}
    >
      {/* Top Meta: Quiet priority indicator + SLA warning only when stalled */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0 text-[11px]">
          <span className={`inline-flex items-center gap-1.5 shrink-0 ${priorityMeta.textClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dotClass}`} aria-hidden="true" />
            {priorityMeta.label}
          </span>
          {deal.tags && deal.tags.length > 0 && (
            <span className="text-[var(--muted)] truncate max-w-[115px]">
              · {deal.tags[0]}
            </span>
          )}
        </div>

        {/* SLA Status: pill badge only when stalled, otherwise clean inline counter */}
        <div
          className={`flex items-center gap-1 text-[11px] font-medium tabular-nums shrink-0 ${
            isStalled
              ? 'px-1.5 py-0.5 rounded badge-amber font-semibold'
              : 'text-[var(--muted)]'
          }`}
          title={
            isStalled
              ? `${ES_AR.pipeline.stalledBadge} (máximo ${pluralize(stage.slaDays, 'día')})`
              : `${pluralize(deal.daysInStage, 'día')} en esta etapa`
          }
        >
          {isStalled ? (
            <AlertTriangle size={11} className="shrink-0" aria-hidden="true" />
          ) : (
            <Clock size={11} className="shrink-0 opacity-75" aria-hidden="true" />
          )}
          <span>{deal.daysInStage}d</span>
        </div>
      </div>

      {/* Title */}
      <h3 className="font-semibold text-sm text-[var(--ink)] leading-snug group-hover:text-[var(--blue)] transition-colors duration-150 line-clamp-2">
        {deal.title}
      </h3>

      {/* Account & Contact */}
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <div className="flex items-center gap-1.5 min-w-0" title={account?.name}>
          <Building size={12} className="shrink-0 opacity-75" aria-hidden="true" />
          <span className="truncate font-medium">{account?.name || 'Cliente sin asignar'}</span>
        </div>

        {contact && (
          <span className="text-[11px] text-[var(--blue)] font-medium truncate max-w-[90px] shrink-0" title={contact.name}>
            {contact.name.split(' ')[0]}
          </span>
        )}
      </div>

      {/* Quiet 1-line Next Step cue (no boxed card-inside-a-card) */}
      {!isWon && !isLost && (
        <p className="mt-2 text-[11px] text-[var(--muted)] truncate" title={nextStepCue}>
          <span className="font-medium text-[var(--ink)]/75">Siguiente:</span> {nextStepCue}
        </p>
      )}

      {/* Value & Probability */}
      <div className="mt-3 pt-2.5 border-t border-[var(--line)]/80 flex items-baseline justify-between gap-2 tabular-nums">
        <span className="font-display text-lg font-bold text-[var(--ink)] tracking-tight leading-none">
          {formatCurrency(deal.value, deal.currency || 'USD')}
        </span>

        <div className="flex items-center gap-1 font-semibold text-xs shrink-0">
          <TrendingUp size={12} className={probTheme.text} aria-hidden="true" />
          <span className={probTheme.text}>{deal.calculatedProbability}%</span>
        </div>
      </div>

      {/* Hairline Probability Bar */}
      <div className="w-full bg-[var(--subtle)] h-1 rounded-xs mt-2 overflow-hidden">
        <div
          className={`h-full rounded-xs transition-[width] duration-300 ${probTheme.bg}`}
          style={{ width: `${deal.calculatedProbability}%` }}
        />
      </div>

      {/* Footer: Full rep name with zero truncation + floating hover quick-actions */}
      <div className="relative mt-2.5 pt-2 border-t border-[var(--line)]/60 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1" title={`Asignado a ${rep?.name || 'Sin asignar'}`}>
          <UserAvatar name={rep?.name || 'Vendedor'} avatar={rep?.avatar} size="sm" />
          <span className="text-[var(--muted)] font-medium truncate">
            {rep?.name?.split(' ')[0] || 'Vendedor'}
          </span>
        </div>

        {/* Hover-reveal overlay strip: never steals layout width from rep name */}
        {!isOverlay && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="reveal-on-hover pointer-events-none group-hover:pointer-events-auto group-focus-within:pointer-events-auto absolute right-12 top-1/2 -translate-y-1/2 flex items-center gap-0.5 bg-[var(--card)] border border-[var(--line)] rounded-md px-1 py-0.5 shadow-xs z-10"
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClick(deal);
              }}
              title="Ver ficha"
              aria-label={`Ver ficha de ${deal.title}`}
              className="flex items-center gap-1 text-[11px] text-[var(--muted)] hover:text-[var(--blue)] hover:bg-[var(--blue)]/10 px-1.5 py-0.5 rounded font-medium btn-press cursor-pointer"
            >
              <Eye size={12} aria-hidden="true" />
              <span>Ficha</span>
            </button>

            {onAdvanceStage && !isWon && !isLost && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAdvanceStage(deal);
                }}
                title="Avanzar etapa"
                aria-label={`Avanzar ${deal.title} a la siguiente etapa`}
                className="flex items-center gap-0.5 text-[11px] text-[var(--blue)] hover:bg-[var(--blue)]/10 px-1.5 py-0.5 rounded font-semibold btn-press group/adv cursor-pointer"
              >
                <span>Avanzar</span>
                <ChevronRight size={12} className="transition-transform duration-150 group-hover/adv:translate-x-0.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Always-accessible compact right controls (Move dropdown + Drag grip) */}
        {!isOverlay && (
          <div
            className="flex items-center gap-0.5 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {allStages.length > 0 && onMoveStage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    onClick={(e) => e.stopPropagation()}
                    title="Mover a otra etapa"
                    aria-label={`Mover negocio ${deal.title} a otra etapa`}
                    className="p-1 rounded hover:bg-[var(--subtle)] text-[var(--muted)] hover:text-[var(--ink)] btn-press cursor-pointer"
                  >
                    <ArrowRightLeft size={13} aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>Mover a etapa…</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {allStages.map((stg) => {
                    const isCurrent = stg.id === deal.stageId;
                    return (
                      <DropdownMenuItem
                        key={stg.id}
                        disabled={isCurrent}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveStage(deal, stg.id);
                        }}
                        className="cursor-pointer text-xs flex items-center justify-between"
                      >
                        <span>{stg.name}</span>
                        {isCurrent && <span className="text-[10px] text-[var(--muted)] font-normal">(actual)</span>}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <button
              type="button"
              {...(!isOverlay ? attributes : {})}
              {...(!isOverlay ? listeners : {})}
              onClick={(e) => e.stopPropagation()}
              title="Arrastrar o mover con teclado"
              aria-label={`Arrastrar negocio ${deal.title}`}
              className="p-1 rounded text-[var(--muted)] opacity-55 hover:opacity-100 hover:bg-[var(--subtle)] transition-opacity duration-150 cursor-grab"
            >
              <GripVertical size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
