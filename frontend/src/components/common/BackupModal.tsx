import React, { useRef, useState } from 'react';
import { useCrmStore } from '../../store/crmStore';
import { Download, Upload, RotateCcw, AlertTriangle, Check, X } from 'lucide-react';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const { exportBackup, importBackup, resetToDefaults } = useCrmStore();

  if (!isOpen) return null;

  const handleExport = async () => {
    try {
      const data = await exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      a.href = url;
      a.download = `mefisto-crm-respaldo-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatusMessage({ text: 'Copia de seguridad descargada con éxito.', type: 'success' });
    } catch (err: unknown) {
      console.error(err);
      setStatusMessage({ text: 'No se pudo generar la copia de seguridad.', type: 'error' });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importBackup(parsed);
      setStatusMessage({ text: 'Datos restaurados correctamente.', type: 'success' });
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: unknown) {
      console.error(err);
      setStatusMessage({
        text: 'El archivo no tiene el formato de respaldo válido de Mefisto CRM.',
        type: 'error',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReset = async () => {
    try {
      await resetToDefaults();
      setConfirmReset(false);
      setStatusMessage({ text: 'Se restablecieron los datos de ejemplo iniciales.', type: 'success' });
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: unknown) {
      console.error(err);
      setStatusMessage({ text: 'Error al restablecer los datos.', type: 'error' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[var(--card)] border border-[var(--line)] rounded-xl w-full max-w-md p-6 shadow-xl relative text-[var(--ink)]">
        <button
          onClick={onClose}
          aria-label="Cerrar ventana"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--subtle)] transition"
        >
          <X size={18} />
        </button>

        <h3 className="text-lg font-bold font-display text-[var(--ink)] mb-1">
          Copia de seguridad y datos
        </h3>
        <p className="text-xs text-[var(--muted)] mb-5">
          Tus datos se guardan de forma privada en la base de datos de este navegador (IndexedDB). Podés exportar un archivo JSON para llevarlos a otra computadora o restaurar los datos de ejemplo.
        </p>

        {statusMessage && (
          <div
            className={`mb-4 p-3 rounded-lg text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30'
            }`}
          >
            {statusMessage.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="space-y-3">
          {/* Export button */}
          <button
            onClick={handleExport}
            className="w-full flex items-center justify-between p-3 rounded-lg border border-[var(--line)] hover:border-[var(--blue)] hover:bg-[var(--subtle)] transition text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-[var(--blue)]/10 text-[var(--blue)]">
                <Download size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Descargar respaldo (JSON)</p>
                <p className="text-xs text-[var(--muted)]">Guarda todas las empresas, negocios y contactos</p>
              </div>
            </div>
          </button>

          {/* Import button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-between p-3 rounded-lg border border-[var(--line)] hover:border-[var(--blue)] hover:bg-[var(--subtle)] transition text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Upload size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Restaurar respaldo</p>
                <p className="text-xs text-[var(--muted)]">Carga un archivo JSON previamente exportado</p>
              </div>
            </div>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            className="hidden"
          />

          <hr className="border-[var(--line)] my-2" />

          {/* Reset button */}
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-dashed border-[var(--line)] hover:border-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition text-left group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <RotateCcw size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">Restablecer datos de ejemplo</p>
                  <p className="text-xs text-[var(--muted)]">Vuelve al estado inicial con empresas demo</p>
                </div>
              </div>
            </button>
          ) : (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-50/60 dark:bg-rose-950/30 space-y-2">
              <p className="text-xs text-rose-800 dark:text-rose-200 font-medium">
                ¿Confirmás que querés borrar los cambios y volver a los datos de ejemplo iniciales?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={handleReset}
                  className="flex-1 py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-md transition"
                >
                  Sí, restablecer
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="py-1.5 px-3 border border-[var(--line)] bg-[var(--card)] hover:bg-[var(--subtle)] text-xs text-[var(--ink)] rounded-md transition"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
