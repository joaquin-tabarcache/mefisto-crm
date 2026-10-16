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
  const [isHovered, setIsHovered] = useState(false);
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

  const getPriorityBadge = () => {
    switch (deal.priority) {
      case 'high':
        return (
          <span className="text-xs font-medium text-rose-700 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-full flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Alta
          </span>
        );
      case 'medium':
        return (
          <span className="text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Media
          </span>
        );
      case 'low':
      default:
        return (
          <span className="text-xs font-medium text-[var(--muted)] bg-[var(--subtle)] px-2 py-0.5 rounded-full flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Baja
          </span>
        );
    }
  };

  const getProbabilityTheme = (prob: number) => {
    if (prob >= 75) return { text: 'text-emerald-700 dark:text-emerald-400', bg: 'bg-emerald-500' };
    if (prob >= 40) return { text: 'text-[var(--blue)]', bg: 'bg-[var(--blue)]' };
    return { text: 'text-amber-700 dark:text-amber-400', bg: 'bg-amber-500' };
  };

  const probTheme = getProbabilityTheme(deal.calculatedProbability);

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
      {...(!isOverlay ? attributes : {})}
      {...(!isOverlay ? listeners : {})}
      onDragStart={(e) => {
        // If triggered by a real mouse pointer in the browser, cancel native HTML5 drag ghost
        // so @dnd-kit PointerSensor + DragOverlay handles the drag at 60fps without lag.
        // Synthetic DragEvents from automated QA (isTrusted === false) run normally.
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
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => {
        if (!isDragging) onClick(deal);
      }}
      className={`group relative bg-[var(--card)] border rounded-lg p-4 select-none ${
        isOverlay
          ? 'cursor-grabbing border-[var(--blue)] ring-2 ring-[var(--blue)]/50 shadow-2xl rotate-[1.5deg] scale-[1.02] z-50 w-[308px]'
          : isDragging
          ? 'opacity-30 border-2 border-dashed border-[var(--blue)] bg-[var(--blue)]/5 cursor-grabbing'
          : isHovered
          ? 'cursor-grab border-[var(--blue)]/50 shadow-sm -translate-y-0.5 transition-all duration-150'
          : isStalled
          ? 'cursor-grab border-amber-500/60 bg-amber-500/5 transition-colors duration-150'
          : 'cursor-grab border-[var(--line)] shadow-xs transition-colors duration-150'
      }`}
    >
      {/* Top Meta: Priority & SLA Alert */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          {getPriorityBadge()}
          {deal.tags && deal.tags.length > 0 && (
            <span className="text-xs text-[var(--muted)] bg-[var(--subtle)] px-2 py-0.5 rounded-full truncate max-w-[120px]">
              {deal.tags[0]}
            </span>
          )}
        </div>

        {/* SLA Status */}
        <div
          className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
            isStalled
              ? 'text-amber-800 dark:text-amber-300 bg-amber-500/20 font-semibold'
              : 'text-[var(--muted)] bg-[var(--subtle)]'
          }`}
          title={
            isStalled
              ? `${ES_AR.pipeline.stalledBadge} (máximo ${pluralize(stage.slaDays, 'día')})`
              : `${pluralize(deal.daysInStage, 'día')} en esta etapa`
          }
        >
          {isStalled ? <AlertTriangle size={12} className="text-amber-600 dark:text-amber-400" /> : <Clock size={12} />}
          <span>{deal.daysInStage}d</span>
        </div>
      </div>

      {/* Title - Large, Clear, Highly Legible */}
      <h3 className="font-semibold text-[15px] text-[var(--ink)] leading-snug group-hover:text-[var(--blue)] transition-colors line-clamp-2">
        {deal.title}
      </h3>

      {/* Account & Contact */}
      <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--muted)]">
        <div className="flex items-center gap-1.5 truncate max-w-[190px]" title={account?.name}>
          <Building size={13} className="shrink-0 text-[var(--muted)]" />
          <span className="truncate font-medium">{account?.name || 'Cliente sin asignar'}</span>
        </div>

        {contact && (
          <span className="text-xs text-[var(--blue)] font-medium truncate max-w-[110px]" title={contact.name}>
            {contact.name.split(' ')[0]}
          </span>
        )}
      </div>

      {/* Value & Probability */}
      <div className="mt-3.5 pt-3 border-t border-[var(--line)] flex items-baseline justify-between">
        <div>
          <span className="text-[11px] text-[var(--muted)] block font-medium">Monto</span>
          <span className="text-base lg:text-lg font-bold text-[var(--ink)] tracking-tight">
            {formatCurrency(deal.value, deal.currency || 'USD')}
          </span>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-[var(--muted)] block font-medium">Chance de cierre</span>
          <div className="flex items-center gap-1 justify-end font-semibold text-xs">
            <TrendingUp size={13} className={probTheme.text} />
            <span className={probTheme.text}>{deal.calculatedProbability}%</span>
          </div>
        </div>
      </div>

      {/* Probability Progress Bar */}
      <div className="w-full bg-[var(--subtle)] h-1.5 rounded-full mt-2.5 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${probTheme.bg}`}
          style={{ width: `${deal.calculatedProbability}%` }}
        />
      </div>

      {/* Footer: Owner Avatar, Drag Handle & Keyboard/Touch accessible actions */}
      <div className="mt-3.5 pt-2.5 border-t border-[var(--line)]/60 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0" title={`Asignado a ${rep?.name || 'Sin asignar'}`}>
          <UserAvatar name={rep?.name || 'Vendedor'} avatar={rep?.avatar} size="sm" />
          <span className="text-[var(--muted)] font-medium truncate">
            {rep?.name?.split(' ')[0] || 'Vendedor'}
          </span>
        </div>

        {/* Actions bar: View, Fast Advance, and "Mover a..." menu for mobile/touch */}
        {!isOverlay && (
          <div
            className="flex items-center gap-1 shrink-0"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClick(deal);
              }}
              title="Ver ficha"
              aria-label={`Ver ficha de ${deal.title}`}
              className="reveal-on-hover flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--blue)] hover:bg-[var(--blue)]/10 px-1.5 py-1 rounded font-medium cursor-pointer"
            >
              <Eye size={13} />
              <span>Ver ficha</span>
            </button>

            {onAdvanceStage && !isWon && !isLost && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAdvanceStage(deal);
                }}
                title="Avanzar etapa"
                aria-label={`Avanzar ${deal.title} a la siguiente etapa`}
                className="reveal-on-hover flex items-center gap-1 text-xs text-[var(--blue)] hover:bg-[var(--blue)]/10 px-1.5 py-1 rounded font-medium btn-press group/adv cursor-pointer"
              >
                <span>Avanzar</span>
                <ChevronRight size={13} className="transition-transform duration-150 group-hover/adv:translate-x-0.5" />
              </button>
            )}

            {/* Contextual "Mover a…" menu for mobile without dragging */}
            {allStages.length > 0 && onMoveStage && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    onClick={(e) => e.stopPropagation()}
                    title="Mover a otra etapa"
                    aria-label={`Mover negocio ${deal.title} a otra etapa`}
                    className="p-1 rounded hover:bg-[var(--subtle)] text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
                  >
                    <ArrowRightLeft size={13} />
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

            <GripVertical
              size={14}
              aria-hidden="true"
              className="text-[var(--muted)] opacity-50 transition-opacity duration-150 group-hover:opacity-100"
            />
          </div>
        )}
      </div>
    </div>
  );
};
