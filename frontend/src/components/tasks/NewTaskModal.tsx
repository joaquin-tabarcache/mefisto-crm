import React, { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../common/Modal';
import { DatePicker } from '../ui/date-picker';
import { Deal, SalesTask } from '../../types/crm';

const newTaskSchema = z.object({
  title: z.string().trim().min(2, 'Ingresá el título o descripción de la tarea.'),
  dueDate: z.string().min(1, 'Seleccioná la fecha límite.'),
  priority: z.enum(['urgent', 'high', 'normal']),
  dealId: z.string().optional(),
});

export type NewTaskFormData = z.infer<typeof newTaskSchema>;

interface NewTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: NewTaskFormData) => void;
  deals: Deal[];
  initialTask?: SalesTask | null;
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  open,
  onClose,
  onSubmit,
  deals,
  initialTask = null,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewTaskFormData>({
    resolver: zodResolver(newTaskSchema),
    defaultValues: {
      title: '',
      dueDate: todayStr,
      priority: 'high',
      dealId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      reset({
        title: initialTask.title,
        dueDate: initialTask.dueDate,
        priority: initialTask.priority,
        dealId: initialTask.dealId || '',
      });
    } else {
      reset({
        title: '',
        dueDate: todayStr,
        priority: 'high',
        dealId: '',
      });
    }
  }, [open, initialTask, todayStr, reset]);

  const handleFormSubmit = (data: NewTaskFormData) => {
    onSubmit(data);
    reset({
      title: '',
      dueDate: todayStr,
      priority: 'high',
      dealId: '',
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="new-task-title"
      panelClassName="p-6 text-sm max-w-lg"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
        <div>
          <h2 id="new-task-title" className="text-lg font-semibold text-[var(--ink)]">
            {initialTask ? 'Editar tarea comercial' : 'Nueva tarea comercial'}
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {initialTask
              ? 'Actualizá el vencimiento, prioridad o negocio asociado.'
              : 'Agendá llamadas de seguimiento, envíos de propuesta o reuniones con fecha límite.'}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Cerrar"
          type="button"
          className="text-[var(--muted)] hover:text-[var(--ink)] p-1 rounded-md"
        >
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-4 mt-4">
        {/* Título de la tarea */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            ¿Qué hay que hacer? *
          </label>
          <input
            type="text"
            placeholder="Ej. Enviar propuesta técnica revisada"
            {...register('title')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          />
          {errors.title && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.title.message}</p>
          )}
        </div>

        {/* Fecha y Prioridad */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Fecha límite *
            </label>
            <Controller
              name="dueDate"
              control={control}
              render={({ field }) => (
                <DatePicker
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Elegir fecha"
                />
              )}
            />
            {errors.dueDate && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.dueDate.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Prioridad *
            </label>
            <select
              {...register('priority')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] h-10"
            >
              <option value="urgent">Urgente (resolver hoy)</option>
              <option value="high">Alta (prioritaria)</option>
              <option value="normal">Normal (en curso)</option>
            </select>
          </div>
        </div>

        {/* Negocio vinculado */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Negocio u oportunidad vinculada (opcional)
          </label>
          <select
            {...register('dealId')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          >
            <option value="">(Ninguno / Tarea general)</option>
            {deals.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title}
              </option>
            ))}
          </select>
        </div>

        {/* Botones */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)] mt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[var(--line)] rounded-lg text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] transition"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2 rounded-lg text-sm font-semibold transition active:scale-98 shadow-sm"
          >
            {initialTask ? 'Guardar cambios' : 'Guardar tarea'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
