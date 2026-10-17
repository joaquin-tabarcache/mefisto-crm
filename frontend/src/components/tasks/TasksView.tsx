import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { SalesTask, Interaction, Deal, Account, User } from '../../types/crm';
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
} from 'lucide-react';

export const TasksView: React.FC = () => {
  const [tasks, setTasks] = useState<SalesTask[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Quick natural language task input
  const [quickTaskInput, setQuickTaskInput] = useState('');

  // Modals
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isLogInteractionOpen, setIsLogInteractionOpen] = useState(false);

  const refresh = () => {
    setTasks(crmStorage.getTasks());
    setInteractions(crmStorage.getInteractions());
    setDeals(crmStorage.getDeals());
    setAccounts(crmStorage.getAccounts());
    setUsers(crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id));
  };

  useEffect(() => {
    refresh();
    const unsub = crmStorage.subscribe(refresh);
    return () => unsub();
  }, []);

  const handleToggleTask = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    crmStorage.toggleTask(id);
    if (target) {
      toast.success(
        target.completed ? `Tarea reabierta: "${target.title}"` : `Tarea cumplida: "${target.title}"`,
        {
          action: {
            label: 'Deshacer',
            onClick: () => {
              crmStorage.toggleTask(id);
            },
          },
        }
      );
    }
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

    crmStorage.addTask({
      title: raw,
      dueDate,
      priority,
      completed: false,
      assignedToId: crmStorage.getActiveUser().id,
    });
    setQuickTaskInput('');
    toast.success('Tarea agregada rápidamente', {
      description: `${raw} (vence: ${dueDate})`,
    });
  };

  const handleCreateTask = (data: NewTaskFormData) => {
    crmStorage.addTask({
      title: data.title,
      dueDate: data.dueDate,
      priority: data.priority,
      completed: false,
      dealId: data.dealId || undefined,
      assignedToId: crmStorage.getActiveUser().id,
    });

    setIsNewTaskModalOpen(false);
  };

  const handleCreateInteraction = (data: NewInteractionFormData) => {
    crmStorage.addInteraction({
      accountId: data.accountId,
      type: data.type,
      title: data.title,
      content: data.content,
      authorId: crmStorage.getActiveUser().id,
      sentimentRating: 'positive',
    });

    setIsLogInteractionOpen(false);
  };

  const pendingCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            {ES_AR.tasks.title}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {ES_AR.tasks.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsLogInteractionOpen(true)}
            className="flex items-center gap-1.5 bg-[var(--card)] hover:bg-[var(--subtle)] border border-[var(--line)] text-[var(--ink)] px-4 py-2 rounded-lg text-sm font-medium transition shadow-xs cursor-pointer"
          >
            <Plus size={16} /> {ES_AR.tasks.logInteraction}
          </button>

          <button
            onClick={() => setIsNewTaskModalOpen(true)}
            className="flex items-center gap-1.5 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition active:scale-98 cursor-pointer"
          >
            <Plus size={16} /> {ES_AR.tasks.newTask}
          </button>
        </div>
      </div>

      {/* 2-Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 pb-12">
        {/* Left Column: Tasks */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Tareas pendientes ({pluralize(pendingCount, 'pendiente')})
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
              className="flex-1 bg-[var(--card)] border border-[var(--line)] rounded-lg px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)]"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 transition cursor-pointer shrink-0"
            >
              Sumar
            </button>
          </form>

          <div className="flex flex-col gap-2.5">
            {tasks.map((task) => {
              const deal = deals.find((d) => d.id === task.dealId);
              const dueInfo = formatDueDateRelative(task.dueDate);

              return (
                <div
                  key={task.id}
                  onClick={() => handleToggleTask(task.id)}
                  className={`p-4 rounded-xl border transition duration-150 cursor-pointer text-sm flex items-start gap-3.5 ${
                    task.completed
                      ? 'bg-[var(--paper)] border-[var(--line)] opacity-60'
                      : !task.completed && dueInfo.isOverdue
                      ? 'bg-rose-500/5 border-rose-300 dark:border-rose-800 hover:border-rose-500 shadow-xs'
                      : 'bg-[var(--card)] border-[var(--line)] hover:border-[var(--blue)] shadow-xs'
                  }`}
                >
                  <button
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
                    className="mt-0.5 text-[var(--blue)] shrink-0 rounded"
                  >
                    {task.completed ? (
                      <CheckSquare size={18} aria-hidden="true" className="animate-pop text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Square size={18} aria-hidden="true" className="transition-transform duration-150 hover:scale-110" />
                    )}
                  </button>

                  <div className="flex-1">
                    <div
                      className={`font-semibold text-[var(--ink)] ${
                        task.completed ? 'line-through text-[var(--muted)]' : ''
                      }`}
                    >
                      {task.title}
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[var(--muted)] mt-2 tabular-nums">
                      <span
                        className={`flex items-center gap-1.5 ${
                          !task.completed && dueInfo.isOverdue
                            ? 'text-[#991B1B] dark:text-[#FCA5A5] font-semibold'
                            : ''
                        }`}
                      >
                        <Calendar size={13} /> {dueInfo.text}
                      </span>
                      {deal && <span className="truncate max-w-[150px]">Negocio: {deal.title}</span>}
                    </div>
                  </div>

                  <span
                    className={`text-xs px-2.5 py-0.5 rounded font-medium shrink-0 ${
                      task.priority === 'urgent'
                        ? 'badge-rose'
                        : task.priority === 'high'
                        ? 'badge-amber'
                        : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
                    }`}
                  >
                    {task.priority === 'urgent' ? 'Urgente' : task.priority === 'high' ? 'Alta' : 'Normal'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Interactions */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {ES_AR.tasks.interactionsTitle}
          </h2>

          <div className="flex flex-col gap-3">
            {interactions.map((interaction) => {
              const account = accounts.find((a) => a.id === interaction.accountId);
              const author = users.find((u) => u.id === interaction.authorId);

              const getIcon = () => {
                const accent = 'text-[var(--blue)]';
                switch (interaction.type) {
                  case 'call':
                    return <Phone size={14} className={accent} aria-hidden="true" />;
                  case 'email':
                    return <Mail size={14} className={accent} aria-hidden="true" />;
                  case 'whatsapp':
                    return <MessageCircle size={14} className="text-[#065F46] dark:text-[#6EE7B7]" aria-hidden="true" />;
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
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded bg-[var(--paper)] border border-[var(--line)]">
                        {getIcon()}
                      </div>
                      <span className="font-semibold text-sm text-[var(--ink)]">
                        {interaction.title}
                      </span>
                    </div>

                    <span className="text-xs text-[var(--muted)] tabular-nums">
                      {new Date(interaction.createdAt).toLocaleDateString('es-AR')}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--ink)] mt-2.5 leading-relaxed whitespace-pre-line bg-[var(--paper)] p-3 rounded border border-[var(--line)]/50 max-w-[68ch]">
                    {interaction.content}
                  </p>

                  <div className="flex items-center justify-between mt-3 text-xs text-[var(--muted)]">
                    <span>Empresa: <strong className="text-[var(--ink)]">{account?.name || 'Cliente'}</strong></span>
                    <span>Anotado por: <strong>{author?.name.split(' ')[0]}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal Nueva Tarea */}
      <NewTaskModal
        open={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        onSubmit={handleCreateTask}
        deals={deals}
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
