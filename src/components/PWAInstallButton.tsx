import React, { useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Instal Aplikasi KKG PAI di HP atau Desktop"
        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#004b8e] text-[#004b8e] bg-white hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004b8e]"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">Instal App</span>
        <span className="sm:hidden">Instal</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Cara Instal di iPhone / iPad"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#004b8e] text-[#004b8e] bg-white hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Instal</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl border border-slate-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-[#004b8e]">
                  Instal di iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan instal"
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-slate-600 space-y-2.5 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#004b8e]">1.</span>
                  <span>
                    Buka web ini di <strong>Safari</strong>, lalu ketuk ikon{' '}
                    <Share className="w-4 h-4 inline text-[#004b8e] mx-0.5" />{' '}
                    <strong>Bagikan (Share)</strong> di bagian bawah/atas layar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#004b8e]">2.</span>
                  <span>
                    Gulir ke bawah dan pilih{' '}
                    <PlusSquare className="w-4 h-4 inline text-[#004b8e] mx-0.5" />{' '}
                    <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-bold text-[#004b8e]">3.</span>
                  <span>
                    Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-lg bg-[#004b8e] hover:bg-[#003566] text-white text-xs font-semibold cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
