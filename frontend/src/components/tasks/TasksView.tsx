import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { SalesTask, Interaction, Deal, Account, User } from '../../types/crm';
import { Modal } from '../common/Modal';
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

  // New Task Modal
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('2026-10-15');
  const [taskPriority, setTaskPriority] = useState<'urgent' | 'high' | 'normal'>('high');
  const [taskDealId, setTaskDealId] = useState('');

  // New Interaction Form
  const [isLogInteractionOpen, setIsLogInteractionOpen] = useState(false);
  const [intType, setIntType] = useState<'call' | 'email' | 'whatsapp' | 'meeting' | 'note'>('call');
  const [intTitle, setIntTitle] = useState('');
  const [intContent, setIntContent] = useState('');
  const [intAccountId, setIntAccountId] = useState('');

  const refresh = () => {
    setTasks(crmStorage.getTasks());
    setInteractions(crmStorage.getInteractions());
    setDeals(crmStorage.getDeals());
    const accs = crmStorage.getAccounts();
    setAccounts(accs);
    if (!intAccountId && accs.length > 0) setIntAccountId(accs[0].id);
    setUsers(crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id));
  };

  useEffect(() => {
    refresh();
    const unsub = crmStorage.subscribe(refresh);
    return () => unsub();
  }, []);

  const handleToggleTask = (id: string) => {
    crmStorage.toggleTask(id);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle) return;

    crmStorage.addTask({
      title: taskTitle,
      dueDate: taskDueDate,
      priority: taskPriority,
      completed: false,
      dealId: taskDealId || undefined,
      assignedToId: crmStorage.getActiveUser().id,
    });

    setIsNewTaskModalOpen(false);
    setTaskTitle('');
  };

  const handleCreateInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intTitle || !intAccountId) return;

    crmStorage.addInteraction({
      accountId: intAccountId,
      type: intType,
      title: intTitle,
      content: intContent,
      authorId: crmStorage.getActiveUser().id,
      sentimentRating: 'positive',
    });

    setIsLogInteractionOpen(false);
    setIntTitle('');
    setIntContent('');
  };

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            Actividades y tareas
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Registro de interacciones con clientes y compromisos de seguimiento pendientes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsLogInteractionOpen(true)}
            className="flex items-center gap-1.5 bg-[var(--card)] hover:bg-[var(--subtle)] border border-[var(--line)] text-[var(--ink)] px-4 py-2 rounded-lg text-sm font-medium transition shadow-xs"
          >
            <Plus size={16} /> Registrar actividad
          </button>

          <button
            onClick={() => setIsNewTaskModalOpen(true)}
            className="flex items-center gap-1.5 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition active:scale-98"
          >
            <Plus size={16} /> Nueva tarea
          </button>
        </div>
      </div>

      {/* 2-Column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 pb-12">
        {/* Left Column: Tasks */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Tareas pendientes ({tasks.filter((t) => !t.completed).length})
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {tasks.map((task) => {
              const deal = deals.find((d) => d.id === task.dealId);

              return (
                <div
                  key={task.id}
                  onClick={() => handleToggleTask(task.id)}
                  className={`p-4 rounded-xl border transition duration-150 cursor-pointer text-sm flex items-start gap-3.5 ${
                    task.completed
                      ? 'bg-[var(--paper)] border-[var(--line)] opacity-60'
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

                    <div className="flex items-center gap-3 text-xs text-[var(--muted)] mt-2">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} /> {task.dueDate}
                      </span>
                      {deal && <span className="truncate max-w-[150px]">Oportunidad: {deal.title}</span>}
                    </div>
                  </div>

                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium shrink-0 ${
                      task.priority === 'urgent'
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                        : task.priority === 'high'
                        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                        : 'bg-[var(--subtle)] text-[var(--muted)]'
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
            Bitácora de interacciones registradas
          </h2>

          <div className="flex flex-col gap-3">
            {interactions.map((interaction) => {
              const account = accounts.find((a) => a.id === interaction.accountId);
              const author = users.find((u) => u.id === interaction.authorId);

              const getIcon = () => {
                // Hermes V2: one accent. The glyph distinguishes the channel;
                // colour stays reserved for state, not decoration.
                const accent = 'text-[var(--blue)]';
                switch (interaction.type) {
                  case 'call':
                    return <Phone size={14} className={accent} aria-hidden="true" />;
                  case 'email':
                    return <Mail size={14} className={accent} aria-hidden="true" />;
                  case 'whatsapp':
                    return <MessageCircle size={14} className="text-[#15803d] dark:text-[#16a34a]" aria-hidden="true" />;
                  case 'meeting':
                    return <Users size={14} className={accent} aria-hidden="true" />;
                  default:
                    return <FileText size={14} className="text-[var(--muted)]" aria-hidden="true" />;
                }
              };

              return (
                <div
                  key={interaction.id}
                  className="p-4 bg-[var(--card)] border border-[var(--line)] rounded-xl text-sm shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-[var(--paper)] border border-[var(--line)]">
                        {getIcon()}
                      </div>
                      <span className="font-semibold text-sm text-[var(--ink)]">
                        {interaction.title}
                      </span>
                    </div>

                    <span className="text-xs text-[var(--muted)]">
                      {new Date(interaction.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--ink)] mt-2.5 leading-relaxed whitespace-pre-line bg-[var(--paper)] p-3 rounded-lg border border-[var(--line)]/50">
                    {interaction.content}
                  </p>

                  <div className="flex items-center justify-between mt-3 text-xs text-[var(--muted)]">
                    <span>Empresa: <strong className="text-[var(--ink)]">{account?.name || 'Cliente'}</strong></span>
                    <span>Registrado por: <strong>{author?.name.split(' ')[0]}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Modal Nueva Tarea */}
      <Modal
        open={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        labelledBy="new-task-title"
        panelClassName="p-6 text-sm"
      >
            <h2 id="new-task-title" className="text-lg font-semibold text-[var(--ink)] pb-3 border-b border-[var(--line)]">
              Crear tarea comercial
            </h2>
            <form onSubmit={handleCreateTask} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Descripción de la tarea *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Enviar propuesta técnica revisada"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Fecha límite
                  </label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Prioridad
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">Alta</option>
                    <option value="urgent">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)] mt-2">
                <button
                  type="button"
                  onClick={() => setIsNewTaskModalOpen(false)}
                  className="px-4 py-2 border border-[var(--line)] rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-lg text-sm font-semibold transition duration-150"
                >
                  Guardar tarea
                </button>
              </div>
            </form>
      </Modal>

      {/* Modal Registrar Actividad */}
      <Modal
        open={isLogInteractionOpen}
        onClose={() => setIsLogInteractionOpen(false)}
        labelledBy="log-interaction-title"
        panelClassName="p-6 text-sm"
      >
            <h2 id="log-interaction-title" className="text-lg font-semibold text-[var(--ink)] pb-3 border-b border-[var(--line)]">
              Registrar actividad con cliente
            </h2>
            <form onSubmit={handleCreateInteraction} className="flex flex-col gap-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Tipo de contacto
                  </label>
                  <select
                    value={intType}
                    onChange={(e) => setIntType(e.target.value as any)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  >
                    <option value="call">Llamada telefónica</option>
                    <option value="email">Correo electrónico</option>
                    <option value="whatsapp">Mensaje WhatsApp</option>
                    <option value="meeting">Reunión presencial / virtual</option>
                    <option value="note">Nota interna</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                    Empresa
                  </label>
                  <select
                    value={intAccountId}
                    onChange={(e) => setIntAccountId(e.target.value)}
                    className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Título de la actividad *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Llamada de revisión de cláusulas SLA"
                  value={intTitle}
                  onChange={(e) => setIntTitle(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Detalle y compromisos acordados
                </label>
                <textarea
                  rows={3}
                  placeholder="Puntos conversados, dudas planteadas y siguientes pasos..."
                  value={intContent}
                  onChange={(e) => setIntContent(e.target.value)}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)] mt-2">
                <button
                  type="button"
                  onClick={() => setIsLogInteractionOpen(false)}
                  className="px-4 py-2 border border-[var(--line)] rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-lg text-sm font-semibold transition duration-150"
                >
                  Guardar actividad
                </button>
              </div>
            </form>
      </Modal>
    </div>
  );
};
