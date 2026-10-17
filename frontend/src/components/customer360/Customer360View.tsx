import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { Account, Contact, User, Deal, Interaction } from '../../types/crm';
import { formatCurrency } from '../../lib/utils';
import { ES_AR, formatAccountTier, formatDecisionRole, pluralize } from '../../i18n/es-AR';
import { ActionTooltip } from '../ui/tooltip';
import { useParams, useNavigate } from 'react-router-dom';
import { NewAccountModal, NewAccountFormData } from './NewAccountModal';
import { NewContactModal, NewContactFormData } from './NewContactModal';
import {
  Users,
  Mail,
  MessageCircle,
  Plus,
  Search,
  ExternalLink,
  HeartPulse,
  ArrowLeft,
  MapPin,
  FileText,
  Paperclip,
  Download,
  Trash2,
} from 'lucide-react';
import { toast } from '../ui/sonner';

interface AccountAttachment {
  id: string;
  name: string;
  sizeKb: number;
  type: string;
  uploadedAt: string;
  dataUrl: string;
}

const NOTES_STORAGE_KEY = 'mefisto_account_notes_v1';
const ATTACHMENTS_STORAGE_KEY = 'mefisto_account_attachments_v1';

type DossierTab = 'resumen' | 'contactos' | 'negocios' | 'historial' | 'notas';

export const Customer360View: React.FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [interactions, setInteractions] = useState<Interaction[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [activeTab, setActiveTab] = useState<DossierTab>('resumen');
  const [accountNotes, setAccountNotes] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(NOTES_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });
  const [accountAttachments, setAccountAttachments] = useState<Record<string, AccountAttachment[]>>(() => {
    try {
      const saved = localStorage.getItem(ATTACHMENTS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, AccountAttachment[]>) : {};
    } catch {
      return {};
    }
  });

  // Modals
  const [isNewAccountModalOpen, setIsNewAccountModalOpen] = useState(false);
  const [isNewContactModalOpen, setIsNewContactModalOpen] = useState(false);

  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const refresh = () => {
    const accs = crmStorage.getAccounts();
    setAccounts(accs);
    setContacts(crmStorage.getContacts());
    const usrs = crmStorage.getUsers().filter((u) => u.tenantId === crmStorage.getActiveTenant().id);
    setUsers(usrs);
    setDeals(crmStorage.getDeals());
    setInteractions(crmStorage.getInteractions());
    if (accs.length > 0 && !selectedAccount) {
      if (id) {
        const matching = accs.find((a) => a.id === id);
        setSelectedAccount(matching || accs[0]);
      } else {
        setSelectedAccount(accs[0]);
      }
    }
  };

  useEffect(() => {
    refresh();
    const unsub = crmStorage.subscribe(refresh);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (id && accounts.length > 0) {
      const found = accounts.find((a) => a.id === id);
      if (found) {
        setSelectedAccount(found);
      }
    }
  }, [id, accounts]);

  const handleCreateAccount = (data: NewAccountFormData) => {
    const created = crmStorage.addAccount({
      name: data.name,
      industry: data.industry,
      employeeCount: Number(data.employeeCount),
      annualRevenue: Number(data.annualRevenue),
      tier: data.tier,
      healthScore: 85,
      website: `https://${data.name.toLowerCase().replace(/\s+/g, '')}.com.ar`,
      assignedRepId: data.assignedRepId || (users[0]?.id ?? 'usr_sofia_albarracin'),
      cuit: data.cuit,
      province: data.province,
    });

    setIsNewAccountModalOpen(false);
    setSelectedAccount(created);
  };

  const handleCreateContact = (data: NewContactFormData) => {
    if (!selectedAccount) return;

    crmStorage.addContact({
      accountId: selectedAccount.id,
      name: data.name,
      role: data.role,
      email: data.email,
      phone: data.phone,
      decisionRole: data.decisionRole,
      sentiment: 'positive',
      lastContactDate: new Date().toISOString().split('T')[0],
      notes: 'Contacto sumado desde la ficha de la empresa.',
    });

    setIsNewContactModalOpen(false);
  };

  const filteredAccounts = accounts.filter((a) => {
    if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
    if (searchQuery) {
      const matchName = a.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchInd = a.industry.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchName && !matchInd) return false;
    }
    return true;
  });

  const accountContacts = contacts.filter((c) => c.accountId === selectedAccount?.id);
  const accountDeals = deals.filter((d) => d.accountId === selectedAccount?.id);
  const accountInteractions = interactions.filter((i) => i.accountId === selectedAccount?.id);

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--line)]">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
            {ES_AR.accounts.title}
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            {ES_AR.accounts.subtitle}
          </p>
        </div>

        <button
          onClick={() => setIsNewAccountModalOpen(true)}
          className="flex items-center gap-2 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white px-4 py-2.5 rounded-lg text-sm font-semibold shadow-sm transition active:scale-98 shrink-0 cursor-pointer"
        >
          <Plus size={16} />
          {ES_AR.accounts.newAccount}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-4 border-b border-[var(--line)] text-sm">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3.5 top-3 text-[var(--muted)]" />
          <input
            type="text"
            placeholder="Buscar empresa o rubro..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg pl-9 pr-3.5 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--blue)]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-[var(--muted)] font-medium">Tamaño:</span>
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filtrar por tamaño de empresa"
            className="bg-[var(--card)] border border-[var(--line)] px-3 py-1.5 rounded-lg text-xs text-[var(--ink)] font-medium focus:outline-none cursor-pointer"
          >
            <option value="all">Todos los tamaños</option>
            <option value="Growth">Pyme</option>
            <option value="Mid-Market">Mediana</option>
            <option value="Enterprise">Grande</option>
          </select>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 pb-12">
        {/* Left Column: Accounts Directory */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="text-xs font-semibold text-[var(--muted)]">
            Empresas registradas ({pluralize(filteredAccounts.length, 'empresa')})
          </div>

          <div className="flex flex-col gap-2.5 max-h-[660px] overflow-y-auto pr-1">
            {filteredAccounts.map((account) => {
              const isSelected = selectedAccount?.id === account.id;
              const cntCount = contacts.filter((c) => c.accountId === account.id).length;

              return (
                <div
                  key={account.id}
                  onClick={() => {
                    setSelectedAccount(account);
                    navigate(`/cuentas/${account.id}`);
                  }}
                  className={`p-4 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--card)] border-[var(--blue)] ring-2 ring-[var(--blue)]/30 shadow-sm'
                      : 'bg-[var(--card)] border-[var(--line)] hover:border-[var(--muted)] shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--ink)] text-[15px]">{account.name}</span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                        account.tier === 'Enterprise'
                          ? 'bg-[var(--blue)]/15 text-[var(--blue)]'
                          : account.tier === 'Mid-Market'
                          ? 'bg-[var(--blue)]/10 text-[var(--blue)]'
                          : 'bg-[var(--subtle)] text-[var(--muted)]'
                      }`}
                    >
                      {formatAccountTier(account.tier)}
                    </span>
                  </div>

                  <div className="text-xs text-[var(--muted)] mt-1 flex flex-wrap items-center gap-2">
                    <span>{account.industry}</span>
                    {account.province && <span>· {account.province}</span>}
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--line)] text-xs text-[var(--muted)] tabular-nums">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Users size={13} /> {pluralize(cntCount, 'contacto')}
                    </span>
                    <div className="flex items-center gap-1.5 font-medium">
                      <span>{ES_AR.accounts.healthScore}:</span>
                      <span
                        className={`font-semibold ${
                          account.healthScore >= 80
                            ? 'text-[#065F46] dark:text-[#6EE7B7]'
                            : 'text-[#78350F] dark:text-[#FDE68A]'
                        }`}
                      >
                        {account.healthScore}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Account Detail Dossier */}
        {selectedAccount ? (
          <div className="lg:col-span-7 bg-[var(--card)] border border-[var(--line)] rounded-md p-6 flex flex-col gap-5">
            {id && (
              <button
                onClick={() => navigate('/cuentas')}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs text-[var(--blue)] font-semibold mb-1 hover:underline"
              >
                <ArrowLeft size={14} />
                <span>Volver a todas las cuentas</span>
              </button>
            )}

            {/* Account Hero Banner with Rubro, Provincia & CUIT */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--line)]">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-xl font-bold text-[var(--ink)]">
                    {selectedAccount.name}
                  </h2>
                  <a
                    href={selectedAccount.website}
                    target="_blank"
                    rel="noreferrer"
                    title="Abrir sitio web"
                    aria-label={`Abrir sitio web de ${selectedAccount.name}`}
                    className="text-[var(--muted)] hover:text-[var(--blue)] transition"
                  >
                    <ExternalLink size={16} />
                  </a>
                </div>
                <div className="text-xs text-[var(--muted)] mt-1 flex flex-wrap items-center gap-2">
                  <span>{selectedAccount.industry}</span>
                  <span>· Empresa {formatAccountTier(selectedAccount.tier)}</span>
                  <span className="inline-flex items-center gap-1 text-[var(--ink)] font-medium">
                    <MapPin size={12} className="text-[var(--blue)]" />
                    {selectedAccount.province || 'Buenos Aires'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--subtle)] border border-[var(--line)] text-[var(--ink)] font-mono text-[11px]">
                    CUIT: {selectedAccount.cuit || '30-71429812-9'}
                  </span>
                </div>
              </div>

              {/* Health Score */}
              <div className="flex items-center gap-2.5 bg-[var(--paper)] border border-[var(--line)] px-3.5 py-2 rounded-md tabular-nums">
                <HeartPulse
                  size={18}
                  className={
                    selectedAccount.healthScore >= 80
                      ? 'text-[#065F46] dark:text-[#6EE7B7]'
                      : 'text-[#78350F] dark:text-[#FDE68A]'
                  }
                />
                <div>
                  <div className="text-[11px] text-[var(--muted)] font-medium">{ES_AR.accounts.healthScore}</div>
                  <div className="text-sm font-bold text-[var(--ink)]">
                    {selectedAccount.healthScore} / 100
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Metrics of Account (.ledger-strip) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] text-sm ledger-strip rounded-md overflow-hidden tabular-nums">
              <div className="p-4">
                <span className="text-xs text-[var(--muted)] block font-medium">Equipo</span>
                <strong className="text-[var(--ink)] text-sm">
                  {pluralize(selectedAccount.employeeCount, 'persona')}
                </strong>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--muted)] block font-medium">Facturación anual est.</span>
                <strong className="text-[var(--ink)] text-sm font-display">{formatCurrency(selectedAccount.annualRevenue)}</strong>
              </div>
              <div className="p-4">
                <span className="text-xs text-[var(--muted)] block font-medium">Vendedor a cargo</span>
                <strong className="text-[var(--ink)] text-sm">
                  {users.find((u) => u.id === selectedAccount.assignedRepId)?.name || 'Sin asignar'}
                </strong>
              </div>
            </div>

            {/* Dossier Section Tabs */}
            <div className="flex items-center gap-1.5 border-b border-[var(--line)] pb-2 overflow-x-auto text-xs">
              {(
                [
                  { key: 'resumen', label: 'Resumen completo' },
                  { key: 'contactos', label: `Contactos (${accountContacts.length})` },
                  { key: 'negocios', label: `Negocios (${accountDeals.length})` },
                  { key: 'historial', label: `Historial (${accountInteractions.length})` },
                  { key: 'notas', label: 'Notas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer shrink-0 ${
                    activeTab === tab.key
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Key Contacts (shown in Resumen and Contactos tabs) */}
            {(activeTab === 'resumen' || activeTab === 'contactos') && (
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <h3 className="text-sm font-semibold text-[var(--ink)]">
                    Contactos de la empresa ({pluralize(accountContacts.length, 'contacto')})
                  </h3>
                  <button
                    onClick={() => setIsNewContactModalOpen(true)}
                    className="flex items-center gap-1.5 text-xs text-[var(--blue)] hover:text-[var(--blue-ink)] font-semibold cursor-pointer"
                  >
                    <Plus size={15} /> Sumar contacto
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  {accountContacts.length === 0 ? (
                    <div className="p-5 border border-dashed border-[var(--line)] text-center text-sm text-[var(--muted)] rounded-md">
                      No hay contactos anotados todavía para esta empresa.
                    </div>
                  ) : (
                    accountContacts.map((contact) => {
                      const isDecisionMaker = contact.decisionRole === 'decision_maker';
                      const isChampion = contact.decisionRole === 'champion';
                      const isBlocker = contact.decisionRole === 'blocker';

                      return (
                        <div
                          key={contact.id}
                          className="p-4 rounded-md border border-[var(--line)] bg-[var(--paper)] transition text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3.5">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                                isDecisionMaker
                                  ? 'bg-[var(--blue)] text-white'
                                  : isChampion
                                  ? 'bg-[#065F46] text-white'
                                  : isBlocker
                                  ? 'bg-[#991B1B] text-white'
                                  : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
                              }`}
                            >
                              {contact.name.charAt(0)}
                            </div>

                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-[var(--ink)]">{contact.name}</span>
                                <span
                                  className={`text-xs px-2 py-0.5 rounded font-medium ${
                                    isDecisionMaker
                                      ? 'bg-[var(--blue)]/10 text-[var(--blue)] font-semibold'
                                      : isChampion
                                      ? 'badge-emerald'
                                      : isBlocker
                                      ? 'badge-rose'
                                      : 'bg-[var(--subtle)] text-[var(--ink)] border border-[var(--line)]'
                                  }`}
                                >
                                  {formatDecisionRole(contact.decisionRole)}
                                </span>
                              </div>
                              <div className="text-xs text-[var(--muted)] mt-0.5">{contact.role}</div>
                              {contact.notes && (
                                <div className="text-xs text-[var(--muted)] mt-1.5 bg-[var(--card)] p-2 rounded border border-[var(--line)] max-w-[68ch]">
                                  "{contact.notes}"
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Communication Buttons with Visible Text Labels */}
                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            {contact.phone && (
                              <ActionTooltip label={`Mandar WhatsApp a ${contact.name}`}>
                                <a
                                  href={`https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Enviar mensaje por WhatsApp a ${contact.name}`}
                                  className="group/wa px-2.5 py-1.5 rounded btn-whatsapp transition-all duration-150 touch-manipulation flex items-center gap-1.5 text-xs font-semibold"
                                >
                                  <MessageCircle
                                    size={15}
                                    aria-hidden="true"
                                    className="transition-transform duration-200 group-hover/wa:scale-115 group-hover/wa:-rotate-12"
                                  />
                                  <span>WhatsApp</span>
                                </a>
                              </ActionTooltip>
                            )}
                            {contact.email && (
                              <ActionTooltip label={`Enviar correo a ${contact.name}`}>
                                <a
                                  href={`mailto:${contact.email}`}
                                  aria-label={`Enviar correo a ${contact.name}`}
                                  className="group/mail px-2.5 py-1.5 rounded bg-[var(--subtle)] border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--blue)] hover:text-white active:scale-95 transition-all duration-150 touch-manipulation flex items-center gap-1.5 text-xs font-semibold"
                                >
                                  <Mail
                                    size={15}
                                    aria-hidden="true"
                                    className="transition-transform duration-200 group-hover/mail:scale-110"
                                  />
                                  <span>Correo</span>
                                </a>
                              </ActionTooltip>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* Related Active Deals (shown in Resumen and Negocios tabs) */}
            {(activeTab === 'resumen' || activeTab === 'negocios') && (
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">
                  Negocios con esta empresa ({pluralize(accountDeals.length, 'negocio')})
                </h3>
                <div className="flex flex-col gap-2.5 text-sm tabular-nums">
                  {accountDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="p-3.5 bg-[var(--paper)] border border-[var(--line)] rounded-md flex items-center justify-between"
                    >
                      <div>
                        <div className="font-semibold text-[var(--ink)]">{deal.title}</div>
                        <div className="text-xs text-[var(--muted)] mt-0.5">
                          Cierre estimado: {deal.expectedCloseDate}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-display font-bold text-[var(--ink)]">
                          {formatCurrency(deal.value, deal.currency || 'USD')}
                        </div>
                        <div className="text-xs text-[var(--blue)] font-semibold mt-0.5">
                          {deal.calculatedProbability}% chance
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Historial de Contacto Tab */}
            {activeTab === 'historial' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[var(--ink)]">
                  Historial de contactos ({pluralize(accountInteractions.length, 'registro')})
                </h3>
                {accountInteractions.length === 0 ? (
                  <div className="p-5 border border-dashed border-[var(--line)] rounded-md text-center text-xs text-[var(--muted)]">
                    Aún no se registraron llamadas, correos ni reuniones para esta cuenta.
                  </div>
                ) : (
                  accountInteractions.map((inter) => (
                    <div
                      key={inter.id}
                      className="p-3.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-xs space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-[var(--ink)] font-semibold">{inter.title}</strong>
                        <span className="text-[var(--muted)] tabular-nums">
                          {new Date(inter.createdAt).toLocaleDateString('es-AR')}
                        </span>
                      </div>
                      <p className="text-[var(--muted)] leading-relaxed">{inter.content}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Notas y Archivos Adjuntos Tab */}
            {activeTab === 'notas' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="account-notes-textarea"
                      className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]"
                    >
                      <FileText size={14} className="text-[var(--blue)]" />
                      <span>Notas comerciales e internas de {selectedAccount.name}</span>
                    </label>
                    <span className="text-[11px] text-[#065F46] dark:text-[#6EE7B7] font-medium">
                      Guardado automático
                    </span>
                  </div>
                  <textarea
                    id="account-notes-textarea"
                    rows={4}
                    value={
                      accountNotes[selectedAccount.id] ??
                      `Acuerdos comerciales, condiciones de pago habitual (30/60 días) y observaciones de entrega para ${selectedAccount.name}.`
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      setAccountNotes((prev) => {
                        const next = { ...prev, [selectedAccount.id]: val };
                        try {
                          localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
                        } catch {
                          // ignore quota
                        }
                        return next;
                      });
                    }}
                    className="w-full rounded-md border border-[var(--line)] bg-[var(--paper)] p-3 text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--blue)]"
                  />
                </div>

                {/* Archivos adjuntos locales (PDF, presupuestos, órdenes de compra) */}
                <div className="pt-4 border-t border-[var(--line)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5">
                        <Paperclip size={14} className="text-[var(--blue)]" />
                        <span>Archivos y documentos adjuntos (PDF, constancia CUIT, órdenes de compra)</span>
                      </h4>
                      <p className="text-[11px] text-[var(--muted)]">
                        Se guardan localmente en este navegador asociados a {selectedAccount.name}.
                      </p>
                    </div>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold transition cursor-pointer">
                      <Plus size={14} />
                      <span>Adjuntar archivo</span>
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.csv"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          if (file.size > 2 * 1024 * 1024) {
                            toast.error('El archivo supera el límite local de 2 MB');
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = () => {
                            const newAtt: AccountAttachment = {
                              id: `att_${Date.now()}`,
                              name: file.name,
                              sizeKb: Math.max(1, Math.round(file.size / 1024)),
                              type: file.type || 'application/octet-stream',
                              uploadedAt: new Date().toLocaleDateString('es-AR'),
                              dataUrl: String(reader.result || ''),
                            };
                            setAccountAttachments((prev) => {
                              const current = prev[selectedAccount.id] || [];
                              const next = { ...prev, [selectedAccount.id]: [newAtt, ...current] };
                              try {
                                localStorage.setItem(ATTACHMENTS_STORAGE_KEY, JSON.stringify(next));
                              } catch {
                                toast.error('No hay espacio suficiente para guardar el adjunto');
                              }
                              return next;
                            });
                            toast.success(`Archivo "${file.name}" adjuntado a ${selectedAccount.name}`);
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {(accountAttachments[selectedAccount.id] || []).length === 0 ? (
                    <div className="p-4 rounded-md border border-dashed border-[var(--line)] bg-[var(--paper)] text-center text-xs text-[var(--muted)]">
                      No hay archivos adjuntos todavía para esta cuenta.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(accountAttachments[selectedAccount.id] || []).map((att) => (
                        <div
                          key={att.id}
                          className="p-3 rounded-md border border-[var(--line)] bg-[var(--paper)] flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <FileText size={16} className="text-[var(--blue)] shrink-0" />
                            <div className="truncate">
                              <div className="font-semibold text-[var(--ink)] truncate">{att.name}</div>
                              <div className="text-[11px] text-[var(--muted)] tabular-nums">
                                {att.sizeKb} KB · Subido el {att.uploadedAt}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={att.dataUrl}
                              download={att.name}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--line)] bg-[var(--card)] hover:bg-[var(--subtle)] text-[var(--ink)] font-medium transition"
                            >
                              <Download size={13} />
                              <span>Descargar</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                setAccountAttachments((prev) => {
                                  const nextList = (prev[selectedAccount.id] || []).filter(
                                    (item) => item.id !== att.id
                                  );
                                  const next = { ...prev, [selectedAccount.id]: nextList };
                                  try {
                                    localStorage.setItem(ATTACHMENTS_STORAGE_KEY, JSON.stringify(next));
                                  } catch {
                                    // ignore
                                  }
                                  return next;
                                });
                                toast.success('Archivo eliminado');
                              }}
                              aria-label={`Eliminar adjunto ${att.name}`}
                              className="p-1.5 rounded text-[var(--muted)] hover:text-rose-600 hover:bg-rose-500/10 transition cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* New Account Modal */}
      <NewAccountModal
        open={isNewAccountModalOpen}
        onClose={() => setIsNewAccountModalOpen(false)}
        onSubmit={handleCreateAccount}
        users={users}
      />

      {/* New Contact Modal */}
      <NewContactModal
        open={isNewContactModalOpen && Boolean(selectedAccount)}
        onClose={() => setIsNewContactModalOpen(false)}
        onSubmit={handleCreateContact}
        accountName={selectedAccount?.name}
      />
    </div>
  );
};

