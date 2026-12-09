import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  Upload,
  X,
} from 'lucide-react';
import { getLocalDateString } from '../data/seedData';
import { BakeryBackupFile, parseBakeryBackupJson } from '../hooks/useBakeryStore';

interface BackupRestoreModalProps {
  isOpen: boolean;
  ordersCount: number;
  recipesCount: number;
  schedulesCount: number;
  onClose: () => void;
  onExportBackup: () => BakeryBackupFile;
  onRestoreBackup: (backup: BakeryBackupFile) => void;
}

export function BackupRestoreModal({
  isOpen,
  ordersCount,
  recipesCount,
  schedulesCount,
  onClose,
  onExportBackup,
  onRestoreBackup,
}: BackupRestoreModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BakeryBackupFile | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setPendingBackup(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    onClose();
  };

  const handleDownloadJson = () => {
    const payload = onExportBackup();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `cadangan-dapur-bu-ratna-${getLocalDateString(0)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setErrorMessage(null);
    setSuccessMessage(
      'File cadangan berhasil diunduh. Anda dapat menyimpannya di Google Drive atau mengirimkannya ke WhatsApp pribadi untuk dipindahkan ke HP/laptop lain.'
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const text = await file.text();
      const parsed = parseBakeryBackupJson(text);
      setPendingBackup(parsed);
    } catch (err) {
      setPendingBackup(null);
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal membaca file cadangan.'
      );
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingBackup) return;
    onRestoreBackup(pendingBackup);
    const countOrders = pendingBackup.data.orders.length;
    const countRecipes = pendingBackup.data.recipes.length;
    const countSchedules = pendingBackup.data.schedules.length;
    setPendingBackup(null);
    setErrorMessage(null);
    setSuccessMessage(
      `Data berhasil dipulihkan (${countOrders} pesanan, ${countRecipes} resep, ${countSchedules} jadwal produksi).`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-xl sm:rounded-xl border border-stone-200 max-h-[92vh] flex flex-col">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
              <DatabaseBackup className="w-4 h-4" />
            </div>
            <h2 id="backup-modal-title" className="text-base font-semibold text-stone-900 truncate">
              Cadangkan & Pindah Data
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup jendela cadangkan data"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-lg hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-600 space-y-1">
            <p className="font-semibold text-stone-900">Data tersimpan di perangkat ini saat ini:</p>
            <p className="font-mono tabular-nums">
              {ordersCount} pesanan · {recipesCount} resep kue · {schedulesCount} jadwal produksi
            </p>
            <p className="text-[11px] text-stone-500 pt-0.5">
              Aplikasi bekerja 100% offline. Gunakan fitur ini untuk menyimpan salinan cadangan atau memindahkan data antara laptop dan HP.
            </p>
          </div>

          {successMessage && (
            <div
              role="status"
              className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Step 1: Export Backup */}
          <div className="p-4 rounded-xl border border-stone-200 space-y-2.5">
            <h3 className="text-sm font-semibold text-stone-900">1. Unduh Cadangan Data</h3>
            <p className="text-xs text-stone-600">
              Simpan seluruh pesanan, resep, jadwal, dan centang belanja menjadi satu file <code>.json</code>.
            </p>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh File Cadangan (.json)</span>
            </button>
          </div>

          {/* Step 2: Restore Backup */}
          <div className="p-4 rounded-xl border border-stone-200 space-y-3">
            <h3 className="text-sm font-semibold text-stone-900">2. Pulihkan / Muat Data dari File</h3>
            <p className="text-xs text-stone-600">
              Pilih file cadangan <code>.json</code> dari laptop atau HP lain untuk memuat data ke perangkat ini.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Pilih file cadangan JSON"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-stone-800 bg-stone-100 hover:bg-stone-200 border border-stone-300 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Pilih File Cadangan (.json)</span>
            </button>

            {pendingBackup && (
              <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2.5">
                <p className="text-xs font-semibold text-amber-950">
                  File cadangan siap dipulihkan:
                </p>
                <p className="text-xs text-amber-900 font-mono tabular-nums">
                  {pendingBackup.data.orders.length} pesanan · {pendingBackup.data.recipes.length} resep ·{' '}
                  {pendingBackup.data.schedules.length} jadwal produksi
                </p>
                <p className="text-[11px] text-amber-800">
                  Data di perangkat ini akan diganti dengan isi file cadangan tersebut.
                </p>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPendingBackup(null)}
                    className="px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 hover:bg-stone-50 rounded-lg cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                  >
                    Ya, Pulihkan Data
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-stone-200 flex justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-sm font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
