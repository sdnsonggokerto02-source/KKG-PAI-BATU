import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  Search,
  MapPin,
  Clock,
  UserCheck,
  CheckCircle2,
  CalendarClock,
  Calendar,
} from 'lucide-react';
import type { AgendaItem } from '../types';

interface AgendaViewProps {
  agenda: AgendaItem[];
}

const STATUS_FILTERS = ['Semua', 'Terjadwal', 'Berlangsung', 'Selesai'] as const;

const renderStatusIndicator = (status: AgendaItem['status']) => {
  switch (status) {
    case 'Selesai':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Selesai</span>
        </span>
      );
    case 'Berlangsung':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f2552c]">
          <CalendarClock className="w-4 h-4 shrink-0" />
          <span>Berlangsung</span>
        </span>
      );
    case 'Terjadwal':
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004b8e]">
          <Calendar className="w-4 h-4 shrink-0" />
          <span>Terjadwal</span>
        </span>
      );
  }
};

export const AgendaView: React.FC<AgendaViewProps> = ({ agenda }) => {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('Semua');
  const [month, setMonth] = useState<string>('Semua Bulan');

  const months = useMemo(
    () => ['Semua Bulan', ...Array.from(new Set(agenda.map((a) => a.month)))],
    [agenda]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agenda.filter((item) => {
      const statusOk = status === 'Semua' || item.status === status;
      const monthOk = month === 'Semua Bulan' || item.month === month;
      const textOk =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.pic.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return statusOk && monthOk && textOk;
    });
  }, [agenda, search, status, month]);

  return (
    <div className="pb-24 lg:pb-12">
      <section className="bg-[#004b8e] text-white border-b-4 border-[#f2552c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-2.5 text-orange-300 text-xs sm:text-sm font-semibold mb-2">
            <CalendarDays className="w-4 h-4" />
            <span>Kalender Program Kerja Tahunan</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold">
            Agenda Kegiatan KKG PAI Kota Batu
          </h1>
          <p className="text-sm sm:text-base text-slate-100/90 mt-2 max-w-2xl">
            Jadwal lengkap rapat koordinasi, workshop pengembangan kurikulum, kegiatan amaliyah Ramadhan, hingga Pentas PAI tingkat kota.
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
              placeholder="Cari kegiatan, lokasi, atau penanggung jawab..."
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#004b8e]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Filter bulan"
              className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-[#004b8e]"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatus(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  status === st
                    ? 'bg-[#004b8e] border-[#004b8e] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#004b8e]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-xl py-12 text-center text-sm text-slate-500">
            Belum ada agenda kegiatan untuk filter yang dipilih.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row gap-5 hover:border-[#004b8e]/70 transition-colors"
              >
                <div className="md:w-44 shrink-0 bg-slate-50 border border-slate-200 rounded-lg p-3.5 flex flex-col justify-center">
                  <div className="text-xs font-semibold text-[#f2552c]">{item.month}</div>
                  <div className="font-display text-base font-bold text-slate-900 mt-0.5">
                    {item.date}
                  </div>
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    {renderStatusIndicator(item.status)}
                  </div>
                </div>

                <div className="flex-1 space-y-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#004b8e]" />
                      <span>{item.time}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#f2552c]" />
                      <span>{item.location}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#004b8e]" />
                      <span>PJ: {item.pic}</span>
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
