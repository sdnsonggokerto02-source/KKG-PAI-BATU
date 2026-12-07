import React, { useMemo, useState } from 'react';
import {
  MessageSquarePlus,
  Send,
  Search,
  Building2,
  MapPin,
  Clock,
  CheckCircle2,
  MessageSquareQuote,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import type {
  AspirationCategory,
  AspirationItem,
  AspirationKecamatan,
  AspirationStatus,
} from '../types';
import { submitAspirationToFirestore } from '../services/firestorePortal';

interface AspirationViewProps {
  aspirations: AspirationItem[];
  onAspirationCreated: (created: AspirationItem) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const KECAMATAN_OPTIONS: AspirationKecamatan[] = ['Batu', 'Junrejo', 'Bumiaji'];

const CATEGORY_OPTIONS: AspirationCategory[] = [
  'Kurikulum & Modul',
  'Pelatihan & Kompetensi',
  'Pentas PAI & Lomba',
  'Sarana & Digitalisasi',
  'Kesejahteraan & Kebijakan',
];

const STATUS_BADGE: Record<
  AspirationStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Diterima: {
    label: 'Diterima',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: Clock,
  },
  Ditindaklanjuti: {
    label: 'Ditindaklanjuti',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Sparkles,
  },
  Selesai: {
    label: 'Selesai',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: CheckCircle2,
  },
};

export const AspirationView: React.FC<AspirationViewProps> = ({
  aspirations,
  onAspirationCreated,
  onNotify,
}) => {
  // Submission form state
  const [namaGuru, setNamaGuru] = useState('');
  const [asalSekolah, setAsalSekolah] = useState('');
  const [kecamatan, setKecamatan] = useState<AspirationKecamatan>('Batu');
  const [kategori, setKategori] = useState<AspirationCategory>('Kurikulum & Modul');
  const [judul, setJudul] = useState('');
  const [pesan, setPesan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [justSubmittedId, setJustSubmittedId] = useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKecamatan, setFilterKecamatan] = useState<string>('Semua');
  const [filterKategori, setFilterKategori] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');

  const stats = useMemo(() => {
    const total = aspirations.length;
    const ditindaklanjuti = aspirations.filter((a) => a.status === 'Ditindaklanjuti').length;
    const selesai = aspirations.filter((a) => a.status === 'Selesai').length;
    return { total, ditindaklanjuti, selesai };
  }, [aspirations]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return aspirations.filter((item) => {
      if (filterKecamatan !== 'Semua' && item.kecamatan !== filterKecamatan) return false;
      if (filterKategori !== 'Semua' && item.kategori !== filterKategori) return false;
      if (filterStatus !== 'Semua' && item.status !== filterStatus) return false;
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        item.pesan.toLowerCase().includes(q) ||
        item.namaGuru.toLowerCase().includes(q) ||
        item.asalSekolah.toLowerCase().includes(q) ||
        item.tanggapanAdmin.toLowerCase().includes(q)
      );
    });
  }, [aspirations, searchQuery, filterKecamatan, filterKategori, filterStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (namaGuru.trim().length < 2) {
      setFormError('Nama Guru minimal 2 karakter.');
      return;
    }
    if (asalSekolah.trim().length < 2) {
      setFormError('Asal Sekolah minimal 2 karakter.');
      return;
    }
    if (judul.trim().length < 3) {
      setFormError('Judul aspirasi minimal 3 karakter.');
      return;
    }
    if (pesan.trim().length < 5) {
      setFormError('Isi aspirasi/masukan minimal 5 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitAspirationToFirestore({
        namaGuru,
        asalSekolah,
        kecamatan,
        kategori,
        judul,
        pesan,
      });
      onAspirationCreated(created);
      setJustSubmittedId(created.id);
      setNamaGuru('');
      setAsalSekolah('');
      setJudul('');
      setPesan('');
      onNotify('Aspirasi GPAI Anda berhasil dikirim dan diterbitkan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim aspirasi. Silakan coba lagi.';
      setFormError(msg);
      onNotify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 lg:pb-12 space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-br from-[#003566] via-[#004b8e] to-[#005aa8] text-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#003566]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold text-orange-200">
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Suara Pendidik PAI SD Se-Kota Batu</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              Kolom Aspirasi GPAI Kota Batu
            </h1>
            <p className="text-sm sm:text-base text-slate-100/90 leading-relaxed">
              Ruang terbuka bagi Guru Pendidikan Agama Islam SD di Kecamatan Batu, Junrejo, dan Bumiaji untuk menyampaikan usulan program, kebutuhan perangkat ajar, pelatihan, serta saran pengembangan KKG PAI.
            </p>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center backdrop-blur-xs">
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                {stats.total}
              </div>
              <div className="text-[11px] font-medium text-slate-200 mt-0.5">Total Aspirasi</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center backdrop-blur-xs">
              <div className="font-display text-2xl font-bold text-amber-300 tabular-nums">
                {stats.ditindaklanjuti}
              </div>
              <div className="text-[11px] font-medium text-slate-200 mt-0.5">Diproses</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-3 text-center backdrop-blur-xs">
              <div className="font-display text-2xl font-bold text-emerald-300 tabular-nums">
                {stats.selesai}
              </div>
              <div className="text-[11px] font-medium text-slate-200 mt-0.5">Terwujud</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Form (Left) + Aspiration Feed (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs lg:sticky lg:top-20 space-y-4">
          <div className="border-b border-slate-100 pb-3.5">
            <h2 className="font-display text-lg font-bold text-[#004b8e] flex items-center gap-2">
              <MessageSquarePlus className="w-5 h-5 text-[#f2552c]" />
              <span>Kirim Aspirasi atau Usulan</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Aspirasi akan langsung tampil di papan aspirasi agar dapat ditinjau dan ditanggapi pengurus KKG PAI Kota Batu.
            </p>
          </div>

          {justSubmittedId && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">Jazakumullahu Khairan!</div>
                <p>Aspirasi Anda sudah tercatat dengan status Diterima dan siap ditindaklanjuti pengurus.</p>
              </div>
            </div>
          )}

          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="space-y-1">
              <label htmlFor="asp-nama" className="text-xs font-semibold text-slate-700">
                Nama Guru PAI <span className="text-[#f2552c]">*</span>
              </label>
              <input
                id="asp-nama"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={namaGuru}
                onChange={(e) => setNamaGuru(e.target.value)}
                placeholder="Contoh: Ahmad Fauzi, S.Pd.I"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="asp-sekolah" className="text-xs font-semibold text-slate-700">
                  Asal Sekolah <span className="text-[#f2552c]">*</span>
                </label>
                <input
                  id="asp-sekolah"
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={asalSekolah}
                  onChange={(e) => setAsalSekolah(e.target.value)}
                  placeholder="Contoh: SDN Sisir 01 Batu"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="asp-kec" className="text-xs font-semibold text-slate-700">
                  Gugus Kecamatan <span className="text-[#f2552c]">*</span>
                </label>
                <select
                  id="asp-kec"
                  value={kecamatan}
                  onChange={(e) => setKecamatan(e.target.value as AspirationKecamatan)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
                >
                  {KECAMATAN_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      Kec. {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="asp-kat" className="text-xs font-semibold text-slate-700">
                Kategori Topik <span className="text-[#f2552c]">*</span>
              </label>
              <select
                id="asp-kat"
                value={kategori}
                onChange={(e) => setKategori(e.target.value as AspirationCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="asp-judul" className="text-xs font-semibold text-slate-700">
                  Judul Aspirasi <span className="text-[#f2552c]">*</span>
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">{judul.length}/200</span>
              </div>
              <input
                id="asp-judul"
                type="text"
                required
                minLength={3}
                maxLength={200}
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Ringkasan topik usulan atau masukan Anda"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="asp-pesan" className="text-xs font-semibold text-slate-700">
                  Isi Aspirasi / Saran Lengkap <span className="text-[#f2552c]">*</span>
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">{pesan.length}/2000</span>
              </div>
              <textarea
                id="asp-pesan"
                rows={4}
                required
                minLength={5}
                maxLength={2000}
                value={pesan}
                onChange={(e) => setPesan(e.target.value)}
                placeholder="Tuliskan usulan, kebutuhan, atau masukan konstruktif untuk kemajuan PAI SD di Kota Batu..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900 resize-y"
              />
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Demi menjaga privasi, mohon tidak mencantumkan nomor HP, WhatsApp, NIK, atau alamat email pribadi di kolom isi aspirasi.
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#f2552c] hover:bg-[#d9431d] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Mengirim ke Firebase...' : 'Kirim Aspirasi Sekarang'}</span>
            </button>
          </form>
        </section>

        {/* Feed & Filter Column */}
        <section className="lg:col-span-7 space-y-4">
          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari aspirasi, nama guru, sekolah, atau tanggapan pengurus..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#004b8e] text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                aria-label="Filter Kecamatan"
                value={filterKecamatan}
                onChange={(e) => setFilterKecamatan(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#004b8e]"
              >
                <option value="Semua">Semua Kecamatan</option>
                {KECAMATAN_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    Kec. {k}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Kategori"
                value={filterKategori}
                onChange={(e) => setFilterKategori(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#004b8e]"
              >
                <option value="Semua">Semua Kategori</option>
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter Status"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#004b8e]"
              >
                <option value="Semua">Semua Status</option>
                <option value="Diterima">Diterima</option>
                <option value="Ditindaklanjuti">Ditindaklanjuti</option>
                <option value="Selesai">Selesai</option>
              </select>
            </div>
          </div>

          {/* Aspiration Cards */}
          {filtered.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-2">
              <MessageSquareQuote className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                Belum ada aspirasi yang sesuai filter.
              </p>
              <p className="text-xs text-slate-500">
                Jadilah GPAI pertama yang mengirimkan usulan melalui formulir di samping!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((item) => {
                const badge = STATUS_BADGE[item.status] || STATUS_BADGE.Diterima;
                const StatusIcon = badge.icon;
                return (
                  <article
                    key={item.id}
                    className={`bg-white border rounded-xl p-5 space-y-3 transition-colors ${
                      justSubmittedId === item.id
                        ? 'border-emerald-400 ring-2 ring-emerald-100'
                        : 'border-slate-200 hover:border-[#004b8e]/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#f2552c] bg-orange-50 border border-orange-200/80 px-2.5 py-0.5 rounded-md">
                          {item.kategori}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">{item.createdAt}</span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${badge.className}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{badge.label}</span>
                      </span>
                    </div>

                    <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug">
                      {item.judul}
                    </h3>

                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {item.pesan}
                    </p>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{item.namaGuru}</span>
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-[#004b8e]" />
                        <span>{item.asalSekolah}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#f2552c]" />
                        <span>Kec. {item.kecamatan}</span>
                      </span>
                    </div>

                    {item.tanggapanAdmin && (
                      <div className="bg-[#004b8e]/[0.04] border border-[#004b8e]/20 rounded-lg p-3.5 space-y-1">
                        <div className="text-xs font-bold text-[#004b8e] flex items-center gap-1.5">
                          <MessageSquareQuote className="w-3.5 h-3.5" />
                          <span>Tanggapan Pengurus KKG PAI Kota Batu</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                          {item.tanggapanAdmin}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
