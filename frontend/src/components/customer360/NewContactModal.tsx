import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Modal } from '../common/Modal';
import { isValidArgentinePhone, formatArgentinePhoneNumber } from '../../utils/phoneUtils';
import { Contact } from '../../types/crm';

const newContactSchema = z.object({
  name: z.string().trim().min(2, 'Ingresá el nombre y apellido del contacto (mínimo 2 caracteres).'),
  role: z.string().trim().min(2, 'Ingresá el cargo o función dentro de la empresa.'),
  email: z
    .string()
    .trim()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: 'Ingresá un correo electrónico válido (ej. nombre@empresa.com).',
    }),
  phone: z
    .string()
    .trim()
    .refine((val) => !val || isValidArgentinePhone(val), {
      message: 'Ingresá un número de teléfono o WhatsApp argentino válido (ej. 11 2345-6789 o +54 9 11...).',
    }),
  decisionRole: z.enum(['decision_maker', 'champion', 'influencer', 'blocker', 'user']),
});

export type NewContactFormData = z.infer<typeof newContactSchema>;

interface NewContactModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: NewContactFormData) => void;
  accountName?: string;
  initialContact?: Contact | null;
}

export const NewContactModal: React.FC<NewContactModalProps> = ({
  open,
  onClose,
  onSubmit,
  accountName,
  initialContact = null,
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewContactFormData>({
    resolver: zodResolver(newContactSchema),
    defaultValues: {
      name: '',
      role: 'Ejecutivo de Área',
      email: '',
      phone: '',
      decisionRole: 'champion',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialContact) {
      reset({
        name: initialContact.name,
        role: initialContact.role,
        email: initialContact.email || '',
        phone: initialContact.phone || '',
        decisionRole: initialContact.decisionRole,
      });
    } else {
      reset({
        name: '',
        role: 'Ejecutivo de Área',
        email: '',
        phone: '',
        decisionRole: 'champion',
      });
    }
  }, [open, initialContact, reset]);

  const handleFormSubmit = (data: NewContactFormData) => {
    onSubmit(data);
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="new-contact-title"
      panelClassName="p-6 text-sm max-w-lg"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
        <div>
          <h2 id="new-contact-title" className="text-lg font-semibold text-[var(--ink)]">
            {initialContact
              ? `Editar contacto: ${initialContact.name}`
              : `Nuevo contacto ${accountName ? `para ${accountName}` : ''}`}
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {initialContact
              ? 'Actualizá los datos de comunicación y rol de decisión.'
              : 'Agregá una persona de contacto clave para llamadas, correos y WhatsApp.'}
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
        {/* Nombre completo */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Nombre y apellido *
          </label>
          <input
            type="text"
            placeholder="Ej. Mariano Benítez"
            {...register('name')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          />
          {errors.name && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.name.message}</p>
          )}
        </div>

        {/* Cargo */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Cargo o puesto *
          </label>
          <input
            type="text"
            placeholder="Ej. Gerente de Operaciones"
            {...register('role')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          />
          {errors.role && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.role.message}</p>
          )}
        </div>

        {/* Contacto: Email & Teléfono */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Correo electrónico
            </label>
            <input
              type="email"
              placeholder="correo@empresa.com"
              {...register('email')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            />
            {errors.email && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Teléfono / WhatsApp
            </label>
            <input
              type="text"
              placeholder="+54 9 11 2345-6789"
              {...register('phone')}
              onBlur={(e) => {
                const formatted = formatArgentinePhoneNumber(e.target.value);
                setValue('phone', formatted, { shouldValidate: true });
              }}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] font-mono"
            />
            {errors.phone && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.phone.message}</p>
            )}
          </div>
        </div>

        {/* Rol en la decisión */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Rol en la decisión de compra *
          </label>
          <select
            {...register('decisionRole')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          >
            <option value="decision_maker">Quien decide (aprueba presupuestos y firma)</option>
            <option value="champion">Promotor interno (impulsa el proyecto dentro de la empresa)</option>
            <option value="influencer">Evaluador técnico / asesor</option>
            <option value="user">Usuario final de la solución</option>
            <option value="blocker">Observador con objeciones / riesgo</option>
          </select>
          {errors.decisionRole && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.decisionRole.message}</p>
          )}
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
            {initialContact ? 'Guardar cambios' : 'Guardar contacto'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
