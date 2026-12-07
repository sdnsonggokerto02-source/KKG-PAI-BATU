import React, { useMemo, useState } from 'react';
import { FolderArchive, Search, ExternalLink } from 'lucide-react';
import type { DocumentItem } from '../types';
import { incrementDocumentHitInFirestore } from '../services/firestorePortal';

interface ArchiveViewProps {
  documents: DocumentItem[];
}

const CATEGORIES = [
  'Semua',
  'SK & Legalitas',
  'Pedoman Lomba',
  'Administrasi Guru',
  'Surat Edaran',
] as const;

export const ArchiveView: React.FC<ArchiveViewProps> = ({ documents }) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('Semua');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      const catOk = category === 'Semua' || doc.category === category;
      const textOk =
        !q ||
        doc.title.toLowerCase().includes(q) ||
        doc.docNumber.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [documents, search, category]);

  const handleTrackHit = (docId: string) => {
    incrementDocumentHitInFirestore(docId).catch(() => {});
  };

  return (
    <div className="pb-24 lg:pb-12">
      <section className="bg-[#004b8e] text-white border-b-4 border-[#f2552c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-2.5 text-orange-300 text-xs sm:text-sm font-semibold mb-2">
            <FolderArchive className="w-4 h-4" />
            <span>Layanan Mandiri Guru PAI</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold">
            Arsip Dokumen Penting
          </h1>
          <p className="text-sm sm:text-base text-slate-100/90 mt-2 max-w-2xl">
            Buka dan unduh langsung SK Pengurus, petunjuk teknis lomba Pentas PAI, format Prota/Promes, dan surat edaran resmi melalui tautan dokumen.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama berkas atau nomor surat..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#004b8e]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-[#004b8e] border-[#004b8e] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#004b8e]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl py-12 text-center text-sm text-slate-500">
            Tidak ada dokumen yang sesuai dengan filter Anda.
          </div>
        ) : (
          <>
            {/* Desktop Clean Table */}
            <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-4">Dokumen &amp; Nomor</th>
                      <th className="py-3.5 px-4">Kategori</th>
                      <th className="py-3.5 px-4">Format</th>
                      <th className="py-3.5 px-4">Diperbarui</th>
                      <th className="py-3.5 px-4 text-right">Akses</th>
                      <th className="py-3.5 px-4 text-right">Tautan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filtered.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{doc.title}</div>
                          <div className="text-xs font-mono text-slate-500 mt-0.5">
                            {doc.docNumber}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#f2552c]">
                          {doc.category}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {doc.fileFormat}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {doc.updatedAt}
                        </td>
                        <td className="py-3.5 px-4 text-right text-xs font-semibold text-slate-700 tabular-nums">
                          {doc.downloads || 0}x
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <a
                            href={doc.fileUrl || `/api/download/document/${doc.id}`}
                            target={doc.fileUrl ? '_blank' : undefined}
                            rel={doc.fileUrl ? 'noopener noreferrer' : undefined}
                            onClick={() => handleTrackHit(doc.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#004b8e] hover:bg-[#003566] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                          >
                            <span>Buka Dokumen</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden space-y-3">
              {filtered.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                >
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-[#f2552c]">{doc.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{doc.fileFormat}</span>
                    </div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      {doc.title}
                    </h2>
                    <div className="text-xs font-mono text-slate-500 mt-1">
                      {doc.docNumber}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {doc.updatedAt} · {doc.downloads || 0}x diakses
                    </span>
                    <a
                      href={doc.fileUrl || `/api/download/document/${doc.id}`}
                      target={doc.fileUrl ? '_blank' : undefined}
                      rel={doc.fileUrl ? 'noopener noreferrer' : undefined}
                      onClick={() => handleTrackHit(doc.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#004b8e] text-white font-semibold rounded-lg"
                    >
                      <span>Buka</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
