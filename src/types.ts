export type PageTab =
  | 'beranda'
  | 'game'
  | 'media'
  | 'rpp'
  | 'arsip'
  | 'agenda'
  | 'aspirasi'
  | 'admin';

export interface HeroSlide {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
}

export interface PortalStats {
  teachers: number;
  schools: number;
  resources: number;
  agendas: number;
}

export interface HomeSettings {
  siteName: string;
  subtitle: string;
  logoUrl: string;
  gifHeaderUrl: string;
  useGifBanner: boolean;
  headerBadgeText: string;
  heroSlides: HeroSlide[];
  ctaText: string;
  ctaButtonLabel: string;
  ctaButtonTarget: PageTab;
  email: string;
  phone: string;
  address: string;
  stats: PortalStats;
  adminPin: string;
}

export interface YouTubeVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  category: string;
  description: string;
  publishedAt: string;
}

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  author: string;
  category: string;
  excerpt: string;
  content: string;
  imageUrl: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  imageUrl: string;
}

export type InternalGameKey = 'kuis-pai' | 'urutan-wudhu' | 'sambung-ayat';

export interface GameItem {
  id: string;
  title: string;
  category: string;
  gradeLevel: string;
  coverUrl: string;
  type: 'internal' | 'external';
  internalKey?: InternalGameKey;
  externalUrl: string;
  description: string;
}

export interface MediaItem {
  id: string;
  title: string;
  format: 'Video' | 'Slide Interaktif' | 'Poster Infografis' | 'Audio Murottal';
  gradeLevel: string;
  elementPai: string;
  coverUrl: string;
  url: string;
  description: string;
}

export interface RppItem {
  id: string;
  title: string;
  fase: 'Fase A (Kelas 1-2)' | 'Fase B (Kelas 3-4)' | 'Fase C (Kelas 5-6)';
  semester: 'Ganjil' | 'Genap';
  elementPai: string;
  author: string;
  coverUrl: string;
  fileUrl: string;
  fileFormat: string;
  updatedAt: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  category: 'SK & Legalitas' | 'Pedoman Lomba' | 'Administrasi Guru' | 'Surat Edaran';
  docNumber: string;
  fileFormat: string;
  fileSize: string;
  fileUrl: string;
  updatedAt: string;
  downloads: number;
}

export interface AgendaItem {
  id: string;
  title: string;
  date: string;
  month: string;
  time: string;
  location: string;
  pic: string;
  status: 'Terjadwal' | 'Berlangsung' | 'Selesai';
  description: string;
}

export type AspirationKecamatan = 'Batu' | 'Junrejo' | 'Bumiaji';

export type AspirationCategory =
  | 'Kurikulum & Modul'
  | 'Pelatihan & Kompetensi'
  | 'Pentas PAI & Lomba'
  | 'Sarana & Digitalisasi'
  | 'Kesejahteraan & Kebijakan';

export type AspirationStatus = 'Diterima' | 'Ditindaklanjuti' | 'Selesai';

export interface AspirationItem {
  id: string;
  namaGuru: string;
  asalSekolah: string;
  kecamatan: AspirationKecamatan;
  kategori: AspirationCategory;
  judul: string;
  pesan: string;
  status: AspirationStatus;
  tanggapanAdmin: string;
  createdAt: string;
  sortOrder?: number;
}

export interface AdminMember {
  uid: string;
  email: string;
  role: 'admin';
  addedAt: string;
}

export interface PortalData {
  settings: HomeSettings;
  videos: YouTubeVideo[];
  news: NewsItem[];
  gallery: GalleryItem[];
  games: GameItem[];
  media: MediaItem[];
  rpp: RppItem[];
  documents: DocumentItem[];
  agenda: AgendaItem[];
  aspirations: AspirationItem[];
}
