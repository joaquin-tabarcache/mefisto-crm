import React, { useState, useEffect, useMemo } from 'react';
import { crmStorage } from '../../services/storage';
import {
  ObjectionPlaybook,
  CommunicationTemplate,
  Deal,
  Account,
  Contact,
  User,
  Tenant,
} from '../../types/crm';
import { formatCurrency } from '../../lib/utils';
import { ES_AR, interpolateTemplate, pluralize } from '../../i18n/es-AR';
import { toast } from '../ui/sonner';
import {
  Sparkles,
  Copy,
  Check,
  MessageSquare,
  Lightbulb,
  Mail,
  MessageCircle,
  AlertTriangle,
  Briefcase,
} from 'lucide-react';

const VARIABLE_LABELS: Record<string, string> = {
  contacto_nombre: 'Nombre del contacto',
  empresa: 'Empresa del cliente',
  remitente: 'Tu nombre',
  remitente_empresa: 'Tu empresa',
  remitente_telefono: 'Tu teléfono / WhatsApp',
  proceso_actual: 'Proceso a mejorar',
  problema_concreto: 'Problema puntual',
  horas_mensuales: 'Horas que ahorra al mes',
  agenda_link: 'Link o propuesta de agenda',
  valor: 'Monto de la propuesta',
  alcance_resumido: 'Resumen de qué incluye',
  meses_retorno: 'Meses para recuperar inversión',
  equipo_tecnico: 'Referente técnico',
  area_aprobacion: 'Quién aprueba (ej. socios / compras)',
  proximo_paso: 'Próximo paso concreto',
  fecha_reunion: 'Día y hora propuestos',
  dias_sin_contacto: 'Días sin hablar',
  deal_activo: 'Nombre del negocio',
  fecha_inicio: 'Fecha de arranque',
  equipo_cliente: 'Equipo del cliente',
  fecha_kickoff: 'Fecha de reunión inicial',
  fecha_accesos: 'Fecha para recibir datos',
  nombre_sponsor: 'Referente del cliente',
};

export const PlaybookView: React.FC = () => {
  const [playbooks, setPlaybooks] = useState<ObjectionPlaybook[]>(() => crmStorage.getPlaybooks());
  const [templates, setTemplates] = useState<CommunicationTemplate[]>(() => crmStorage.getTemplates());
  const [deals, setDeals] = useState<Deal[]>(() => crmStorage.getDeals());
  const [accounts, setAccounts] = useState<Account[]>(() => crmStorage.getAccounts());
  const [contacts, setContacts] = useState<Contact[]>(() => crmStorage.getContacts());
  const [activeUser, setActiveUser] = useState<User>(() => crmStorage.getActiveUser());
  const [activeTenant, setActiveTenant] = useState<Tenant>(() => crmStorage.getActiveTenant());

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedPlaybook, setSelectedPlaybook] = useState<ObjectionPlaybook>(() => crmStorage.getPlaybooks()[0]);
  const [copiedPlaybookId, setCopiedPlaybookId] = useState<string | null>(null);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    () => crmStorage.getTemplates()[0]?.id || ''
  );
  const [selectedDealId, setSelectedDealId] = useState<string>(() => crmStorage.getDeals()[0]?.id || '');

  // Editable dictionary of template variables
  const [customVars, setCustomVars] = useState<Record<string, string>>({
    proceso_actual: 'los pedidos y entregas',
    problema_concreto: 'las demoras de carga manual',
    horas_mensuales: '25',
    agenda_link: 'jueves 11 hs o viernes 15 hs',
    alcance_resumido: 'puesta en marcha en la operación principal',
    meses_retorno: '4',
    equipo_tecnico: 'el encargado de sistemas',
    area_aprobacion: 'administración',
    proximo_paso: 'revisar juntos los números finales',
    fecha_reunion: 'jueves a las 11 hs',
    fecha_inicio: 'lunes 20 de octubre',
    equipo_cliente: 'operaciones',
    fecha_kickoff: 'martes 14 a las 10 hs',
    fecha_accesos: 'viernes 17',
    remitente_telefono: '+54 9 11 5500-2400',
  });

  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  useEffect(() => {
    const sync = () => {
      const pbs = crmStorage.getPlaybooks();
      const tpls = crmStorage.getTemplates();
      const dls = crmStorage.getDeals();
      setPlaybooks(pbs);
      setTemplates(tpls);
      setDeals(dls);
      setAccounts(crmStorage.getAccounts());
      setContacts(crmStorage.getContacts());
      setActiveUser(crmStorage.getActiveUser());
      setActiveTenant(crmStorage.getActiveTenant());
      setSelectedPlaybook((prev) => pbs.find((p) => p.id === prev?.id) || pbs[0]);
      setSelectedDealId((prev) =>
        dls.length > 0 && !dls.some((d) => d.id === prev) ? dls[0].id : prev
      );
    };
    return crmStorage.subscribe(sync);
  }, []);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === selectedTemplateId) || templates[0],
    [templates, selectedTemplateId]
  );

  const selectedDeal = useMemo(
    () => deals.find((d) => d.id === selectedDealId) || deals[0] || null,
    [deals, selectedDealId]
  );

  const selectedAccount = useMemo(
    () => (selectedDeal ? accounts.find((a) => a.id === selectedDeal.accountId) : accounts[0]),
    [selectedDeal, accounts]
  );

  const selectedContact = useMemo(() => {
    if (!selectedDeal) return contacts[0];
    return (
      contacts.find((c) => c.id === selectedDeal.contactId) ||
      contacts.find((c) => c.accountId === selectedDeal.accountId) ||
      contacts[0]
    );
  }, [selectedDeal, contacts]);

  // Build effective variables combining selected deal/contact/tenant context + user overrides
  const effectiveVariables = useMemo<Record<string, string>>(() => {
    const contactFirstName = selectedContact?.name ? selectedContact.name.split(' ')[0] : '';
    const senderFirstName = activeUser?.name ? activeUser.name.split(' ')[0] : '';
    const base: Record<string, string> = {
      contacto_nombre: contactFirstName,
      nombre: contactFirstName,
      empresa: selectedAccount?.name || '',
      remitente: senderFirstName,
      mi_nombre: activeUser?.name || '',
      remitente_empresa: activeTenant?.name || '',
      valor: selectedDeal ? formatCurrency(selectedDeal.value, selectedDeal.currency || 'USD') : '',
      deal_activo: selectedDeal?.title || '',
      dias_sin_contacto: selectedDeal ? String(Math.max(selectedDeal.daysInStage, 5)) : '7',
      nombre_sponsor: contactFirstName,
      ...customVars,
    };
    return base;
  }, [selectedContact, selectedAccount, selectedDeal, activeUser, activeTenant, customVars]);

  const bodyInterpolation = useMemo(
    () =>
      interpolateTemplate(
        selectedTemplate?.body || '',
        effectiveVariables,
        activeTenant?.name
      ),
    [selectedTemplate, effectiveVariables, activeTenant]
  );

  const subjectInterpolation = useMemo(
    () =>
      interpolateTemplate(
        selectedTemplate?.subject || '',
        effectiveVariables,
        activeTenant?.name
      ),
    [selectedTemplate, effectiveVariables, activeTenant]
  );

  // List of all unique variable keys present in current template (subject + body)
  const templateVariableKeys = useMemo(() => {
    const combined = new Set<string>([
      ...subjectInterpolation.allVariables,
      ...bodyInterpolation.allVariables,
    ]);
    return Array.from(combined);
  }, [subjectInterpolation.allVariables, bodyInterpolation.allVariables]);

  const missingVars = useMemo(() => {
    const combined = new Set<string>([
      ...subjectInterpolation.missingVariables,
      ...bodyInterpolation.missingVariables,
    ]);
    return Array.from(combined);
  }, [subjectInterpolation.missingVariables, bodyInterpolation.missingVariables]);

  const handleVarChange = (key: string, val: string) => {
    setCustomVars((prev) => ({
      ...prev,
      [key]: val,
    }));
  };

  const handleCopyScript = (script: string, id: string) => {
    navigator.clipboard.writeText(script);
    setCopiedPlaybookId(id);
    toast.success('Respuesta copiada al portapapeles');
    setTimeout(() => setCopiedPlaybookId(null), 2500);
  };

  const handleCopyTemplate = () => {
    if (missingVars.length > 0) {
      toast.error('Faltan completar datos en el mensaje', {
        description: `Completá los campos resaltados en amarillo (${missingVars.map((v) => VARIABLE_LABELS[v] || v).join(', ')}) para no mandar texto sin reemplazar.`,
      });
      return;
    }
    navigator.clipboard.writeText(bodyInterpolation.renderedText);
    setCopiedTemplate(true);
    toast.success('Mensaje listo y copiado al portapapeles');
    setTimeout(() => setCopiedTemplate(false), 2500);
  };

  const handleLaunchWhatsApp = () => {
    if (missingVars.length > 0) {
      toast.error('Completá los datos en amarillo antes de abrir WhatsApp', {
        description: `Falta: ${missingVars.map((v) => VARIABLE_LABELS[v] || v).join(', ')}`,
      });
      return;
    }
    const phoneDigits = selectedContact?.phone ? selectedContact.phone.replace(/[^0-9]/g, '') : '';
    if (!phoneDigits || phoneDigits.length < 10) {
      toast.error('El contacto no tiene un número de celular válido para WhatsApp', {
        description: 'Agregá el teléfono móvil en formato argentino (+54 9 11 ...) desde la ficha de la empresa.',
      });
      return;
    }
    setSendingWhatsApp(true);
    const normalizedArPhone = phoneDigits.startsWith('54') ? phoneDigits : `549${phoneDigits}`;
    const text = encodeURIComponent(bodyInterpolation.renderedText);
    window.open(`https://wa.me/${normalizedArPhone}?text=${text}`, '_blank');
    setTimeout(() => setSendingWhatsApp(false), 2200);
  };

  const handleLaunchEmail = () => {
    if (missingVars.length > 0) {
      toast.error('Completá los datos en amarillo antes de redactar el correo', {
        description: `Falta: ${missingVars.map((v) => VARIABLE_LABELS[v] || v).join(', ')}`,
      });
      return;
    }
    const subject = encodeURIComponent(subjectInterpolation.renderedText || 'Seguimiento comercial');
    const body = encodeURIComponent(bodyInterpolation.renderedText);
    const toEmail = selectedContact?.email || '';
    window.open(`mailto:${toEmail}?subject=${subject}&body=${body}`, '_blank');
  };

  const categories = ['all', 'Presupuesto', 'Competencia', 'Timing / Prioridad', 'Riesgo / Seguridad'];

  const filteredPlaybooks = playbooks.filter((p) => {
    if (activeCategory === 'all') return true;
    return p.category === activeCategory;
  });

  return (
    <div className="flex-1 flex flex-col px-4 lg:px-8 pt-4 lg:pt-5 pb-20 md:pb-8 max-w-7xl mx-auto w-full">
      {/* Editorial Header */}
      <div className="pb-4 border-b border-[var(--line)]">
        <h1 className="text-2xl lg:text-[26px] font-bold font-display text-[var(--ink)] leading-tight">
          {ES_AR.guides.title}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] mt-0.5 max-w-[68ch]">
          {ES_AR.guides.subtitle}
        </p>
      </div>

      {/* 2 Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 pb-6">
        {/* Left Column: Objection Handling */}
        <div className="lg:col-span-7 flex flex-col gap-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-[var(--ink)] flex items-center gap-2">
              <Sparkles size={16} className="text-[var(--blue)]" aria-hidden="true" />
              {ES_AR.guides.objectionsTitle}
            </h2>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-md font-medium btn-press cursor-pointer shrink-0 ${
                  activeCategory === cat
                    ? 'bg-[var(--ink)] text-[var(--paper)] font-semibold'
                    : 'bg-[var(--card)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {cat === 'all' ? 'Todas' : cat}
              </button>
            ))}
          </div>

          {/* List of Playbook Cards */}
          <div className="flex flex-col gap-2.5">
            {filteredPlaybooks.map((pb) => {
              const isSelected = selectedPlaybook?.id === pb.id;

              return (
                <div
                  key={pb.id}
                  onClick={() => setSelectedPlaybook(pb)}
                  className={`p-4 rounded-md border transition-[border-color,background-color] duration-150 cursor-pointer text-sm ${
                    isSelected
                      ? 'bg-[var(--card)] border-[var(--blue)] border-l-2 border-l-[var(--blue)]'
                      : 'bg-[var(--card)] border-[var(--line)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--blue)] font-semibold bg-[var(--blue)]/10 px-2 py-0.5 rounded">
                      {pb.category}
                    </span>
                    <span className="text-[11px] text-[var(--muted)] font-medium">Guía práctica</span>
                  </div>

                  <h3 className="font-semibold text-[15px] text-[var(--ink)] mt-2">{pb.title}</h3>

                  <div className="mt-2 text-xs text-[var(--muted)] bg-[var(--paper)] px-3 py-2.5 rounded-md border border-[var(--line)]">
                    <strong className="text-[var(--ink)] block mb-0.5">Cuando el cliente te dice:</strong>
                    “{pb.customerObjection}”
                  </div>

                  {isSelected && (
                    <div className="mt-3.5 pt-3.5 border-t border-[var(--line)] flex flex-col gap-3 max-w-[68ch] animate-card-enter">
                      <div>
                        <span className="text-xs font-semibold text-[#065F46] dark:text-[#6EE7B7] block mb-1">
                          Cómo encararlo:
                        </span>
                        <p className="text-xs text-[var(--ink)] leading-relaxed">{pb.counterStrategy}</p>
                      </div>

                      {/* Script Box */}
                      <div className="bg-[var(--paper)] p-3.5 rounded-md border border-[var(--blue)]/35">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-[var(--blue)] flex items-center gap-1.5">
                            <Lightbulb size={13} aria-hidden="true" /> Qué decir paso a paso:
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyScript(pb.battleTestedScript, pb.id);
                            }}
                            className="flex items-center gap-1 text-xs font-semibold text-[var(--blue)] hover:underline btn-press cursor-pointer"
                          >
                            {copiedPlaybookId === pb.id ? (
                              <>
                                <Check size={13} className="text-[#065F46] dark:text-[#6EE7B7] animate-pop" aria-hidden="true" /> ¡Copiado!
                              </>
                            ) : (
                              <>
                                <Copy size={12} aria-hidden="true" /> Copiar respuesta
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-sm text-[var(--ink)] whitespace-pre-line leading-relaxed max-w-[65ch]">
                          {pb.battleTestedScript}
                        </p>
                      </div>

                      {/* Proof Points */}
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)] block mb-1">
                          Datos que respaldan esta respuesta:
                        </span>
                        <ul className="list-disc list-inside text-xs text-[var(--muted)] space-y-1">
                          {pb.proofPoints.map((pt, idx) => (
                            <li key={idx}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Ready-to-send Messages with Live Variable Replacement */}
        <div className="lg:col-span-5 flex flex-col gap-3.5">
          <h2 className="text-base sm:text-lg font-semibold text-[var(--ink)] flex items-center gap-2">
            <MessageSquare size={16} className="text-[var(--blue)]" aria-hidden="true" />
            {ES_AR.guides.templatesTitle}
          </h2>

          <div className="bg-[var(--card)] border border-[var(--line)] rounded-md p-4 lg:p-5 flex flex-col gap-3.5 text-sm">
            {/* Step 1: Deal / Client Context Selector */}
            <div>
              <label
                htmlFor="deal-context-select"
                className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)] mb-1.5"
              >
                <Briefcase size={13} className="text-[var(--blue)]" aria-hidden="true" />
                <span>1. Elegí el negocio o cliente</span>
              </label>
              <select
                id="deal-context-select"
                aria-label="Elegir negocio para completar el mensaje"
                value={selectedDeal?.id || ''}
                onChange={(e) => {
                  const nextDealId = e.target.value;
                  setSelectedDealId(nextDealId);
                  setCustomVars((prev) => {
                    const next = { ...prev };
                    delete next.contacto_nombre;
                    delete next.empresa;
                    delete next.valor;
                    delete next.deal_activo;
                    delete next.dias_sin_contacto;
                    return next;
                  });
                }}
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md p-2.5 text-xs text-[var(--ink)] font-medium focus:outline-none focus:border-[var(--blue)] cursor-pointer"
              >
                {deals.map((d) => {
                  const acc = accounts.find((a) => a.id === d.accountId);
                  const cnt =
                    contacts.find((c) => c.id === d.contactId) ||
                    contacts.find((c) => c.accountId === d.accountId);
                  return (
                    <option key={d.id} value={d.id}>
                      {acc?.name || 'Empresa'} — {cnt?.name || 'Sin contacto'} ({d.title})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Step 2: Template Selector */}
            <div>
              <label htmlFor="template-select" className="block text-xs font-semibold text-[var(--ink)] mb-1.5">
                2. Elegí qué mensaje querés mandar
              </label>
              <select
                id="template-select"
                aria-label="Plantilla a utilizar"
                value={selectedTemplate?.id || ''}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-md p-2.5 text-xs text-[var(--ink)] font-medium focus:outline-none focus:border-[var(--blue)] cursor-pointer"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.channel === 'email' ? 'Correo' : 'WhatsApp'}] {t.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Step 3: Dynamic Variable Inputs for the active template */}
            <div className="bg-[var(--paper)] p-3.5 rounded-md border border-[var(--line)] flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--ink)] font-semibold">
                  3. Revisá o editá los datos
                </span>
                <span className="text-[11px] text-[var(--muted)] truncate">
                  {activeTenant?.name}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {templateVariableKeys.map((varKey) => {
                  const val = effectiveVariables[varKey] ?? '';
                  const isMissing = !val.trim();
                  return (
                    <div key={varKey}>
                      <label className="text-[11px] text-[var(--muted)] block mb-1 font-medium truncate">
                        {VARIABLE_LABELS[varKey] || varKey}
                      </label>
                      <input
                        type="text"
                        value={val}
                        placeholder={`Completar ${VARIABLE_LABELS[varKey] || varKey}...`}
                        onChange={(e) => handleVarChange(varKey, e.target.value)}
                        className={`w-full rounded-md p-2 text-xs text-[var(--ink)] focus:outline-none transition-colors ${
                          isMissing
                            ? 'badge-amber placeholder:text-[#78350F]/70 dark:placeholder:text-[#FDE68A]/70'
                            : 'bg-[var(--card)] border border-[var(--line)] focus:border-[var(--blue)]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 4: Live Preview */}
            <div>
              <div className="flex items-center justify-between mb-1.5 gap-2">
                <label className="block text-xs font-semibold text-[var(--ink)]">
                  Vista previa en vivo
                </label>
                {missingVars.length > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded badge-amber font-semibold">
                    <AlertTriangle size={11} aria-hidden="true" />
                    Falta {pluralize(missingVars.length, 'dato')}
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-[#065F46] dark:text-[#6EE7B7]">
                    Listo para mandar
                  </span>
                )}
              </div>

              {selectedTemplate?.subject && (
                <div className="text-xs text-[var(--ink)] font-semibold bg-[var(--paper)] p-2.5 rounded-t-md border-t border-x border-[var(--line)]">
                  <span className="text-[var(--muted)] mr-1">Asunto:</span>
                  {subjectInterpolation.segments.map((seg, i) =>
                    seg.type === 'missing' ? (
                      <mark
                        key={i}
                        className="bg-amber-300 dark:bg-amber-500/40 text-amber-950 dark:text-amber-100 px-1.5 py-0.5 rounded font-bold"
                      >
                        Falta: {VARIABLE_LABELS[seg.variableName || ''] || seg.content}
                      </mark>
                    ) : seg.type === 'filled' ? (
                      <span key={i} className="text-[var(--blue)] font-semibold">
                        {seg.content}
                      </span>
                    ) : (
                      <span key={i}>{seg.content}</span>
                    )
                  )}
                </div>
              )}

              <div
                tabIndex={0}
                role="region"
                aria-label="Vista previa del mensaje"
                className={`p-3.5 bg-[var(--paper)] border border-[var(--line)] ${
                  selectedTemplate?.subject ? 'rounded-b-md' : 'rounded-md'
                } text-xs text-[var(--ink)] whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto`}
              >
                {bodyInterpolation.segments.map((seg, i) =>
                  seg.type === 'missing' ? (
                    <mark
                      key={i}
                      className="bg-amber-300 dark:bg-amber-500/40 text-amber-950 dark:text-amber-100 px-1.5 py-0.5 rounded font-bold mx-0.5"
                    >
                      [Completar: {VARIABLE_LABELS[seg.variableName || ''] || seg.variableName}]
                    </mark>
                  ) : seg.type === 'filled' ? (
                    <span
                      key={i}
                      className="font-semibold text-[var(--ink)] underline decoration-[var(--blue)]/40 decoration-2 underline-offset-2"
                    >
                      {seg.content}
                    </span>
                  ) : (
                    <span key={i}>{seg.content}</span>
                  )
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="flex-1 flex items-center justify-center gap-2 border border-[var(--line)] bg-[var(--paper)] hover:bg-[var(--subtle)] text-[var(--ink)] py-2.5 px-3 rounded-md text-xs font-semibold btn-press group/copy cursor-pointer"
              >
                {copiedTemplate ? (
                  <>
                    <Check size={14} className="text-[#065F46] dark:text-[#6EE7B7] animate-pop" aria-hidden="true" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} className="transition-transform duration-150 group-hover/copy:scale-110" aria-hidden="true" />
                    <span>Copiar mensaje</span>
                  </>
                )}
              </button>

              {selectedTemplate?.channel === 'whatsapp' ? (
                <button
                  type="button"
                  onClick={handleLaunchWhatsApp}
                  className="flex-1 flex items-center justify-center gap-2 btn-whatsapp py-2.5 px-4 rounded-md text-xs font-semibold group/wa cursor-pointer"
                >
                  {sendingWhatsApp ? (
                    <>
                      <Check size={15} aria-hidden="true" className="animate-pop text-white" />
                      <span>¡Abriendo WhatsApp!</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle
                        size={15}
                        aria-hidden="true"
                        className="transition-transform duration-150 group-hover/wa:scale-110"
                      />
                      <span>Mandar por WhatsApp</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLaunchEmail}
                  className="flex-1 flex items-center justify-center gap-2 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white py-2.5 px-3 rounded-md text-xs font-semibold btn-press group/mail cursor-pointer"
                >
                  <Mail
                    size={15}
                    aria-hidden="true"
                    className="transition-transform duration-150 group-hover/mail:scale-110"
                  />
                  <span>Mandar por correo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
