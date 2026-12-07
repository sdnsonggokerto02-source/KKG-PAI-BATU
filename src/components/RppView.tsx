import React, { useMemo, useState } from 'react';
import { FileText, Search, ExternalLink, Eye, X } from 'lucide-react';
import type { RppItem } from '../types';
import { SafeImage } from './SafeImage';

interface RppViewProps {
  rppList: RppItem[];
}

const FASE_FILTERS = [
  'Semua Fase',
  'Fase A (Kelas 1-2)',
  'Fase B (Kelas 3-4)',
  'Fase C (Kelas 5-6)',
] as const;

export const RppView: React.FC<RppViewProps> = ({ rppList }) => {
  const [search, setSearch] = useState('');
  const [fase, setFase] = useState<string>('Semua Fase');
  const [semester, setSemester] = useState<string>('Semua');
  const [detailItem, setDetailItem] = useState<RppItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rppList.filter((item) => {
      const faseOk = fase === 'Semua Fase' || item.fase === fase;
      const semOk = semester === 'Semua' || item.semester === semester;
      const textOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.elementPai.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q);
      return faseOk && semOk && textOk;
    });
  }, [rppList, search, fase, semester]);

  return (
    <div className="pb-24 lg:pb-12">
      <section className="bg-[#004b8e] text-white border-b-4 border-[#f2552c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-2.5 text-orange-300 text-xs sm:text-sm font-semibold mb-2">
            <FileText className="w-4 h-4" />
            <span>Kurikulum Merdeka PAI SD</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold">
            Bank RPP &amp; Modul Ajar Pembelajaran
          </h1>
          <p className="text-sm sm:text-base text-slate-100/90 mt-2 max-w-2xl">
            Perangkat ajar terstruktur berdasarkan Fase A, Fase B, dan Fase C hasil kolaborasi tim penyusun KKG PAI Kota Batu.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari modul ajar, elemen PAI, atau penyusun..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#004b8e]"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Semester:</span>
              {['Semua', 'Ganjil', 'Genap'].map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemester(sem)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    semester === sem
                      ? 'bg-[#f2552c] border-[#f2552c] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-[#004b8e]'
                  }`}
                >
                  {sem}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            {FASE_FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFase(f)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  fase === f
                    ? 'bg-[#004b8e] border-[#004b8e] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#004b8e]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl py-12 text-center text-sm text-slate-500">
            Belum ada RPP / Modul Ajar untuk filter yang dipilih.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#004b8e] transition-colors"
              >
                <div>
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-100">
                    <SafeImage
                      src={item.coverUrl}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      fallbackLabel="Modul Ajar"
                    />
                  </div>
                  <div className="p-5">
                    <div className="text-xs text-slate-500 mb-1.5">
                      <span className="font-semibold text-[#f2552c]">{item.fase}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Semester {item.semester}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{item.elementPai}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {item.title}
                    </h2>
                    <div className="text-xs text-slate-500 mt-3 space-y-1">
                      <div>Penyusun: {item.author}</div>
                      <div>
                        Format: {item.fileFormat} · Diperbarui {item.updatedAt}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                  <a
                    href={item.fileUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#004b8e] hover:bg-[#003566] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
                  >
                    <span>Buka Modul</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:border-[#004b8e] text-slate-700 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Ringkasan</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {detailItem && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="bg-white rounded-xl max-w-lg w-full overflow-hidden shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#004b8e] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-orange-300 font-semibold">
                  {detailItem.fase} · Semester {detailItem.semester}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold">
                  {detailItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                aria-label="Tutup ringkasan RPP"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-[#f2552c] text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm text-slate-700">
              <div className="aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={detailItem.coverUrl}
                  alt={detailItem.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs">
                <div>
                  <div className="text-slate-500">Elemen PAI</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{detailItem.elementPai}</div>
                </div>
                <div>
                  <div className="text-slate-500">Penyusun</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{detailItem.author}</div>
                </div>
                <div>
                  <div className="text-slate-500">Format File</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{detailItem.fileFormat}</div>
                </div>
                <div>
                  <div className="text-slate-500">Pembaruan</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{detailItem.updatedAt}</div>
                </div>
              </div>
              <p className="leading-relaxed">
                Modul ajar ini memuat Tujuan Pembelajaran, Langkah Kegiatan Inti terintegrasi media interaktif KKG PAI Kota Batu, serta instrumen Asesmen Formatif dan Sumatif siap cetak.
              </p>
              <div className="pt-2">
                <a
                  href={detailItem.fileUrl || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#f2552c] hover:bg-[#d9431d] text-white text-sm font-semibold rounded-lg"
                >
                  <span>Buka Tautan Perangkat Ajar</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
