import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../common/Modal';
import { Account, InteractionType } from '../../types/crm';

const newInteractionSchema = z.object({
  accountId: z.string().min(1, 'Seleccioná la empresa con la que interactuaste.'),
  type: z.enum(['call', 'email', 'whatsapp', 'meeting', 'note']),
  title: z.string().trim().min(2, 'Ingresá el título o motivo del contacto.'),
  content: z.string().trim(),
});

export type NewInteractionFormData = z.infer<typeof newInteractionSchema>;

interface NewInteractionModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: NewInteractionFormData) => void;
  accounts: Account[];
}

export const NewInteractionModal: React.FC<NewInteractionModalProps> = ({
  open,
  onClose,
  onSubmit,
  accounts,
}) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewInteractionFormData>({
    resolver: zodResolver(newInteractionSchema),
    defaultValues: {
      accountId: accounts[0]?.id || '',
      type: 'call',
      title: '',
      content: '',
    },
  });

  const handleFormSubmit = (data: NewInteractionFormData) => {
    onSubmit(data);
    reset({
      accountId: accounts[0]?.id || '',
      type: 'call',
      title: '',
      content: '',
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="new-interaction-title"
      panelClassName="p-6 text-sm max-w-lg"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
        <div>
          <h2 id="new-interaction-title" className="text-lg font-semibold text-[var(--ink)]">
            Anotar un contacto con cliente
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Registrá llamadas, mensajes de WhatsApp, correos o reuniones con sus acuerdos.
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
        {/* Tipo y Empresa */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Canal de contacto *
            </label>
            <select
              {...register('type')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] h-10"
            >
              <option value="call">Llamada telefónica</option>
              <option value="whatsapp">Mensaje WhatsApp</option>
              <option value="email">Correo electrónico</option>
              <option value="meeting">Reunión presencial / virtual</option>
              <option value="note">Nota interna</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Empresa vinculada *
            </label>
            <select
              {...register('accountId')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] h-10"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {errors.accountId && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.accountId.message}</p>
            )}
          </div>
        </div>

        {/* Título de la actividad */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Título o motivo *
          </label>
          <input
            type="text"
            placeholder="Ej. Llamada de revisión de cláusulas de entrega"
            {...register('title')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          />
          {errors.title && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.title.message}</p>
          )}
        </div>

        {/* Contenido / acuerdos */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Detalle, acuerdos y siguientes pasos
          </label>
          <textarea
            rows={3}
            placeholder="Puntos conversados, dudas del cliente y compromisos..."
            {...register('content')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] resize-none"
          />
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
            Guardar contacto
          </button>
        </div>
      </form>
    </Modal>
  );
};
