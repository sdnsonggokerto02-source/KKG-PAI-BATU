import React, { useMemo, useState } from 'react';
import {
  PlaySquare,
  Search,
  Video,
  Presentation,
  Image as ImageIcon,
  Volume2,
  ExternalLink,
  Eye,
  X,
} from 'lucide-react';
import type { MediaItem } from '../types';
import { getYouTubeEmbedUrl } from '../utils/youtube';
import { SafeImage } from './SafeImage';

interface MediaViewProps {
  media: MediaItem[];
}

const FORMAT_FILTERS = [
  'Semua',
  'Video',
  'Slide Interaktif',
  'Poster Infografis',
  'Audio Murottal',
] as const;

const getFormatIcon = (format: MediaItem['format']) => {
  switch (format) {
    case 'Video':
      return Video;
    case 'Slide Interaktif':
      return Presentation;
    case 'Poster Infografis':
      return ImageIcon;
    case 'Audio Murottal':
      return Volume2;
  }
};

export const MediaView: React.FC<MediaViewProps> = ({ media }) => {
  const [search, setSearch] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<string>('Semua');
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return media.filter((item) => {
      const fmtOk = selectedFormat === 'Semua' || item.format === selectedFormat;
      const textOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.elementPai.toLowerCase().includes(q) ||
        item.gradeLevel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return fmtOk && textOk;
    });
  }, [media, search, selectedFormat]);

  const previewEmbed = previewItem ? getYouTubeEmbedUrl(previewItem.url) : null;
  const isImageUrl = (url: string) =>
    /\.(png|jpe?g|gif|webp|svg)$/i.test(url) || url.startsWith('/src/assets/') || url.startsWith('/uploads/');

  return (
    <div className="pb-24 lg:pb-12">
      <section className="bg-[#004b8e] text-white border-b-4 border-[#f2552c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-2.5 text-orange-300 text-xs sm:text-sm font-semibold mb-2">
            <PlaySquare className="w-4 h-4" />
            <span>Repositori Digital Guru &amp; Siswa</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold">
            Media Pembelajaran PAI
          </h1>
          <p className="text-sm sm:text-base text-slate-100/90 mt-2 max-w-2xl">
            Kumpulan slide presentasi, video animasi materi, poster infografis, dan audio murottal tartil karya guru PAI Kota Batu.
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
              placeholder="Cari judul media, elemen PAI, atau kelas..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#004b8e]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {FORMAT_FILTERS.map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setSelectedFormat(fmt)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedFormat === fmt
                    ? 'bg-[#004b8e] border-[#004b8e] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#004b8e]'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl py-12 text-center text-sm text-slate-500">
            Belum ada media pembelajaran yang cocok dengan pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const Icon = getFormatIcon(item.format);
              return (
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
                        fallbackLabel={item.format}
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                        <Icon className="w-3.5 h-3.5 text-[#004b8e] shrink-0" />
                        <span className="font-semibold text-[#f2552c]">{item.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.gradeLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.elementPai}</span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                        {item.title}
                      </h2>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#f2552c] hover:bg-[#d9431d] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors"
                      >
                        <span>Buka Media</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-200 hover:border-[#004b8e] text-[#004b8e] text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Pratinjau</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#004b8e] text-white px-5 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs text-orange-300 font-semibold">
                  {previewItem.format} · {previewItem.gradeLevel} · {previewItem.elementPai}
                </div>
                <h3 className="font-display text-lg font-bold">{previewItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Tutup pratinjau"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-[#f2552c] text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 sm:p-6 space-y-4">
              {previewEmbed ? (
                <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden">
                  <iframe
                    src={previewEmbed}
                    title={previewItem.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : isImageUrl(previewItem.url) ? (
                <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-50 max-h-[420px]">
                  <SafeImage
                    src={previewItem.url}
                    alt={previewItem.title}
                    className="w-full max-h-[420px] object-contain mx-auto"
                  />
                </div>
              ) : (
                <div className="p-5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-2">
                  <p>Media ini dihosting pada layanan eksternal ({previewItem.format}).</p>
                  {previewItem.url && (
                    <a
                      href={previewItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#004b8e] font-semibold hover:text-[#f2552c]"
                    >
                      <span>Buka Sumber Media Sekarang</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}

              <p className="text-sm text-slate-700 leading-relaxed">
                {previewItem.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
