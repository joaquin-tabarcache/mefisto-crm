import React, { useState, useEffect } from 'react';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { NumericFormat } from 'react-number-format';
import { Modal } from '../common/Modal';
import { Stage, Account, User } from '../../types/crm';
import { crmStorage } from '../../services/storage';
import { AlertCircle, PlusCircle, X, ChevronDown, ChevronUp, Building2 } from 'lucide-react';

const DRAFT_STORAGE_KEY = 'mefisto_new_deal_draft';

const DealFormSchema = z.object({
  title: z.string().min(3, 'Ingresá un título de al menos 3 caracteres'),
  value: z.number().positive('El valor debe ser mayor a 0'),
  currency: z.enum(['USD', 'ARS']),
  accountId: z.string().min(1, 'Seleccioná una empresa'),
  stageId: z.string().min(1, 'Seleccioná una etapa'),
  assignedToId: z.string().min(1, 'Seleccioná un responsable'),
  priority: z.enum(['low', 'medium', 'high']),
  expectedCloseDate: z.string().min(1, 'Seleccioná una fecha estimada de cierre'),
});

export type DealFormData = z.infer<typeof DealFormSchema>;

interface NewDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DealFormData) => void;
  stages: Stage[];
  accounts: Account[];
  users: User[];
  defaultStageId?: string;
  defaultRepId?: string;
}

function getDefaultCloseDate(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export const NewDealModal: React.FC<NewDealModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  stages,
  accounts,
  users,
  defaultStageId,
  defaultRepId,
}) => {
  const [defaultCloseDate] = useState<string>(getDefaultCloseDate);
  const [showMoreFields, setShowMoreFields] = useState(false);
  const [isQuickCreatingAccount, setIsQuickCreatingAccount] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyIndustry, setNewCompanyIndustry] = useState('Comercio y distribución');

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DealFormData>({
    resolver: zodResolver(DealFormSchema),
    defaultValues: {
      title: '',
      value: 45000,
      currency: 'USD',
      accountId: accounts[0]?.id || '',
      stageId: defaultStageId || stages[0]?.id || '',
      assignedToId: defaultRepId || users[0]?.id || '',
      priority: 'medium',
      expectedCloseDate: defaultCloseDate,
    },
  });

  // Restore draft from sessionStorage when opening
  useEffect(() => {
    if (!isOpen) return;
    try {
      const saved = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<DealFormData>;
        if (parsed.title) setValue('title', parsed.title);
        if (parsed.value) setValue('value', parsed.value);
        if (parsed.currency) setValue('currency', parsed.currency);
      }
    } catch {
      // ignore
    }
    if (defaultStageId) setValue('stageId', defaultStageId);
    if (defaultRepId) setValue('assignedToId', defaultRepId);
  }, [isOpen, defaultStageId, defaultRepId, setValue]);

  const watchedTitle = useWatch({ control, name: 'title' });
  const watchedValue = useWatch({ control, name: 'value' });
  const currency = useWatch({ control, name: 'currency' }) || 'USD';

  useEffect(() => {
    if (!isOpen) return;
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ title: watchedTitle, value: watchedValue, currency })
      );
    } catch {
      // ignore
    }
  }, [isOpen, watchedTitle, watchedValue, currency]);

  const handleQuickCreateAccount = () => {
    if (!newCompanyName.trim()) return;
    const created = crmStorage.addAccount({
      name: newCompanyName.trim(),
      industry: newCompanyIndustry,
      employeeCount: 25,
      annualRevenue: 150000,
      tier: 'Growth',
      healthScore: 85,
      website: `https://${newCompanyName.trim().toLowerCase().replace(/\s+/g, '')}.com.ar`,
      assignedRepId: defaultRepId || users[0]?.id || 'usr_sofia_albarracin',
    });
    setValue('accountId', created.id, { shouldValidate: true });
    setNewCompanyName('');
    setIsQuickCreatingAccount(false);
  };

  const onValidSubmit = (data: DealFormData) => {
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    onSubmit(data);
    reset();
    onClose();
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      labelledBy="new-deal-title"
      maxWidthClass="max-w-md"
      panelClassName="p-6"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
        <h2 id="new-deal-title" className="text-lg font-bold font-display text-[var(--ink)]">
          Nuevo negocio
        </h2>
        <button
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="text-[var(--muted)] hover:text-[var(--ink)] p-1 rounded-md cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit(onValidSubmit)} className="space-y-4 pt-3 text-xs">
        {/* Title */}
        <div>
          <label htmlFor="deal-title" className="block text-[var(--ink)] font-semibold mb-1">
            Título del negocio *
          </label>
          <input
            id="deal-title"
            type="text"
            placeholder="Ej: Licencias WMS — 5 depósitos"
            {...register('title')}
            className={`w-full bg-[var(--card)] border rounded-lg px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none ${
              errors.title ? 'border-rose-500' : 'border-[var(--line)] focus:border-[var(--blue)]'
            }`}
          />
          {errors.title && (
            <p className="mt-1 text-rose-600 flex items-center gap-1 font-medium">
              <AlertCircle size={12} /> {errors.title.message}
            </p>
          )}
        </div>

        {/* Currency & Amount */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label htmlFor="deal-currency" className="block text-[var(--ink)] font-semibold mb-1">
              Moneda
            </label>
            <select
              id="deal-currency"
              {...register('currency')}
              className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg px-2 py-2 text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
            >
              <option value="USD">US$ (Dólares)</option>
              <option value="ARS">$ (Pesos)</option>
            </select>
          </div>

          <div className="col-span-2">
            <label htmlFor="deal-value" className="block text-[var(--ink)] font-semibold mb-1">
              Monto previsto *
            </label>
            <Controller
              name="value"
              control={control}
              render={({ field }) => (
                <NumericFormat
                  id="deal-value"
                  value={field.value}
                  thousandSeparator="."
                  decimalSeparator=","
                  prefix={currency === 'USD' ? 'US$ ' : '$ '}
                  onValueChange={(values) => {
                    field.onChange(values.floatValue || 0);
                  }}
                  className={`w-full bg-[var(--card)] border rounded-lg px-3 py-2 text-sm text-[var(--ink)] font-semibold focus:outline-none ${
                    errors.value ? 'border-rose-500' : 'border-[var(--line)] focus:border-[var(--blue)]'
                  }`}
                />
              )}
            />
            {errors.value && (
              <p className="mt-1 text-rose-600 flex items-center gap-1 font-medium">
                <AlertCircle size={12} /> {errors.value.message}
              </p>
            )}
          </div>
        </div>

        {/* Account with Inline Quick Create */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="deal-account" className="block text-[var(--ink)] font-semibold">
              Empresa / Cliente *
            </label>
            <button
              type="button"
              onClick={() => setIsQuickCreatingAccount((v) => !v)}
              className="text-[11px] font-semibold text-[var(--blue)] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Building2 size={12} />
              <span>{isQuickCreatingAccount ? 'Elegir existente' : '+ Crear empresa nueva'}</span>
            </button>
          </div>

          {isQuickCreatingAccount ? (
            <div className="p-3 rounded-lg border border-[var(--blue)]/40 bg-[var(--paper)] space-y-2">
              <input
                type="text"
                value={newCompanyName}
                onChange={(e) => setNewCompanyName(e.target.value)}
                placeholder="Nombre de la empresa nueva (ej. Metalúrgica Sur)"
                className="w-full bg-[var(--card)] border border-[var(--line)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCompanyIndustry}
                  onChange={(e) => setNewCompanyIndustry(e.target.value)}
                  placeholder="Rubro"
                  className="flex-1 bg-[var(--card)] border border-[var(--line)] rounded px-2.5 py-1.5 text-xs text-[var(--ink)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleQuickCreateAccount}
                  className="px-3 py-1.5 rounded bg-[var(--blue)] text-white font-semibold text-xs hover:bg-[var(--blue-ink)] cursor-pointer"
                >
                  Sumar empresa
                </button>
              </div>
            </div>
          ) : (
            <select
              id="deal-account"
              {...register('accountId')}
              className={`w-full bg-[var(--card)] border rounded-lg px-3 py-2 text-sm text-[var(--ink)] focus:outline-none ${
                errors.accountId ? 'border-rose-500' : 'border-[var(--line)] focus:border-[var(--blue)]'
              }`}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.tier})
                </option>
              ))}
            </select>
          )}
          {errors.accountId && (
            <p className="mt-1 text-rose-600 flex items-center gap-1 font-medium">
              <AlertCircle size={12} /> {errors.accountId.message}
            </p>
          )}
        </div>

        {/* Essential Stage selector */}
        <div>
          <label htmlFor="deal-stage" className="block text-[var(--ink)] font-semibold mb-1">
            Etapa inicial
          </label>
          <select
            id="deal-stage"
            {...register('stageId')}
            className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg px-3 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
          >
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {/* Collapsible "Más datos" section */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowMoreFields((prev) => !prev)}
            className="flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
          >
            {showMoreFields ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            <span>{showMoreFields ? 'Ocultar datos opcionales' : 'Más datos (prioridad, responsable, fecha de cierre)'}</span>
          </button>

          {showMoreFields && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 p-3 rounded-lg bg-[var(--paper)] border border-[var(--line)]">
              <div>
                <label htmlFor="deal-priority" className="block text-[var(--ink)] font-semibold mb-1">
                  Prioridad
                </label>
                <select
                  id="deal-priority"
                  {...register('priority')}
                  className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                >
                  <option value="low">Baja</option>
                  <option value="medium">Media</option>
                  <option value="high">Alta</option>
                </select>
              </div>

              <div>
                <label htmlFor="deal-rep" className="block text-[var(--ink)] font-semibold mb-1">
                  Responsable
                </label>
                <select
                  id="deal-rep"
                  {...register('assignedToId')}
                  className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="deal-date" className="block text-[var(--ink)] font-semibold mb-1">
                  Cierre estimado
                </label>
                <input
                  id="deal-date"
                  type="date"
                  {...register('expectedCloseDate')}
                  className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg px-2.5 py-2 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[var(--line)] bg-[var(--card)] hover:bg-[var(--subtle)] text-[var(--ink)] font-medium rounded-lg text-xs transition cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 bg-[var(--blue)] hover:bg-[var(--blue)]/90 text-white font-semibold rounded-lg text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <PlusCircle size={14} />
            <span>Guardar negocio</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

