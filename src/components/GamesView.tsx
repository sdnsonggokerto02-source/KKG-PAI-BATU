import React, { useMemo, useState } from 'react';
import { Gamepad2, Search, ExternalLink } from 'lucide-react';
import type { GameItem } from '../types';
import { SafeImage } from './SafeImage';

interface GamesViewProps {
  games: GameItem[];
}

export const GamesView: React.FC<GamesViewProps> = ({ games }) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');

  const categories = useMemo(
    () => ['Semua', ...Array.from(new Set(games.map((g) => g.category)))],
    [games]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return games.filter((g) => {
      const catOk = category === 'Semua' || g.category === category;
      const textOk =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.gradeLevel.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [games, search, category]);

  return (
    <div className="pb-24 lg:pb-12">
      <section className="bg-[#004b8e] text-white border-b-4 border-[#f2552c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-3 text-orange-300 text-xs sm:text-sm font-semibold mb-2">
            <Gamepad2 className="w-4 h-4" />
            <span>Zona Edukasi Interaktif</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold">
            Kumpulan Game Interaktif PAI
          </h1>
          <p className="text-sm sm:text-base text-slate-100/90 mt-2 max-w-2xl">
            Klik kartu permainan di bawah ini untuk langsung membuka kuis interaktif Wordwall, Quizizz, dan media gim edukasi PAI.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul game, kategori, atau kelas..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#004b8e]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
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
            Tidak ada game yang sesuai dengan filter pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((game) => (
              <article
                key={game.id}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#004b8e] transition-colors"
              >
                <div>
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-100">
                    <SafeImage
                      src={game.coverUrl}
                      alt={game.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      fallbackLabel="Game PAI"
                    />
                  </div>
                  <div className="p-5">
                    <div className="text-xs text-slate-500 mb-1.5">
                      <span className="font-semibold text-[#f2552c]">{game.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{game.gradeLevel}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {game.title}
                    </h2>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {game.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-slate-100">
                  {game.externalUrl ? (
                    <a
                      href={game.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#f2552c] hover:bg-[#d9431d] text-white text-sm font-semibold rounded-lg transition-colors"
                    >
                      <span>Mainkan Game</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <span className="w-full inline-flex items-center justify-center px-4 py-2.5 bg-slate-100 text-slate-500 text-xs font-semibold rounded-lg">
                      Tautan game belum ditambahkan
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
