import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  ChefHat,
  ClipboardList,
  DatabaseBackup,
  Download,
  LayoutDashboard,
  Plus,
  Share,
  ShoppingBasket,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { NavTab } from '../types/bakery';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onQuickAddOrder: () => void;
  onOpenBackupModal: () => void;
  unscheduledCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'ringkasan', label: 'Ringkasan', mobileLabel: 'Beranda', icon: LayoutDashboard },
  { id: 'pesanan', label: 'Kelola Pesanan', mobileLabel: 'Pesanan', icon: ClipboardList },
  { id: 'resep', label: 'Resep Kue', mobileLabel: 'Resep', icon: BookOpen },
  { id: 'jadwal', label: 'Jadwal Produksi', mobileLabel: 'Jadwal', icon: CalendarClock },
  { id: 'belanja', label: 'Rekap Belanja', mobileLabel: 'Belanja', icon: ShoppingBasket },
];

const TAB_TITLES: Record<NavTab, { title: string; mobileTitle: string; subtitle: string }> = {
  ringkasan: {
    title: 'Ringkasan Dapur',
    mobileTitle: 'Dapur Bu Ratna',
    subtitle: 'Pantau pesanan aktif, jadwal produksi hari ini, dan persiapan belanja bahan.',
  },
  pesanan: {
    title: 'Kelola Pesanan',
    mobileTitle: 'Kelola Pesanan',
    subtitle: 'Catat, ubah, dan pantau semua pesanan dari WhatsApp, rumah, maupun titipan warung.',
  },
  resep: {
    title: 'Buku Resep Digital',
    mobileTitle: 'Resep Kue',
    subtitle: 'Cari resep dengan cepat, simpan takaran bahan, serta durasi tiap tahap pembuatan.',
  },
  jadwal: {
    title: 'Jadwal Produksi',
    mobileTitle: 'Jadwal Produksi',
    subtitle: 'Atur urutan pengerjaan agar tahap yang tidak dapat disambi tidak saling bertabrakan.',
  },
  belanja: {
    title: 'Rekap Belanja Bahan',
    mobileTitle: 'Rekap Belanja',
    subtitle: 'Hitung otomatis kebutuhan bahan baku dari pesanan dan tandai yang sudah dibeli.',
  },
};

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickAddOrder,
  onOpenBackupModal,
  unscheduledCount,
  children,
}: AppShellProps) {
  const currentHeader = TAB_TITLES[activeTab];
  const {
    canInstallPrompt,
    showIosHint,
    isInstalled,
    bannerDismissed,
    triggerInstall,
    dismissBanner,
  } = usePwaInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (canInstallPrompt) {
      await triggerInstall();
    } else {
      setShowInstallGuide(true);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-stone-900 text-stone-100 border-r border-stone-800 z-20">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-stone-800">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0">
            <ChefHat className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            Dapur Bu Ratna
          </span>
        </div>

        <nav aria-label="Menu Utama" className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-rose-700 text-white'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-200' : 'text-stone-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'jadwal' && unscheduledCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-rose-900 text-amber-200' : 'bg-amber-500 text-stone-950 font-semibold'
                    }`}
                  >
                    {unscheduledCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-stone-800 space-y-2">
          <button
            type="button"
            onClick={onOpenBackupModal}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors cursor-pointer"
          >
            <DatabaseBackup className="w-4 h-4 shrink-0 text-emerald-300" />
            <span>Cadangkan / Pindah Data</span>
          </button>
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-stone-800 hover:bg-stone-700 text-amber-200 transition-colors cursor-pointer"
            >
              <Smartphone className="w-4 h-4 shrink-0" />
              <span>Pasang Aplikasi di HP</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column (min-w-0 prevents flex overflow under sidebar at medium widths) */}
      <div className="flex-1 min-w-0 md:pl-64 flex flex-col min-h-screen pb-20 md:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-10 bg-white border-b border-stone-200 h-14 md:h-16 px-3.5 sm:px-4 md:px-8 flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex items-center gap-2">
            <div className="md:hidden w-7 h-7 rounded-md bg-gradient-to-br from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <h1 className="md:hidden text-sm font-bold tracking-tight text-stone-900 truncate">
              {currentHeader.mobileTitle}
            </h1>
            <h1 className="hidden md:block text-lg font-semibold text-stone-900 truncate">
              {currentHeader.title}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenBackupModal}
              aria-label="Cadangkan atau pindah data"
              title="Cadangkan / Pindah Data"
              className="md:hidden inline-flex items-center justify-center p-2 text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <DatabaseBackup className="w-4 h-4" />
            </button>
            {!isInstalled && (
              <button
                type="button"
                onClick={handleInstallClick}
                aria-label="Pasang aplikasi di HP"
                title="Pasang aplikasi di HP"
                className="md:hidden inline-flex items-center justify-center p-2 text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <Download className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onQuickAddOrder}
              className="inline-flex items-center gap-1.5 px-3 py-2 md:px-4 md:py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs md:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Catat Pesanan</span>
            </button>
          </div>
        </header>

        {/* Offline Mode Indicator */}
        {isOffline && (
          <div
            role="status"
            className="bg-amber-50 border-b border-amber-200 px-4 md:px-8 py-2 flex items-center gap-2 text-xs text-amber-950"
          >
            <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Mode Offline:</strong> Tidak ada koneksi internet. Aplikasi tetap bisa dipakai dan data tersimpan aman di perangkat ini.
            </span>
          </div>
        )}

        {/* Mobile PWA Install Banner */}
        {!isInstalled && !bannerDismissed && (canInstallPrompt || showIosHint) && (
          <div className="md:hidden bg-rose-50 border-b border-rose-200 px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="w-4 h-4 text-rose-700 shrink-0" />
              <p className="text-xs text-rose-950 truncate">
                Pasang <strong className="font-semibold">Dapur Bu Ratna</strong> di layar utama HP
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-md cursor-pointer"
              >
                Pasang
              </button>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label="Tutup ajakan pasang aplikasi"
                className="p-1 text-rose-700 hover:bg-rose-100 rounded-md cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Page Intro + Content */}
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7 max-w-6xl w-full mx-auto min-w-0">
          <p className="text-sm text-stone-600 mb-6">{currentHeader.subtitle}</p>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-stone-200 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="h-16 grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-rose-700' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {item.id === 'jadwal' && unscheduledCount > 0 && (
                    <span className="absolute -top-1.5 -right-3 px-1 min-w-[16px] h-4 flex items-center justify-center rounded-full bg-amber-600 text-white text-[9px] font-bold font-mono tabular-nums ring-2 ring-white">
                      {unscheduledCount}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-full px-1 leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Install Guide Modal (iOS Safari / Manual Browser Install) */}
      {showInstallGuide && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-xl sm:rounded-xl border border-stone-200 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <h2 id="pwa-guide-title" className="text-base font-semibold text-stone-900">
                  Pasang Dapur Bu Ratna di HP
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Tutup panduan pasang aplikasi"
                className="p-1.5 text-stone-500 hover:text-stone-900 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-stone-700">
              <p className="text-xs text-stone-500">
                Aplikasi ini dapat dipasang langsung di layar utama HP agar terbuka layar penuh seperti aplikasi asli dan tetap bisa dibuka saat sinyal lemah.
              </p>

              <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 space-y-1.5">
                <p className="text-xs font-semibold text-stone-900">Android (Google Chrome):</p>
                <ol className="list-decimal list-inside text-xs space-y-1 text-stone-600">
                  <li>Buka alamat aplikasi ini di browser <strong>Chrome</strong>.</li>
                  <li>Ketuk ikon titik tiga (<strong>⋮</strong>) di pojok kanan atas.</li>
                  <li>Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>, lalu ketuk <strong>Instal</strong>.</li>
                </ol>
              </div>

              <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 space-y-1.5">
                <p className="text-xs font-semibold text-stone-900 flex items-center gap-1.5">
                  <span>iPhone / iPad (Safari):</span>
                  <Share className="w-3.5 h-3.5 text-rose-700" />
                </p>
                <ol className="list-decimal list-inside text-xs space-y-1 text-stone-600">
                  <li>Buka alamat aplikasi ini di browser <strong>Safari</strong>.</li>
                  <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bagian bawah layar.</li>
                  <li>Gulir ke bawah lalu pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>, kemudian ketuk <strong>Tambah</strong>.</li>
                </ol>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
