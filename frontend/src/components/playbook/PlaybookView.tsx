import React, { useState } from 'react';
import { crmStorage } from '../../services/storage';
import { ObjectionPlaybook, CommunicationTemplate } from '../../types/crm';
import {
  Sparkles,
  Copy,
  Check,
  Send,
  MessageSquare,
  Lightbulb,
  Mail,
  MessageCircle,
} from 'lucide-react';

export const PlaybookView: React.FC = () => {
  const playbooks = crmStorage.getPlaybooks();
  const templates = crmStorage.getTemplates();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedPlaybook, setSelectedPlaybook] = useState<ObjectionPlaybook>(playbooks[0]);
  const [copiedPlaybookId, setCopiedPlaybookId] = useState<string | null>(null);

  // Template variables simulator
  const [selectedTemplate, setSelectedTemplate] = useState<CommunicationTemplate>(templates[0]);
  const [clientName, setClientName] = useState('Martín');
  const [clientCompany, setClientCompany] = useState('Frigoríficos del Plata');
  const [repName, setRepName] = useState('Sofía Albarracín');
  const [repTitle, setRepTitle] = useState('Senior Account Executive');
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  const handleCopyScript = (script: string, id: string) => {
    navigator.clipboard.writeText(script);
    setCopiedPlaybookId(id);
    setTimeout(() => setCopiedPlaybookId(null), 2500);
  };

  const getRenderedTemplateBody = () => {
    return selectedTemplate.body
      .replace(/{{nombre}}/g, clientName)
      .replace(/{{empresa}}/g, clientCompany)
      .replace(/{{mi_nombre}}/g, repName)
      .replace(/{{mi_cargo}}/g, repTitle);
  };

  const handleCopyTemplate = () => {
    navigator.clipboard.writeText(getRenderedTemplateBody());
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2500);
  };

  const handleLaunchWhatsApp = () => {
    setSendingWhatsApp(true);
    const text = encodeURIComponent(getRenderedTemplateBody());
    window.open(`https://wa.me/?text=${text}`, '_blank');
    setTimeout(() => setSendingWhatsApp(false), 2200);
  };

  const handleLaunchEmail = () => {
    const subject = encodeURIComponent(
      (selectedTemplate.subject || 'Seguimiento comercial').replace(/{{empresa}}/g, clientCompany)
    );
    const body = encodeURIComponent(getRenderedTemplateBody());
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  const categories = ['all', 'Presupuesto', 'Competencia', 'Timing / Prioridad', 'Decisión Colegiada'];

  const filteredPlaybooks = playbooks.filter((p) => {
    if (activeCategory === 'all') return true;
    return p.category === activeCategory;
  });

  return (
    <div className="flex-1 flex flex-col p-4 lg:p-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="pb-6 border-b border-[var(--line)]">
        <h1 className="text-2xl lg:text-3xl font-semibold text-[var(--ink)] tracking-tight">
          Playbooks y respuestas a objeciones
        </h1>
        <p className="text-sm text-[var(--muted)] mt-1">
          Argumentos probados para rebatir objeciones y plantillas de contacto listas para enviar.
        </p>
      </div>

      {/* 2 Main Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 pb-12">
        {/* Left Column: Objection Handling */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-[var(--ink)] flex items-center gap-2">
              <Sparkles size={18} className="text-[var(--blue)]" />
              Manejo de objeciones comerciales
            </h2>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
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
          <div className="flex flex-col gap-3">
            {filteredPlaybooks.map((pb) => {
              const isSelected = selectedPlaybook?.id === pb.id;

              return (
                <div
                  key={pb.id}
                  onClick={() => setSelectedPlaybook(pb)}
                  className={`p-5 rounded-xl border transition cursor-pointer text-sm ${
                    isSelected
                      ? 'bg-[var(--card)] border-[var(--blue)] ring-2 ring-[var(--blue)]/30 shadow-sm'
                      : 'bg-[var(--card)] border-[var(--line)] hover:border-[var(--muted)] shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--blue)] font-semibold bg-[var(--blue)]/10 px-2.5 py-0.5 rounded-full">
                      {pb.category}
                    </span>
                    <span className="text-xs text-[var(--muted)] font-medium">Guión validado</span>
                  </div>

                  <h3 className="font-semibold text-base text-[var(--ink)] mt-2">{pb.title}</h3>

                  <div className="mt-2.5 text-xs text-[var(--muted)] bg-[var(--paper)] p-3 rounded-lg border border-[var(--line)]">
                    <strong className="text-[var(--ink)] block mb-1">Objeción del cliente:</strong>
                    "{pb.customerObjection}"
                  </div>

                  {isSelected && (
                    <div className="mt-4 pt-4 border-t border-[var(--line)] flex flex-col gap-3.5">
                      <div>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block mb-1">
                          Estrategia recomendada:
                        </span>
                        <p className="text-xs text-[var(--ink)] leading-relaxed">{pb.counterStrategy}</p>
                      </div>

                      {/* Script Box */}
                      <div className="bg-[var(--paper)] p-4 rounded-xl border border-[var(--blue)]/30">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-[var(--blue)] flex items-center gap-1.5">
                            <Lightbulb size={14} /> Respuesta sugerida:
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyScript(pb.battleTestedScript, pb.id);
                            }}
                            className="flex items-center gap-1 text-xs font-medium text-[var(--blue)] hover:underline"
                          >
                            {copiedPlaybookId === pb.id ? (
                              <>
                                <Check size={14} className="text-emerald-500" /> ¡Copiado!
                              </>
                            ) : (
                              <>
                                <Copy size={13} /> Copiar texto
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-sm text-[var(--ink)] italic leading-relaxed">
                          "{pb.battleTestedScript}"
                        </p>
                      </div>

                      {/* Proof Points */}
                      <div>
                        <span className="text-xs font-semibold text-[var(--muted)] block mb-1.5">
                          Datos y argumentos de respaldo:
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

        {/* Right Column: Templates */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <h2 className="text-lg font-semibold text-[var(--ink)] flex items-center gap-2">
            <MessageSquare size={18} className="text-[var(--blue)]" />
            Plantillas de mensaje
          </h2>

          <div className="bg-[var(--card)] border border-[var(--line)] rounded-xl p-6 shadow-xs flex flex-col gap-4 text-sm">
            {/* Template Selector */}
            <div>
              <label htmlFor="template-select" className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Plantilla a utilizar
              </label>
              <select
                id="template-select"
                aria-label="Plantilla a utilizar"
                value={selectedTemplate.id}
                onChange={(e) => {
                  const tmpl = templates.find((t) => t.id === e.target.value);
                  if (tmpl) setSelectedTemplate(tmpl);
                }}
                className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-lg p-2.5 text-sm text-[var(--ink)] font-medium focus:outline-none focus:border-[var(--blue)] cursor-pointer"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    [{t.channel === 'email' ? 'Email' : 'WhatsApp'}] {t.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Variable Injector Fields */}
            <div className="bg-[var(--paper)] p-4 rounded-xl border border-[var(--line)] flex flex-col gap-3">
              <span className="text-xs text-[var(--muted)] font-semibold">
                Personalizar variables:
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--muted)] block mb-1">Nombre</label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg p-2 text-xs text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--muted)] block mb-1">Empresa</label>
                  <input
                    type="text"
                    value={clientCompany}
                    onChange={(e) => setClientCompany(e.target.value)}
                    className="w-full bg-[var(--card)] border border-[var(--line)] rounded-lg p-2 text-xs text-[var(--ink)]"
                  />
                </div>
              </div>
            </div>

            {/* Preview Box */}
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Vista previa del mensaje
              </label>
              {selectedTemplate.subject && (
                <div className="text-xs text-[var(--ink)] font-semibold bg-[var(--paper)] p-2.5 rounded-t-lg border-t border-x border-[var(--line)]">
                  Asunto: {(selectedTemplate.subject || '').replace(/{{empresa}}/g, clientCompany)}
                </div>
              )}
              <div className={`p-4 bg-[var(--paper)] border border-[var(--line)] ${selectedTemplate.subject ? 'rounded-b-lg' : 'rounded-lg'} text-xs text-[var(--ink)] whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto`}>
                {getRenderedTemplateBody()}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                onClick={handleCopyTemplate}
                aria-label="Copiar texto de la plantilla"
                className="flex-1 flex items-center justify-center gap-2 border border-[var(--line)] bg-[var(--paper)] hover:bg-[var(--subtle)] text-[var(--ink)] py-2.5 px-3 rounded-lg text-xs font-semibold btn-press group/copy"
              >
                {copiedTemplate ? (
                  <>
                    <Check size={14} className="text-emerald-600 dark:text-emerald-400 animate-pop" aria-hidden="true" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy size={14} className="transition-transform duration-200 group-hover/copy:scale-110" aria-hidden="true" />
                    <span>Copiar texto</span>
                  </>
                )}
              </button>

              {selectedTemplate.channel === 'whatsapp' ? (
                <button
                  onClick={handleLaunchWhatsApp}
                  aria-label="Enviar plantilla por WhatsApp"
                  className="flex-1 flex items-center justify-center gap-2 btn-whatsapp py-2.5 px-4 rounded-lg text-xs font-semibold group/wa shadow-xs"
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
                        className="transition-transform duration-200 group-hover/wa:scale-115 group-hover/wa:-rotate-12"
                      />
                      <span>Enviar por WhatsApp</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleLaunchEmail}
                  aria-label="Redactar correo con la plantilla"
                  className="flex-1 flex items-center justify-center gap-2 bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white py-2.5 px-3 rounded-lg text-xs font-semibold btn-press group/mail shadow-xs"
                >
                  <Mail
                    size={15}
                    aria-hidden="true"
                    className="transition-transform duration-200 group-hover/mail:scale-110"
                  />
                  <span>Redactar correo</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
