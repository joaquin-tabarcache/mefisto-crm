import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import { useCrmStore } from '../../store/crmStore';
import { crmStorage } from '../../services/storage';
import { Download, Upload, RotateCcw, AlertTriangle, Check, FileSpreadsheet, Table } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CsvPreviewRow {
  nombre: string;
  empresa: string;
  monto: number;
  moneda: 'USD' | 'ARS';
  cuit?: string;
  rubro?: string;
  valid: boolean;
  errorMsg?: string;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [csvPreview, setCsvPreview] = useState<CsvPreviewRow[]>([]);

  const { exportBackup, importBackup, resetToDefaults, deals, accounts, stages, activeUser } = useCrmStore();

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

      setStatusMessage({ text: 'Copia de seguridad JSON descargada con éxito.', type: 'success' });
    } catch (err: unknown) {
      console.error(err);
      setStatusMessage({ text: 'No se pudo generar la copia de seguridad.', type: 'error' });
    }
  };

  const handleExportCsv = () => {
    try {
      const rows = deals.map((d) => {
        const acc = accounts.find((a) => a.id === d.accountId);
        const stg = stages.find((s) => s.id === d.stageId);
        return {
          Negocio: d.title,
          Empresa: acc?.name || 'Sin asignar',
          CUIT: acc?.cuit || '',
          Rubro: acc?.industry || '',
          Monto: d.value,
          Moneda: d.currency || 'USD',
          Etapa: stg?.name || d.stageId,
          Prioridad: d.priority,
          Cierre_Estimado: d.expectedCloseDate,
        };
      });

      const csv = Papa.unparse(rows, { delimiter: ';' });
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().split('T')[0];
      a.href = url;
      a.download = `mefisto-planilla-negocios-${dateStr}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatusMessage({
        text: 'Planilla CSV para Excel descargada con éxito.',
        type: 'success',
      });
    } catch (err: unknown) {
      console.error(err);
      setStatusMessage({ text: 'No se pudo exportar la planilla CSV.', type: 'error' });
    }
  };

  const handleCsvFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const parsedRows: CsvPreviewRow[] = results.data.map((raw) => {
          const nombre = (raw.Negocio || raw.negocio || raw.Titulo || raw.Nombre || '').trim();
          const empresa = (raw.Empresa || raw.empresa || raw.Cliente || '').trim();
          const montoRaw = Number(
            String(raw.Monto || raw.monto || raw.Valor || '0').replace(/[^0-9.-]/g, '')
          );
          const monedaRaw = String(raw.Moneda || raw.moneda || 'USD').toUpperCase();
          const moneda: 'USD' | 'ARS' = monedaRaw === 'ARS' || monedaRaw === '$' ? 'ARS' : 'USD';
          const cuit = (raw.CUIT || raw.cuit || '').trim();
          const rubro = (raw.Rubro || raw.rubro || 'Comercio y distribución').trim();

          const errors: string[] = [];
          if (nombre.length < 3) errors.push('Falta nombre del negocio');
          if (empresa.length < 2) errors.push('Falta empresa');
          if (!Number.isFinite(montoRaw) || montoRaw <= 0) errors.push('Monto inválido');

          return {
            nombre,
            empresa,
            monto: Number.isFinite(montoRaw) ? montoRaw : 0,
            moneda,
            cuit,
            rubro,
            valid: errors.length === 0,
            errorMsg: errors.join(', '),
          };
        });

        setCsvPreview(parsedRows);
        if (parsedRows.length === 0) {
          setStatusMessage({
            text: 'El archivo CSV está vacío o no tiene columnas reconocibles (Negocio, Empresa, Monto).',
            type: 'error',
          });
        }
      },
      error: () => {
        setStatusMessage({ text: 'No se pudo leer el archivo CSV.', type: 'error' });
      },
    });

    if (csvInputRef.current) csvInputRef.current.value = '';
  };

  const handleConfirmCsvImport = () => {
    const validRows = csvPreview.filter((r) => r.valid);
    if (validRows.length === 0) return;

    const firstStageId = stages[0]?.id || 'stg_prospeccion_calificada';
    const repId = activeUser?.id || crmStorage.getActiveUser().id;

    validRows.forEach((row) => {
      let existingAcc = crmStorage
        .getAccounts()
        .find((a) => a.name.toLowerCase() === row.empresa.toLowerCase());

      if (!existingAcc) {
        existingAcc = crmStorage.addAccount({
          name: row.empresa,
          industry: row.rubro || 'Comercio y distribución',
          tier: 'Growth',
          annualRevenue: 500000,
          employeeCount: 25,
          website: 'https://empresa.com.ar',
          assignedRepId: repId,
          healthScore: 80,
          cuit: row.cuit || '30-71234567-9',
          province: 'Buenos Aires',
        });
      }

      crmStorage.addDeal({
        title: row.nombre,
        value: row.monto,
        currency: row.moneda,
        stageId: firstStageId,
        accountId: existingAcc.id,
        assignedToId: repId,
        priority: 'medium',
        expectedCloseDate: new Date(Date.now() + 25 * 86400000).toISOString().split('T')[0],
        tags: ['importado-csv'],
      });
    });

    setCsvPreview([]);
    setStatusMessage({
      text: `Se importaron ${validRows.length} negocios y cuentas desde la planilla.`,
      type: 'success',
    });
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
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Planillas Excel/CSV y copia de seguridad</DialogTitle>
          <DialogDescription>
            Importá o descargá tu cartera en formato Excel (CSV) o guardá un respaldo completo en JSON desde este navegador.
          </DialogDescription>
        </DialogHeader>

        {statusMessage && (
          <div
            className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30'
            }`}
          >
            {statusMessage.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <div className="space-y-3 pt-2">
          {/* Excel / CSV Section */}
          <div className="p-3.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
              <FileSpreadsheet size={15} className="text-[#065F46] dark:text-[#6EE7B7]" />
              <span>Planillas de cálculo (Excel / CSV)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-2 p-2.5 rounded border border-[var(--line)] bg-[var(--card)] hover:border-[var(--blue)] text-left text-xs font-semibold text-[var(--ink)] transition cursor-pointer"
              >
                <Download size={15} className="text-[var(--blue)] shrink-0" />
                <span>Exportar negocios (.CSV)</span>
              </button>

              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="flex items-center gap-2 p-2.5 rounded border border-[var(--line)] bg-[var(--card)] hover:border-[var(--blue)] text-left text-xs font-semibold text-[var(--ink)] transition cursor-pointer"
              >
                <Table size={15} className="text-[#065F46] dark:text-[#6EE7B7] shrink-0" />
                <span>Importar planilla (.CSV)</span>
              </button>
              <input
                type="file"
                ref={csvInputRef}
                onChange={handleCsvFileSelect}
                accept=".csv,text/csv"
                className="hidden"
              />
            </div>

            {csvPreview.length > 0 && (
              <div className="mt-2 pt-2 border-t border-[var(--line)] space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--ink)]">
                    Vista previa ({csvPreview.filter((r) => r.valid).length} válidos de {csvPreview.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setCsvPreview([])}
                    className="text-[var(--muted)] hover:text-[var(--ink)] text-[11px] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1 text-[11px]">
                  {csvPreview.map((r, i) => (
                    <div
                      key={i}
                      className={`p-1.5 rounded border flex items-center justify-between ${
                        r.valid
                          ? 'bg-[var(--card)] border-[var(--line)] text-[var(--ink)]'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      <span className="truncate">
                        <strong>{r.empresa || 'Sin empresa'}</strong> — {r.nombre || 'Sin título'}
                      </span>
                      <span className="shrink-0 ml-2 font-mono">
                        {r.valid ? `${r.moneda} ${r.monto}` : r.errorMsg}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleConfirmCsvImport}
                  disabled={csvPreview.filter((r) => r.valid).length === 0}
                  className="w-full py-2 px-3 rounded bg-[var(--blue)] hover:bg-[var(--blue-ink)] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-40"
                >
                  Confirmar e importar {csvPreview.filter((r) => r.valid).length} filas válidas
                </button>
              </div>
            )}
          </div>

          {/* Export JSON button */}
          <button
            type="button"
            onClick={handleExport}
            className="w-full flex items-center justify-between p-3 rounded-lg border border-[var(--line)] hover:border-[var(--blue)] hover:bg-[var(--subtle)] transition text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-[var(--blue)]/10 text-[var(--blue)]">
                <Download size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Descargar respaldo completo (JSON)</p>
                <p className="text-xs text-[var(--muted)]">Guarda todas las empresas, negocios, catálogo, tareas y contactos</p>
              </div>
            </div>
          </button>

          {/* Import JSON button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-between p-3 rounded-lg border border-[var(--line)] hover:border-[var(--blue)] hover:bg-[var(--subtle)] transition text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Upload size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Restaurar respaldo (JSON)</p>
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
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-dashed border-[var(--line)] hover:border-rose-400 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition text-left group cursor-pointer"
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
                  type="button"
                  onClick={handleReset}
                  className="flex-1 py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-md transition cursor-pointer"
                >
                  Sí, restablecer
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="py-1.5 px-3 border border-[var(--line)] bg-[var(--card)] hover:bg-[var(--subtle)] text-xs text-[var(--ink)] rounded-md transition cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
