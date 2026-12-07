import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Gamepad2,
  PlaySquare,
  FileText,
  FolderArchive,
  CalendarDays,
  ArrowRight,
  X,
  MapPin,
  Mail,
  Phone,
  Users,
  School,
  BookOpen,
  CalendarCheck,
  ExternalLink,
  MessageSquarePlus,
} from 'lucide-react';
import type {
  GalleryItem,
  NewsItem,
  PageTab,
  PortalData,
  YouTubeVideo,
} from '../types';
import { SafeImage } from './SafeImage';
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl } from '../utils/youtube';

interface HomeViewProps {
  data: PortalData;
  onNavigate: (tab: PageTab) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ data, onNavigate }) => {
  const { settings, videos, news, gallery } = data;
  const slides = settings.heroSlides.length > 0 ? settings.heroSlides : [
    {
      id: 'fallback',
      title: settings.siteName,
      caption: settings.subtitle,
      imageUrl: settings.gifHeaderUrl || '',
    },
  ];

  const [slideIndex, setSlideIndex] = useState(0);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideo | null>(videos[0] || null);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem | null>(null);

  useEffect(() => {
    setActiveVideo((prev) => {
      if (prev && videos.some((v) => v.id === prev.id)) {
        return videos.find((v) => v.id === prev.id) || videos[0] || null;
      }
      return videos[0] || null;
    });
  }, [videos]);

  useEffect(() => {
    if (settings.useGifBanner || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((idx) => (idx + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [settings.useGifBanner, slides.length]);

  const currentSlide = slides[slideIndex % slides.length];
  const heroMediaUrl = settings.useGifBanner && settings.gifHeaderUrl
    ? settings.gifHeaderUrl
    : currentSlide.imageUrl;
  const heroHeadline = settings.useGifBanner ? settings.siteName : currentSlide.title;
  const heroCaption = settings.useGifBanner ? settings.subtitle : currentSlide.caption;

  const activeEmbedUrl = activeVideo ? getYouTubeEmbedUrl(activeVideo.youtubeUrl) : null;

  return (
    <div className="space-y-0 pb-16 lg:pb-0">
      {/* Editable Hero Header / GIF Banner & Slider (Al Azhar 56 style) */}
      <section className="relative bg-[#003566] text-white overflow-hidden">
        <div className="relative w-full h-[380px] sm:h-[460px] lg:h-[520px]">
          <SafeImage
            src={heroMediaUrl}
            alt={heroHeadline}
            className="w-full h-full object-cover"
            fallbackLabel={settings.siteName}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#002344]/95 via-[#003566]/60 to-[#003566]/30" />

          <div className="absolute inset-0 flex items-end sm:items-center">
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pb-10 sm:pb-0">
              <div className="max-w-3xl space-y-4">
                <p className="text-xs sm:text-sm font-semibold tracking-wide text-orange-300">
                  {settings.headerBadgeText}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white [text-wrap:balance]">
                  {heroHeadline}
                </h1>
                <p className="text-sm sm:text-base lg:text-lg text-slate-100/95 leading-relaxed max-w-2xl">
                  {heroCaption}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('game')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#f2552c] hover:bg-[#d9431d] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    <span>Main Game PAI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('rpp')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/30 text-sm font-semibold rounded-lg backdrop-blur-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    <span>RPP &amp; Modul Ajar</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Slider navigation when not locked to single GIF banner */}
          {!settings.useGifBanner && slides.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Slide sebelumnya"
                onClick={() => setSlideIndex((idx) => (idx - 1 + slides.length) % slides.length)}
                className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-[#004b8e] text-white items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Slide berikutnya"
                onClick={() => setSlideIndex((idx) => (idx + 1) % slides.length)}
                className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-[#004b8e] text-white items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                {slides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Pilih slide ${idx + 1}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === slideIndex ? 'w-7 bg-[#f2552c]' : 'w-2 bg-white/60 hover:bg-white'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Motto / Call-to-Action Banner Strip (Al Azhar 56 signature section) */}
      <section className="bg-[#004b8e] text-white border-y border-[#003566]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <p className="font-display text-base sm:text-xl font-semibold tracking-tight text-white max-w-3xl">
            {settings.ctaText}
          </p>
          <button
            type="button"
            onClick={() => onNavigate(settings.ctaButtonTarget || 'rpp')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#f2552c] hover:bg-[#d9431d] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{settings.ctaButtonLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Glide-style Quick App Hub Launchers (Songgokerto02 integration) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#004b8e]">
              Layanan Guru &amp; Siswa PAI
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Akses cepat perangkat ajar, media digital, kuis interaktif, arsip dinas, dan agenda tahunan.
            </p>
          </div>
          <div className="h-1 w-20 bg-[#f2552c] rounded-full hidden sm:block" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {[
            {
              tab: 'game' as PageTab,
              title: 'Game Interaktif',
              desc: `${data.games.length} gim edukatif PAI siap main`,
              icon: Gamepad2,
            },
            {
              tab: 'media' as PageTab,
              title: 'Media Pembelajaran',
              desc: `${data.media.length} slide, video & audio ajar`,
              icon: PlaySquare,
            },
            {
              tab: 'rpp' as PageTab,
              title: 'RPP Pembelajaran',
              desc: `${data.rpp.length} modul ajar Kurikulum Merdeka`,
              icon: FileText,
            },
            {
              tab: 'arsip' as PageTab,
              title: 'Arsip Dokumen',
              desc: `${data.documents.length} berkas resmi dapat diunduh`,
              icon: FolderArchive,
            },
            {
              tab: 'agenda' as PageTab,
              title: 'Agenda Tahunan',
              desc: `${data.agenda.length} jadwal kegiatan Kota Batu`,
              icon: CalendarDays,
            },
            {
              tab: 'aspirasi' as PageTab,
              title: 'Aspirasi GPAI',
              desc: `${data.aspirations.length} masukan & usulan guru PAI`,
              icon: MessageSquarePlus,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.tab}
                type="button"
                onClick={() => onNavigate(card.tab)}
                className="group text-left bg-white border border-slate-200 hover:border-[#004b8e] rounded-xl p-5 transition-all hover:shadow-sm cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-lg bg-[#004b8e]/10 text-[#004b8e] group-hover:bg-[#004b8e] group-hover:text-white flex items-center justify-center transition-colors mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-[#004b8e]">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#f2552c]">
                  Buka Menu <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Berita Terkini (Al Azhar 3-column editorial cards) */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-8 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#004b8e]">
                Berita Terkini
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Kabar kegiatan guru dan prestasi siswa PAI SD se-Kota Batu
              </p>
            </div>
            <div className="h-1 w-20 bg-[#f2552c] rounded-full shrink-0" />
          </div>

          {news.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-300 rounded-xl text-slate-500 text-sm">
              Belum ada berita yang diterbitkan. Tambahkan melalui Panel Admin.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {news.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-[#004b8e]/60 transition-colors"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-semibold text-[#f2552c]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.date}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 leading-snug mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-3 flex-1">
                      {item.excerpt}
                    </p>
                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500 truncate pr-2">{item.author}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedNews(item)}
                        className="px-3.5 py-1.5 bg-[#f2552c] hover:bg-[#004b8e] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Baca Selengkapnya
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Video YouTube KKG PAI (Al Azhar YotuWP inspired interactive player + playlist) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4 mb-8 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#004b8e]">
              Kanal Video YouTube
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Tautan video pembelajaran, workshop KKG, dan dokumentasi Pentas PAI
            </p>
          </div>
          <div className="h-1 w-20 bg-[#f2552c] rounded-full shrink-0" />
        </div>

        {videos.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-300 rounded-xl bg-white text-slate-500 text-sm">
            Belum ada tautan video YouTube. Tambahkan link YouTube lewat Panel Admin.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-video bg-slate-900 w-full">
                {activeEmbedUrl ? (
                  <iframe
                    src={activeEmbedUrl}
                    title={activeVideo?.title || 'Video KKG PAI Kota Batu'}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white text-sm p-6 text-center">
                    Tautan YouTube tidak valid. Periksa URL video di Panel Admin.
                  </div>
                )}
              </div>
              {activeVideo && (
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                      <span className="font-semibold text-[#f2552c]">{activeVideo.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeVideo.publishedAt}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {activeVideo.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                      {activeVideo.description}
                    </p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-100">
                    <a
                      href={activeVideo.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004b8e] hover:text-[#f2552c]"
                    >
                      <span>Tonton di YouTube</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Daftar Video Pilihan ({videos.length})
                </h3>
                <span className="text-xs text-slate-500">Klik untuk memutar</span>
              </div>
              <div className="space-y-3 overflow-y-auto max-h-[420px] pr-1">
                {videos.map((vid) => {
                  const thumb = getYouTubeThumbnailUrl(vid.youtubeUrl);
                  const isCurrent = activeVideo?.id === vid.id;
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => setActiveVideo(vid)}
                      className={`w-full text-left flex gap-3 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#004b8e]/5 border-[#004b8e]'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="relative w-28 aspect-video rounded-md overflow-hidden bg-slate-200 shrink-0">
                        <SafeImage
                          src={thumb || ''}
                          alt={vid.title}
                          className="w-full h-full object-cover"
                          fallbackLabel="YouTube"
                        />
                        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                          <div className="w-7 h-7 rounded-full bg-[#f2552c] text-white flex items-center justify-center">
                            <Play className="w-3.5 h-3.5 ml-0.5" />
                          </div>
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold text-[#f2552c]">
                          {vid.category}
                        </div>
                        <p className="text-xs font-bold text-slate-900 line-clamp-2 mt-0.5 leading-snug">
                          {vid.title}
                        </p>
                        <div className="text-[11px] text-slate-500 mt-1">
                          {vid.publishedAt}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Galeri Foto Kegiatan (Al Azhar 4-column square portfolio grid) */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4 mb-8 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#004b8e]">
                Galeri Foto Kegiatan
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Dokumentasi program kerja, pelatihan guru, dan aktivitas peserta didik
              </p>
            </div>
            <div className="h-1 w-20 bg-[#f2552c] rounded-full shrink-0" />
          </div>

          {gallery.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-300 rounded-xl text-slate-500 text-sm">
              Belum ada foto kegiatan di galeri.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {gallery.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setSelectedPhoto(photo)}
                  className="group relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004b8e]"
                >
                  <SafeImage
                    src={photo.imageUrl}
                    alt={photo.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#002b52]/95 via-[#004b8e]/30 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4 text-white">
                    <span className="text-[11px] font-medium text-orange-300">
                      {photo.date} · {photo.location}
                    </span>
                    <h3 className="font-display text-sm font-bold leading-snug mt-1">
                      {photo.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Statistik Organisasi (Al Azhar Counter Showcase) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Guru PAI SD', value: settings.stats.teachers, icon: Users },
            { label: 'Sekolah Binaan', value: settings.stats.schools, icon: School },
            { label: 'Perangkat & Media', value: settings.stats.resources, icon: BookOpen },
            { label: 'Agenda Tahunan', value: settings.stats.agendas, icon: CalendarCheck },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="text-center space-y-2">
                <div className="w-10 h-10 rounded-lg bg-[#004b8e]/10 text-[#004b8e] flex items-center justify-center mx-auto">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="font-display text-3xl sm:text-4xl font-bold text-slate-900 tabular-nums">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm font-medium text-slate-600">
                  {stat.label}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kolom Aspirasi GPAI Kota Batu Callout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
        <div className="bg-gradient-to-r from-[#004b8e] to-[#003566] rounded-2xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 border border-[#003566]">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-orange-300">
              <MessageSquarePlus className="w-4 h-4" />
              <span>Kolom Aspirasi GPAI Kota Batu</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              Punya Usulan Program, Pelatihan, atau Kebutuhan Perangkat Ajar?
            </h2>
            <p className="text-sm text-slate-100/90 leading-relaxed">
              Sampaikan aspirasi Anda secara langsung untuk kemajuan bersama Guru Pendidikan Agama Islam SD di Kecamatan Batu, Junrejo, dan Bumiaji.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('aspirasi')}
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#f2552c] hover:bg-[#d9431d] text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Tulis Aspirasi GPAI ({data.aspirations.length})</span>
          </button>
        </div>
      </section>

      {/* Footer Institusional (Al Azhar 3-column footer + copyright bar) */}
      <footer className="bg-white border-t border-slate-200 mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg border border-slate-200 overflow-hidden shrink-0">
                <SafeImage
                  src={settings.logoUrl}
                  alt={settings.siteName}
                  className="w-full h-full object-contain p-0.5"
                />
              </div>
              <h3 className="font-display text-lg font-bold text-[#004b8e]">
                {settings.siteName}
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {settings.subtitle}. Berkhidmat meningkatkan mutu pembelajaran dan ukhuwah pendidik PAI Kota Batu.
            </p>
            <div className="space-y-1.5 text-xs text-slate-600 pt-1">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#f2552c] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#f2552c] shrink-0" />
                <span>{settings.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#f2552c] shrink-0" />
                <span>{settings.phone}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-slate-900 mb-3">
              Menu Portal
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <button type="button" onClick={() => onNavigate('game')} className="hover:text-[#004b8e] cursor-pointer">
                  Kumpulan Game Interaktif PAI
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('media')} className="hover:text-[#004b8e] cursor-pointer">
                  Media Pembelajaran Digital
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('rpp')} className="hover:text-[#004b8e] cursor-pointer">
                  Bank RPP &amp; Modul Ajar
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('arsip')} className="hover:text-[#004b8e] cursor-pointer">
                  Arsip Dokumen Penting Guru
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('agenda')} className="hover:text-[#004b8e] cursor-pointer">
                  Agenda Kegiatan Tahunan
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('aspirasi')} className="hover:text-[#004b8e] cursor-pointer">
                  Kolom Aspirasi GPAI Kota Batu
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-bold text-slate-900 mb-3">
              Wilayah Kerja Kecamatan
            </h4>
            <div className="space-y-2 text-sm text-slate-600">
              <p>Gugus Kecamatan Batu — SD Negeri &amp; Swasta</p>
              <p>Gugus Kecamatan Junrejo — SD Negeri &amp; Swasta</p>
              <p>Gugus Kecamatan Bumiaji — SD Negeri &amp; Swasta</p>
            </div>
          </div>
        </div>

        <div className="bg-[#004b8e] text-white border-t-4 border-[#f2552c]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/90">
            <span>© {new Date().getFullYear()} {settings.siteName}</span>
            <span>Kolaborasi Guru PAI Sekolah Dasar Kota Batu, Jawa Timur</span>
          </div>
        </div>
      </footer>

      {/* Modal Baca Berita */}
      {selectedNews && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSelectedNews(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] bg-slate-100 relative">
              <SafeImage
                src={selectedNews.imageUrl}
                alt={selectedNews.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedNews(null)}
                aria-label="Tutup berita"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-[#f2552c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-[#f2552c]">{selectedNews.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedNews.date}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedNews.author}</span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {selectedNews.title}
              </h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedNews.content}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Galeri Foto */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[4/3] bg-slate-900 relative">
              <SafeImage
                src={selectedPhoto.imageUrl}
                alt={selectedPhoto.title}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                aria-label="Tutup foto"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-[#f2552c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500 mb-1">
                {selectedPhoto.date} · {selectedPhoto.location}
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {selectedPhoto.title}
              </h3>
              <p className="text-sm text-slate-600 mt-1">{selectedPhoto.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
