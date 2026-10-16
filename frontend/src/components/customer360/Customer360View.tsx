import React, { useState, useEffect } from 'react';
import { crmStorage } from '../../services/storage';
import { Account, Contact, User, Deal } from '../../types/crm';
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
} from 'lucide-react';

export const Customer360View: React.FC = () => {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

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

                  <div className="text-xs text-[var(--muted)] mt-1">{account.industry}</div>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--line)] text-xs text-[var(--muted)]">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Users size={13} /> {pluralize(cntCount, 'contacto')}
                    </span>
                    <div className="flex items-center gap-1.5 font-medium">
                      <span>{ES_AR.accounts.healthScore}:</span>
                      <span
                        className={`font-semibold ${
                          account.healthScore >= 80
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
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
          <div className="lg:col-span-7 bg-[var(--card)] border border-[var(--line)] rounded-xl p-6 flex flex-col gap-6 shadow-xs">
            {id && (
              <button
                onClick={() => navigate('/cuentas')}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs text-[var(--blue)] font-semibold mb-2 hover:underline"
              >
                <ArrowLeft size={14} />
                <span>Volver a todas las cuentas</span>
              </button>
            )}
            {/* Account Hero Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[var(--line)]">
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
                    className="text-[var(--muted)] hover:text-[var(--blue)] transition"
                  >
                    <ExternalLink size={16} />
                  </a>
                </div>
                <div className="text-sm text-[var(--muted)] mt-1">
                  {selectedAccount.industry} · Empresa {formatAccountTier(selectedAccount.tier)}
                </div>
              </div>

              {/* Health Score */}
              <div className="flex items-center gap-2.5 bg-[var(--paper)] border border-[var(--line)] px-3.5 py-2 rounded-lg">
                <HeartPulse
                  size={18}
                  className={
                    selectedAccount.healthScore >= 80 ? 'text-emerald-500' : 'text-amber-500'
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

            {/* Quick Metrics of Account */}
            <div className="grid grid-cols-3 gap-4 text-sm bg-[var(--paper)] p-4 rounded-xl border border-[var(--line)]">
              <div>
                <span className="text-xs text-[var(--muted)] block font-medium">Equipo</span>
                <strong className="text-[var(--ink)] text-sm">
                  {pluralize(selectedAccount.employeeCount, 'persona')}
                </strong>
              </div>
              <div>
                <span className="text-xs text-[var(--muted)] block font-medium">Facturación anual est.</span>
                <strong className="text-[var(--ink)] text-sm">{formatCurrency(selectedAccount.annualRevenue)}</strong>
              </div>
              <div>
                <span className="text-xs text-[var(--muted)] block font-medium">Vendedor a cargo</span>
                <strong className="text-[var(--ink)] text-sm">
                  {users.find((u) => u.id === selectedAccount.assignedRepId)?.name || 'Sin asignar'}
                </strong>
              </div>
            </div>

            {/* Key Contacts */}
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
                  <div className="p-5 border border-dashed border-[var(--line)] text-center text-sm text-[var(--muted)] rounded-xl">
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
                        className={`p-4 rounded-xl border transition text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isBlocker
                            ? 'bg-rose-500/5 border-rose-500/30'
                            : isChampion
                            ? 'bg-emerald-500/5 border-emerald-500/30'
                            : 'bg-[var(--paper)] border-[var(--line)]'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                              isDecisionMaker
                                ? 'bg-[var(--blue)] text-white'
                                : isChampion
                                ? 'bg-emerald-600 text-white'
                                : isBlocker
                                ? 'bg-rose-600 text-white'
                                : 'bg-[var(--subtle)] text-[var(--ink)]'
                            }`}
                          >
                            {contact.name.charAt(0)}
                          </div>

                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[var(--ink)]">{contact.name}</span>
                              <span
                                className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                                  isDecisionMaker
                                    ? 'bg-[var(--blue)]/15 text-[var(--blue)]'
                                    : isChampion
                                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400'
                                    : isBlocker
                                    ? 'bg-rose-600/15 text-rose-700 dark:text-rose-400'
                                    : 'bg-[var(--subtle)] text-[var(--muted)]'
                                }`}
                              >
                                {formatDecisionRole(contact.decisionRole)}
                              </span>
                            </div>
                            <div className="text-xs text-[var(--muted)] mt-0.5">{contact.role}</div>
                            {contact.notes && (
                              <div className="text-xs text-[var(--muted)] mt-1.5 bg-[var(--card)] p-2 rounded-lg border border-[var(--line)]">
                                "{contact.notes}"
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Communication Buttons */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          {contact.phone && (
                            <ActionTooltip label={`Mandar WhatsApp a ${contact.name}`}>
                              <a
                                href={`https://wa.me/${contact.phone.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Enviar mensaje por WhatsApp a ${contact.name}`}
                                className="group/wa p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 hover:bg-[#15803d] dark:hover:bg-[#16a34a] hover:text-white hover:border-transparent active:scale-95 transition-all duration-150 touch-manipulation hover:shadow-[0_2px_8px_var(--whatsapp-glow)]"
                              >
                                <MessageCircle
                                  size={16}
                                  aria-hidden="true"
                                  className="transition-transform duration-200 group-hover/wa:scale-115 group-hover/wa:-rotate-12"
                                />
                              </a>
                            </ActionTooltip>
                          )}
                          {contact.email && (
                            <ActionTooltip label={`Enviar correo a ${contact.name}`}>
                              <a
                                href={`mailto:${contact.email}`}
                                aria-label={`Enviar correo a ${contact.name}`}
                                className="group/mail p-2 rounded-lg bg-[var(--subtle)] text-[var(--muted)] hover:bg-[var(--blue)] hover:text-white active:scale-95 transition-all duration-150 touch-manipulation"
                              >
                                <Mail
                                  size={16}
                                  aria-hidden="true"
                                  className="transition-transform duration-200 group-hover/mail:scale-110"
                                />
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

            {/* Related Active Deals */}
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)] mb-3">
                Negocios con esta empresa ({pluralize(accountDeals.length, 'negocio')})
              </h3>
              <div className="flex flex-col gap-2.5 text-sm">
                {accountDeals.map((deal) => (
                  <div
                    key={deal.id}
                    className="p-3.5 bg-[var(--paper)] border border-[var(--line)] rounded-xl flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-[var(--ink)]">{deal.title}</div>
                      <div className="text-xs text-[var(--muted)] mt-0.5">
                        Cierre estimado: {deal.expectedCloseDate}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-[var(--ink)]">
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
