import React, { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NumericFormat } from 'react-number-format';
import { Modal } from '../common/Modal';
import { validateCuit, formatCuit } from '../../utils/cuitValidator';
import { Account, User } from '../../types/crm';

const newAccountSchema = z.object({
  name: z.string().trim().min(2, 'Ingresá el nombre o razón social de la empresa (mínimo 2 caracteres).'),
  cuit: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || validateCuit(val), {
      message: 'El CUIT ingresado no es válido (verificá el dígito verificador y los 11 dígitos).',
    }),
  industry: z.string().trim().min(2, 'Ingresá el rubro o industria.'),
  tier: z.enum(['Enterprise', 'Mid-Market', 'Growth']),
  province: z.string().optional(),
  employeeCount: z
    .number()
    .int()
    .min(1, 'Debe tener al menos 1 colaborador.'),
  annualRevenue: z
    .number()
    .min(0, 'El monto no puede ser negativo.'),
  assignedRepId: z.string().min(1, 'Seleccioná un responsable comercial.'),
});

export type NewAccountFormData = z.infer<typeof newAccountSchema>;

interface NewAccountModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: NewAccountFormData) => void;
  users: User[];
  initialAccount?: Account | null;
}

const PROVINCIAS_ARG = [
  'Ciudad Autónoma de Buenos Aires',
  'Buenos Aires',
  'Córdoba',
  'Santa Fe',
  'Mendoza',
  'Tucumán',
  'Entre Ríos',
  'Salta',
  'Misiones',
  'Chaco',
  'Corrientes',
  'San Juan',
  'Jujuy',
  'Río Negro',
  'Neuquén',
  'Formosa',
  'Chubut',
  'San Luis',
  'Catamarca',
  'La Rioja',
  'La Pampa',
  'Santa Cruz',
  'Tierra del Fuego',
];

export const NewAccountModal: React.FC<NewAccountModalProps> = ({
  open,
  onClose,
  onSubmit,
  users,
  initialAccount = null,
}) => {
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewAccountFormData>({
    resolver: zodResolver(newAccountSchema),
    defaultValues: {
      name: '',
      cuit: '',
      industry: 'Servicios Corporativos',
      tier: 'Mid-Market',
      province: 'Buenos Aires',
      employeeCount: 50,
      annualRevenue: 15000000,
      assignedRepId: users[0]?.id || '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (initialAccount) {
      reset({
        name: initialAccount.name,
        cuit: initialAccount.cuit || '',
        industry: initialAccount.industry,
        tier: initialAccount.tier,
        province: initialAccount.province || 'Buenos Aires',
        employeeCount: Math.max(1, initialAccount.employeeCount || 1),
        annualRevenue: initialAccount.annualRevenue || 0,
        assignedRepId: initialAccount.assignedRepId || users[0]?.id || '',
      });
    } else {
      reset({
        name: '',
        cuit: '',
        industry: 'Servicios Corporativos',
        tier: 'Mid-Market',
        province: 'Buenos Aires',
        employeeCount: 50,
        annualRevenue: 15000000,
        assignedRepId: users[0]?.id || '',
      });
    }
  }, [open, initialAccount, users, reset]);

  const handleFormSubmit = (data: NewAccountFormData) => {
    onSubmit(data);
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="new-account-title"
      panelClassName="p-6 text-sm max-w-lg"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
        <div>
          <h2 id="new-account-title" className="text-lg font-semibold text-[var(--ink)]">
            {initialAccount ? `Editar cuenta: ${initialAccount.name}` : 'Nueva cuenta de cliente'}
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            {initialAccount
              ? 'Actualizá los datos comerciales, fiscales y responsable asignado.'
              : 'Registrá la empresa en el directorio comercial con datos fiscales y de contacto.'}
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
        {/* Nombre / Razón Social */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Razón social o nombre comercial *
          </label>
          <input
            type="text"
            placeholder="Ej. Distribuidora Pampeana S.A."
            {...register('name')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          />
          {errors.name && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.name.message}</p>
          )}
        </div>

        {/* CUIT */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              CUIT (ARCA / AFIP)
            </label>
            <input
              type="text"
              placeholder="30-71234567-8"
              {...register('cuit')}
              onBlur={(e) => {
                const formatted = formatCuit(e.target.value);
                setValue('cuit', formatted, { shouldValidate: true });
              }}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] font-mono"
            />
            {errors.cuit && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.cuit.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Provincia
            </label>
            <select
              {...register('province')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            >
              {PROVINCIAS_ARG.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Rubro & Segmento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Rubro o industria *
            </label>
            <input
              type="text"
              placeholder="Ej. Logística, Alimentos..."
              {...register('industry')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            />
            {errors.industry && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.industry.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Tamaño de empresa
            </label>
            <select
              {...register('tier')}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            >
              <option value="Growth">Pyme</option>
              <option value="Mid-Market">Mediana</option>
              <option value="Enterprise">Grande</option>
            </select>
          </div>
        </div>

        {/* Colaboradores y Facturación anual */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Colaboradores aprox.
            </label>
            <input
              type="number"
              {...register('employeeCount', { valueAsNumber: true })}
              className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            />
            {errors.employeeCount && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.employeeCount.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Facturación anual estimada ($)
            </label>
            <Controller
              name="annualRevenue"
              control={control}
              render={({ field }) => (
                <NumericFormat
                  thousandSeparator="."
                  decimalSeparator=","
                  prefix="$ "
                  value={field.value}
                  onValueChange={(values) => {
                    field.onChange(values.floatValue ?? 0);
                  }}
                  className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)] font-mono"
                />
              )}
            />
            {errors.annualRevenue && (
              <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.annualRevenue.message}</p>
            )}
          </div>
        </div>

        {/* Responsable asignado */}
        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
            Responsable comercial asignado *
          </label>
          <select
            {...register('assignedRepId')}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.title})
              </option>
            ))}
          </select>
          {errors.assignedRepId && (
            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.assignedRepId.message}</p>
          )}
        </div>

        {/* Botones de acción */}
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
            {initialAccount ? 'Guardar cambios' : 'Guardar cuenta'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
