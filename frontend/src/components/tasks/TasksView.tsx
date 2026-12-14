import React, { useMemo, useState } from 'react';
import { useCrmStore } from '../../store/crmStore';
import { SalesTask, Interaction } from '../../types/crm';
import { formatDueDateRelative } from '../../utils/dateUtils';
import { ES_AR, pluralize } from '../../i18n/es-AR';
import { NewTaskModal, NewTaskFormData } from './NewTaskModal';
import { NewInteractionModal, NewInteractionFormData } from './NewInteractionModal';
import { toast } from '../ui/sonner';
import {
  CheckSquare,
  Square,
  Plus,
  Phone,
  Mail,
  MessageCircle,
  Users,
  FileText,
  Calendar,
  Search,
  Pencil,
  Trash2,
} from 'lucide-react';

type TaskFilter = 'all' | 'pending' | 'overdue' | 'completed';

export const TasksView: React.FC = () => {
  const {
    tasks,
    interactions,
    deals,
    accounts,
    users,
    activeTenant,
    activeUser,
    toggleTask,
    addTask,
    saveTask,
    deleteTask,
    addInteraction,
    saveInteraction,
    deleteInteraction,
  } = useCrmStore();

  // Filter & search states
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick natural language task input
  const [quickTaskInput, setQuickTaskInput] = useState('');

  // Modals
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<SalesTask | null>(null);
  const [isLogInteractionOpen, setIsLogInteractionOpen] = useState(false);

  const tenantUsers = useMemo(
    () => (activeTenant ? users.filter((u) => u.tenantId === activeTenant.id) : users),
    [users, activeTenant]
  );

  const taskCounts = useMemo(() => {
    let pending = 0;
    let overdue = 0;
    let completed = 0;
    for (const t of tasks) {
      if (t.completed) {
        completed += 1;
      } else {
        pending += 1;
        if (formatDueDateRelative(t.dueDate).isOverdue) {
          overdue += 1;
        }
      }
    }
    return { all: tasks.length, pending, overdue, completed };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      const dueInfo = formatDueDateRelative(task.dueDate);
      if (taskFilter === 'pending' && task.completed) return false;
      if (taskFilter === 'completed' && !task.completed) return false;
      if (taskFilter === 'overdue' && (task.completed || !dueInfo.isOverdue)) return false;

      if (!q) return true;
      const deal = deals.find((d) => d.id === task.dealId);
      return (
        task.title.toLowerCase().includes(q) ||
        (deal?.title.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tasks, taskFilter, searchQuery, deals]);

  const filteredInteractions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return interactions;
    return interactions.filter((inter) => {
      const acc = accounts.find((a) => a.id === inter.accountId);
      return (
        inter.title.toLowerCase().includes(q) ||
        inter.content.toLowerCase().includes(q) ||
        (acc?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [interactions, accounts, searchQuery]);

  const handleToggleTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    void toggleTask(id);
    if (target) {
      toast.success(
        target.completed
          ? `Tarea reabierta: "${target.title}"`
          : `Tarea cumplida: "${target.title}"`,
        {
          action: {
            label: 'Deshacer',
            onClick: () => {
              void toggleTask(id);
            },
          },
        }
      );
    }
  };

  const handleDeleteTask = (task: SalesTask) => {
    void deleteTask(task.id);
    toast.success(`Tarea eliminada: "${task.title}"`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          void saveTask(task);
        },
      },
    });
  };

  const handleDeleteInteraction = (interaction: Interaction) => {
    void deleteInteraction(interaction.id);
    toast.success(`Contacto eliminado: "${interaction.title}"`, {
      action: {
        label: 'Deshacer',
        onClick: () => {
          void saveInteraction(interaction);
        },
      },
    });
  };

  const handleQuickAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickTaskInput.trim();
    if (!raw) {
      toast.error('Escribí el título de la tarea antes de sumar', {
        description: 'Podés usar lenguaje natural como "Llamar a Martín mañana".',
      });
      return;
    }

    const lower = raw.toLowerCase();
    let offsetDays = 0;
    if (lower.includes('mañana')) offsetDays = 1;
    else if (lower.includes('semana')) offsetDays = 7;

    const dueDate = new Date(Date.now() + offsetDays * 86400000).toISOString().split('T')[0];
    const priority = lower.includes('urgente') || lower.includes('hoy') ? 'urgent' : 'normal';

    void addTask({
      title: raw,
      dueDate,
      priority,
      completed: false,
      assignedToId: activeUser?.id || tenantUsers[0]?.id || 'usr_sofia_albarracin',
    });
    setQuickTaskInput('');
    toast.success('Tarea agregada rápidamente', {
      description: `${raw} (vence: ${dueDate})`,
    });
  };

  const handleOpenCreateTask = () => {
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTask = (task: SalesTask) => {
    setEditingTask(task);
    setIsTaskModalOpen(true);
  };

  const handleSubmitTask = (data: NewTaskFormData) => {
    if (editingTask) {
      void saveTask({
        ...editingTask,
        title: data.title,
        dueDate: data.dueDate,
        priority: data.priority,
        dealId: data.dealId || undefined,
      });
      toast.success(`Tarea "${data.title}" actualizada`);
    } else {
      void addTask({
        title: data.title,
        dueDate: data.dueDate,
        priority: data.priority,
        completed: false,
        dealId: data.dealId || undefined,
        assignedToId: activeUser?.id || tenantUsers[0]?.id || 'usr_sofia_albarracin',
      });
      toast.success(`Tarea "${data.title}" creada`);
    }

    setIsTaskModalOpen(false);
    setEditingTask(null);
  };

  const handleCreateInteraction = (data: NewInteractionFormData) => {
    void addInteraction({
      accountId: data.accountId,
      type: data.type,
      title: data.title,
      content: data.content,
      authorId: activeUser?.id || tenantUsers[0]?.id || 'usr_sofia_albarracin',
      sentimentRating: 'positive',
    });

    setIsLogInteractionOpen(false);
    toast.success('Contacto registrado en el historial');
  };

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            {ES_AR.tasks.title}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">{ES_AR.tasks.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsLogInteractionOpen(true)}
            className="flex items-center gap-1.5 bg-[var(--card)] hover:bg-[var(--subtle)] border border-[var(--line)] text-[var(--ink)] px-4 py-2 rounded-md text-sm font-medium transition shadow-xs cursor-pointer"
          >
            <Plus size={16} /> {ES_AR.tasks.logInteraction}
          </button>

          <button
            type="button"
            onClick={handleOpenCreateTask}
            className="flex items-center gap-1.5 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-md text-sm font-semibold shadow-xs transition active:scale-98 cursor-pointer"
          >
            <Plus size={16} /> {ES_AR.tasks.newTask}
          </button>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-4 border-b border-[var(--line)]">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { key: 'all', label: `Todas (${taskCounts.all})` },
              { key: 'pending', label: `Pendientes (${taskCounts.pending})` },
              { key: 'overdue', label: `Vencidas (${taskCounts.overdue})` },
              { key: 'completed', label: `Completadas (${taskCounts.completed})` },
            ] as const
          ).map((pill) => {
            const active = taskFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setTaskFilter(pill.key)}
                aria-pressed={active}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                    : pill.key === 'overdue' && taskCounts.overdue > 0
                    ? 'bg-[var(--card)] text-[#991B1B] dark:text-[#FCA5A5] border-rose-300 dark:border-rose-800 hover:border-rose-500'
                    : 'bg-[var(--card)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--blue)]'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search size={14} className="absolute left-3 top-2.5 text-[var(--muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Buscar tareas o contactos"
            placeholder="Buscar tarea, negocio o contacto..."
            className="w-full bg-[var(--card)] border border-[var(--line)] rounded-md pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)]"
          />
        </div>
      </div>

      {/* 2-Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 pb-12">
        {/* Left Column: Tasks */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Agenda de tareas ({pluralize(taskCounts.pending, 'pendiente')})
            </h2>
          </div>

          {/* Quick Natural-Language Task Creation Input */}
          <form onSubmit={handleQuickAddTask} className="flex items-center gap-2">
            <input
              type="text"
              value={quickTaskInput}
              onChange={(e) => setQuickTaskInput(e.target.value)}
              aria-label="Carga rápida de tarea"
              placeholder='Carga rápida: ej. "Llamar a Martín mañana"...'
              className="flex-1 bg-[var(--card)] border border-[var(--line)] rounded-md px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)]"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-md bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 transition cursor-pointer shrink-0"
            >
              Sumar
            </button>
          </form>

          <div className="flex flex-col gap-2.5">
            {filteredTasks.length === 0 ? (
              <div className="p-6 rounded-md border border-dashed border-[var(--line)] bg-[var(--card)] text-center text-xs text-[var(--muted)]">
                No hay tareas que coincidan con este filtro.
              </div>
            ) : (
              filteredTasks.map((task) => {
                const deal = deals.find((d) => d.id === task.dealId);
                const dueInfo = formatDueDateRelative(task.dueDate);

                return (
                  <div
                    key={task.id}
                    onClick={() => handleToggleTask(task.id)}
                    className={`p-3.5 rounded-md border transition duration-150 cursor-pointer text-sm flex items-start gap-3 ${
                      task.completed
                        ? 'bg-[var(--paper)] border-[var(--line)] opacity-65'
                        : !task.completed && dueInfo.isOverdue
                        ? 'bg-rose-500/5 border-rose-300 dark:border-rose-800 hover:border-rose-500'
                        : 'bg-[var(--card)] border-[var(--line)] hover:border-[var(--blue)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleTask(task.id);
                      }}
                      aria-pressed={task.completed}
                      aria-label={
                        task.completed
                          ? `Marcar "${task.title}" como pendiente`
                          : `Marcar "${task.title}" como completada`
                      }
                      className="mt-0.5 text-[var(--blue)] shrink-0 rounded cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckSquare
                          size={18}
                          aria-hidden="true"
                          className="animate-pop text-emerald-600 dark:text-emerald-400"
                        />
                      ) : (
                        <Square
                          size={18}
                          aria-hidden="true"
                          className="transition-transform duration-150 hover:scale-110"
                        />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div
                        className={`font-semibold text-[var(--ink)] ${
                          task.completed ? 'line-through text-[var(--muted)]' : ''
                        }`}
                      >
                        {task.title}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--muted)] mt-1.5 tabular-nums">
                        <span
                          className={`flex items-center gap-1 ${
                            !task.completed && dueInfo.isOverdue
                              ? 'text-[#991B1B] dark:text-[#FCA5A5] font-semibold'
                              : ''
                          }`}
                        >
                          <Calendar size={12} /> {dueInfo.text}
                        </span>
                        {deal && (
                          <span className="truncate max-w-[160px]">Negocio: {deal.title}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                          task.priority === 'urgent'
                            ? 'badge-rose'
                            : task.priority === 'high'
                            ? 'badge-amber'
                            : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
                        }`}
                      >
                        {task.priority === 'urgent'
                          ? 'Urgente'
                          : task.priority === 'high'
                          ? 'Alta'
                          : 'Normal'}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditTask(task);
                          }}
                          aria-label={`Editar tarea "${task.title}"`}
                          className="p-1 rounded border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--blue)] hover:border-[var(--blue)] transition cursor-pointer"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTask(task);
                          }}
                          aria-label={`Eliminar tarea "${task.title}"`}
                          className="p-1 rounded border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-rose-600 hover:border-rose-400 transition cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Interactions */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {ES_AR.tasks.interactionsTitle} ({filteredInteractions.length})
          </h2>

          <div className="flex flex-col gap-3">
            {filteredInteractions.length === 0 ? (
              <div className="p-6 rounded-md border border-dashed border-[var(--line)] bg-[var(--card)] text-center text-xs text-[var(--muted)]">
                No se encontraron contactos en el historial para esa búsqueda.
              </div>
            ) : (
              filteredInteractions.map((interaction) => {
                const account = accounts.find((a) => a.id === interaction.accountId);
                const author = tenantUsers.find((u) => u.id === interaction.authorId);

                const getIcon = () => {
                  const accent = 'text-[var(--blue)]';
                  switch (interaction.type) {
                    case 'call':
                      return <Phone size={14} className={accent} aria-hidden="true" />;
                    case 'email':
                      return <Mail size={14} className={accent} aria-hidden="true" />;
                    case 'whatsapp':
                      return (
                        <MessageCircle
                          size={14}
                          className="text-[#065F46] dark:text-[#6EE7B7]"
                          aria-hidden="true"
                        />
                      );
                    case 'meeting':
                      return <Users size={14} className={accent} aria-hidden="true" />;
                    default:
                      return <FileText size={14} className="text-[var(--muted)]" aria-hidden="true" />;
                  }
                };

                return (
                  <div
                    key={interaction.id}
                    className="p-4 bg-[var(--card)] border border-[var(--line)] rounded-md text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded bg-[var(--paper)] border border-[var(--line)] shrink-0">
                          {getIcon()}
                        </div>
                        <span className="font-semibold text-sm text-[var(--ink)] truncate">
                          {interaction.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-[var(--muted)] tabular-nums">
                          {new Date(interaction.createdAt).toLocaleDateString('es-AR')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteInteraction(interaction)}
                          aria-label={`Eliminar contacto "${interaction.title}"`}
                          className="p-1 rounded border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-rose-600 hover:border-rose-400 transition cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--ink)] mt-2.5 leading-relaxed whitespace-pre-line bg-[var(--paper)] p-3 rounded border border-[var(--line)]/50 max-w-[68ch]">
                      {interaction.content}
                    </p>

                    <div className="flex items-center justify-between mt-3 text-xs text-[var(--muted)]">
                      <span>
                        Empresa: <strong className="text-[var(--ink)]">{account?.name || 'Cliente'}</strong>
                      </span>
                      <span>
                        Anotado por: <strong>{author?.name.split(' ')[0] || 'Equipo'}</strong>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Crear / Editar Tarea */}
      <NewTaskModal
        open={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSubmitTask}
        deals={deals}
        initialTask={editingTask}
      />

      {/* Modal Anotar un contacto */}
      <NewInteractionModal
        open={isLogInteractionOpen}
        onClose={() => setIsLogInteractionOpen(false)}
        onSubmit={handleCreateInteraction}
        accounts={accounts}
      />
    </div>
  );
};
