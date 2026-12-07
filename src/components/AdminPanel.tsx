import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Plus,
  Trash2,
  Save,
  Upload,
  RotateCcw,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Table2,
  SlidersHorizontal,
  ShieldCheck,
  Cloud,
  UserPlus,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import type {
  AdminMember,
  AgendaItem,
  AspirationCategory,
  AspirationItem,
  AspirationKecamatan,
  AspirationStatus,
  DocumentItem,
  GalleryItem,
  GameItem,
  HeroSlide,
  HomeSettings,
  MediaItem,
  NewsItem,
  PageTab,
  PortalData,
  RppItem,
  YouTubeVideo,
} from '../types';
import { SafeImage } from './SafeImage';
import { getYouTubeThumbnailUrl } from '../utils/youtube';
import { SUPER_ADMIN_EMAIL } from '../firebase';
import type { AuthErrorInfo } from '../App';
import {
  addAdminMemberInFirestore,
  type CollectionKey,
  listAdminsInFirestore,
  removeAdminMemberInFirestore,
  saveCollectionToFirestore,
  saveSettingsToFirestore,
  seedDefaultDataToFirestore,
  uploadImageAsset,
} from '../services/firestorePortal';

interface AdminPanelProps {
  data: PortalData;
  isSeededInCloud: boolean;
  currentUser: User | null;
  isAdminAuthorized: boolean;
  authChecking: boolean;
  authError: AuthErrorInfo | null;
  onSignInEmailPassword: (email: string, password: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignInGoogleRedirect: () => Promise<void>;
  onSignOutGoogle: () => Promise<void>;
  onDataSynced: () => Promise<void>;
  onNavigateHome: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type AdminTab =
  | 'settings'
  | 'videos'
  | 'news'
  | 'gallery'
  | 'games'
  | 'media'
  | 'rpp'
  | 'documents'
  | 'agenda'
  | 'aspirations';

const ADMIN_TABS: { id: AdminTab; label: string }[] = [
  { id: 'settings', label: 'Beranda & Header' },
  { id: 'videos', label: 'Video YouTube' },
  { id: 'news', label: 'Berita Terkini' },
  { id: 'gallery', label: 'Galeri Foto' },
  { id: 'games', label: 'Game Interaktif' },
  { id: 'media', label: 'Media Belajar' },
  { id: 'rpp', label: 'RPP / Modul' },
  { id: 'documents', label: 'Arsip Dokumen' },
  { id: 'agenda', label: 'Agenda Tahunan' },
  { id: 'aspirations', label: 'Aspirasi GPAI' },
];

const cellInputClass =
  'w-full min-w-[140px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#004b8e] text-slate-800';
const cellAreaClass =
  'w-full min-w-[200px] px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#004b8e] text-slate-800 resize-y';

const isLegacyLocalUpload = (url?: string): boolean =>
  Boolean(url && url.startsWith('/uploads/') && url !== '/uploads/header-kkg-pai.gif');

export const AdminPanel: React.FC<AdminPanelProps> = ({
  data,
  isSeededInCloud,
  currentUser,
  isAdminAuthorized,
  authChecking,
  authError,
  onSignInEmailPassword,
  onSignInGoogle,
  onSignInGoogleRedirect,
  onSignOutGoogle,
  onDataSynced,
  onNavigateHome,
  onNotify,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('settings');
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Admin allowlist management (Super Admin only)
  const [adminMembers, setAdminMembers] = useState<AdminMember[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');

  // Track tabs with unsaved local edits so background Firestore snapshots never wipe drafts/uploads
  const [dirtyTabs, setDirtyTabs] = useState<Set<AdminTab>>(() => new Set());
  const dirtyTabsRef = useRef<Set<AdminTab>>(dirtyTabs);
  dirtyTabsRef.current = dirtyTabs;

  const markDirty = useCallback((tab: AdminTab) => {
    setDirtyTabs((prev) => {
      if (prev.has(tab)) return prev;
      const next = new Set(prev);
      next.add(tab);
      dirtyTabsRef.current = next;
      return next;
    });
  }, []);

  const clearDirty = useCallback((tab: AdminTab) => {
    setDirtyTabs((prev) => {
      if (!prev.has(tab)) return prev;
      const next = new Set(prev);
      next.delete(tab);
      dirtyTabsRef.current = next;
      return next;
    });
  }, []);

  // Local editable drafts synced from Firestore
  const [settingsDraft, _setSettingsDraft] = useState<HomeSettings>(data.settings);
  const [videosDraft, _setVideosDraft] = useState<YouTubeVideo[]>(data.videos);
  const [newsDraft, _setNewsDraft] = useState<NewsItem[]>(data.news);
  const [galleryDraft, _setGalleryDraft] = useState<GalleryItem[]>(data.gallery);
  const [gamesDraft, _setGamesDraft] = useState<GameItem[]>(data.games);
  const [mediaDraft, _setMediaDraft] = useState<MediaItem[]>(data.media);
  const [rppDraft, _setRppDraft] = useState<RppItem[]>(data.rpp);
  const [documentsDraft, _setDocumentsDraft] = useState<DocumentItem[]>(data.documents);
  const [agendaDraft, _setAgendaDraft] = useState<AgendaItem[]>(data.agenda);
  const [aspirationsDraft, _setAspirationsDraft] = useState<AspirationItem[]>(data.aspirations);

  const setSettingsDraft = useCallback(
    (val: React.SetStateAction<HomeSettings>) => {
      markDirty('settings');
      _setSettingsDraft(val);
    },
    [markDirty]
  );
  const setVideosDraft = useCallback(
    (val: React.SetStateAction<YouTubeVideo[]>) => {
      markDirty('videos');
      _setVideosDraft(val);
    },
    [markDirty]
  );
  const setNewsDraft = useCallback(
    (val: React.SetStateAction<NewsItem[]>) => {
      markDirty('news');
      _setNewsDraft(val);
    },
    [markDirty]
  );
  const setGalleryDraft = useCallback(
    (val: React.SetStateAction<GalleryItem[]>) => {
      markDirty('gallery');
      _setGalleryDraft(val);
    },
    [markDirty]
  );
  const setGamesDraft = useCallback(
    (val: React.SetStateAction<GameItem[]>) => {
      markDirty('games');
      _setGamesDraft(val);
    },
    [markDirty]
  );
  const setMediaDraft = useCallback(
    (val: React.SetStateAction<MediaItem[]>) => {
      markDirty('media');
      _setMediaDraft(val);
    },
    [markDirty]
  );
  const setRppDraft = useCallback(
    (val: React.SetStateAction<RppItem[]>) => {
      markDirty('rpp');
      _setRppDraft(val);
    },
    [markDirty]
  );
  const setDocumentsDraft = useCallback(
    (val: React.SetStateAction<DocumentItem[]>) => {
      markDirty('documents');
      _setDocumentsDraft(val);
    },
    [markDirty]
  );
  const setAgendaDraft = useCallback(
    (val: React.SetStateAction<AgendaItem[]>) => {
      markDirty('agenda');
      _setAgendaDraft(val);
    },
    [markDirty]
  );
  const setAspirationsDraft = useCallback(
    (val: React.SetStateAction<AspirationItem[]>) => {
      markDirty('aspirations');
      _setAspirationsDraft(val);
    },
    [markDirty]
  );

  useEffect(() => {
    if (!dirtyTabsRef.current.has('settings')) _setSettingsDraft(data.settings);
    if (!dirtyTabsRef.current.has('videos')) _setVideosDraft(data.videos);
    if (!dirtyTabsRef.current.has('news')) _setNewsDraft(data.news);
    if (!dirtyTabsRef.current.has('gallery')) _setGalleryDraft(data.gallery);
    if (!dirtyTabsRef.current.has('games')) _setGamesDraft(data.games);
    if (!dirtyTabsRef.current.has('media')) _setMediaDraft(data.media);
    if (!dirtyTabsRef.current.has('rpp')) _setRppDraft(data.rpp);
    if (!dirtyTabsRef.current.has('documents')) _setDocumentsDraft(data.documents);
    if (!dirtyTabsRef.current.has('agenda')) _setAgendaDraft(data.agenda);
    if (!dirtyTabsRef.current.has('aspirations')) _setAspirationsDraft(data.aspirations);
  }, [data]);

  const isSuperAdmin =
    Boolean(currentUser?.emailVerified) && currentUser?.email === SUPER_ADMIN_EMAIL;

  useEffect(() => {
    if (!isSuperAdmin) return;
    listAdminsInFirestore()
      .then(setAdminMembers)
      .catch(() => {});
  }, [isSuperAdmin]);

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      onNotify('Masukkan email dan password admin terlebih dahulu.', 'error');
      return;
    }
    setSigningIn(true);
    try {
      await onSignInEmailPassword(loginEmail.trim(), loginPassword);
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    try {
      await onSignInGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const uploadFile = async (
    file: File,
    trackKey: string,
    onDone: (url: string) => void
  ) => {
    if (file.size > 15 * 1024 * 1024) {
      onNotify('Ukuran file gambar maksimal 15 MB.', 'error');
      return;
    }
    setUploadingKey(trackKey);
    try {
      const assetUrl = await uploadImageAsset(file);
      onDone(assetUrl);
      onNotify(`Gambar ${file.name} berhasil diunggah ke cloud. Klik "Simpan" untuk menerbitkan.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah gambar.';
      onNotify(msg, 'error');
    } finally {
      setUploadingKey(null);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await saveSettingsToFirestore(settingsDraft);
      clearDirty('settings');
      await onDataSynced();
      onNotify('Pengaturan Beranda & Header tersinkron ke Firebase.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.';
      onNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveCollection = async <K extends CollectionKey>(
    key: K,
    items: PortalData[K],
    label: string
  ) => {
    setSaving(true);
    try {
      await saveCollectionToFirestore(key, items);
      clearDirty(key);
      await onDataSynced();
      onNotify(`Tabel ${label} tersinkron ke Firebase untuk semua pengunjung.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Gagal menyimpan tabel ${label}.`;
      onNotify(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSeedOrReset = async (force: boolean) => {
    setSaving(true);
    try {
      await seedDefaultDataToFirestore(force);
      setDirtyTabs(new Set());
      dirtyTabsRef.current = new Set();
      await onDataSynced();
      setConfirmResetOpen(false);
      onNotify(
        force
          ? 'Seluruh data Firebase dikembalikan ke pengaturan awal.'
          : 'Data awal berhasil disinkronkan ke Firebase.'
      );
    } catch {
      onNotify('Gagal menyinkronkan data ke Firebase.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddAdminMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    setSaving(true);
    try {
      await addAdminMemberInFirestore(newAdminUid.trim(), newAdminEmail.trim());
      const updated = await listAdminsInFirestore();
      setAdminMembers(updated);
      setNewAdminUid('');
      setNewAdminEmail('');
      onNotify('Pengurus admin berhasil ditambahkan.');
    } catch {
      onNotify('Gagal menambahkan pengurus admin.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAdminMember = async (uid: string) => {
    setSaving(true);
    try {
      await removeAdminMemberInFirestore(uid);
      const updated = await listAdminsInFirestore();
      setAdminMembers(updated);
      onNotify('Akses pengurus admin dihapus.');
    } catch {
      onNotify('Gagal menghapus akses admin.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Gate 1: Checking Auth
  if (authChecking) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center px-4">
        <div className="text-sm text-slate-600">Memeriksa sesi akun Google Admin...</div>
      </div>
    );
  }

  // Gate 2: Not signed in
  if (!currentUser) {
    const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 pb-24">
        <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 sm:p-8 shadow-sm space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#004b8e]/10 text-[#004b8e] flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#004b8e]">
              Panel Admin KKG PAI Kota Batu
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Masuk menggunakan akun Admin (Email &amp; Password) untuk mengelola Beranda, header .GIF, cover game, media ajar, RPP, arsip, dan agenda secara sinkron.
            </p>
          </div>

          {authError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5 text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Login Belum Berhasil</span>
              </div>
              <p className="leading-relaxed">{authError.message}</p>
              {authError.code === 'auth/unauthorized-domain' && currentHost && (
                <div className="bg-white border border-rose-200 rounded-lg p-3 space-y-1.5 text-slate-700">
                  <div className="font-semibold text-slate-900">
                    Jika tetap ingin memakai tombol Google di Vercel ({currentHost}):
                  </div>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Buka <strong>console.firebase.google.com</strong> &rarr; <strong>Authentication &rarr; Settings &rarr; Authorized domains</strong>.</li>
                    <li>
                      Tambahkan domain:{' '}
                      <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-rose-700 select-all">
                        {currentHost}
                      </code>
                    </li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Primary Login: Email & Password (works immediately on any Vercel domain without Authorized Domains) */}
          <form onSubmit={handleEmailPasswordLogin} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="admin-email" className="text-xs font-semibold text-slate-700">
                Email / ID Akun Admin
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="contoh: admin1@kkgpai-batu.sch.id"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="admin-password" className="text-xs font-semibold text-slate-700">
                Password Admin
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Masukkan password..."
                  className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#004b8e] text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full py-2.5 px-4 bg-[#004b8e] hover:bg-[#003566] disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>{signingIn ? 'Memverifikasi...' : 'Masuk Admin (Email & Password)'}</span>
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-medium text-slate-400">
              atau Super Admin via Google
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleLogin}
              className="w-full py-2 px-4 border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Cloud className="w-4 h-4 text-[#004b8e]" />
              <span>Masuk dengan Akun Google ({SUPER_ADMIN_EMAIL})</span>
            </button>

            {authError?.code === 'auth/popup-blocked' && (
              <button
                type="button"
                onClick={onSignInGoogleRedirect}
                className="w-full py-2 px-4 border border-[#004b8e] text-[#004b8e] hover:bg-slate-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Masuk Google Mode Redirect
              </button>
            )}
          </div>

          <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
            Pengunjung umum tetap dapat melihat seluruh konten secara langsung tanpa perlu login.
          </p>
        </div>
      </div>
    );
  }

  // Gate 3: Signed in with Google, but not authorized admin
  if (!isAdminAuthorized) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 py-12 pb-24">
        <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 sm:p-8 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#f2552c] flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            Akun Belum Terdaftar Sebagai Admin
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Anda masuk sebagai <strong className="text-slate-900">{currentUser.email}</strong>. Hanya akun pengurus terdaftar yang berwenang mengubah database Firebase portal ini.
          </p>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div className="text-slate-500">UID Akun Anda (kirim ke Admin Utama jika perlu akses):</div>
            <div className="font-mono text-slate-900 select-all break-all">{currentUser.uid}</div>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="px-4 py-2 bg-[#004b8e] hover:bg-[#003566] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Ganti Akun Google
            </button>
            <button
              type="button"
              onClick={onSignOutGoogle}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 lg:pb-12">
      {/* Admin Top Header */}
      <section className="bg-[#003566] text-white border-b-4 border-[#f2552c]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-orange-300 font-semibold">
              <Table2 className="w-4 h-4" />
              <span>Editor Tabel Sinkron Firebase ({currentUser.email})</span>
            </div>
            <h1 className="font-display text-2xl font-bold mt-1">
              Panel Admin {data.settings.siteName}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateHome}
              className="px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Lihat Halaman Publik
            </button>
            <button
              type="button"
              onClick={onSignOutGoogle}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#f2552c] hover:bg-[#d9431d] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Admin</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {!isSeededInCloud && (
          <div className="bg-white border border-[#004b8e]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Cloud className="w-5 h-5 text-[#004b8e] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Database Firebase Siap Disinkronkan
                </div>
                <p className="text-xs text-slate-600">
                  Klik tombol di kanan untuk mengunggah data contoh awal ke Firestore agar semua pengunjung melihat data live dari cloud.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSeedOrReset(false)}
              className="px-4 py-2 bg-[#004b8e] hover:bg-[#003566] text-white text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {saving ? 'Menyinkronkan...' : 'Sinkronkan Data Awal ke Firebase'}
            </button>
          </div>
        )}

        {/* Table Switcher Tabs */}
        <div className="bg-white border border-slate-200 rounded-xl p-2 flex flex-wrap gap-1.5">
          {ADMIN_TABS.map((tab) => {
            const isDirty = dirtyTabs.has(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#004b8e] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                {isDirty && (
                  <span
                    title="Ada perubahan belum disimpan"
                    className="w-2 h-2 rounded-full bg-[#f2552c] inline-block"
                  />
                )}
              </button>
            );
          })}
        </div>

        {dirtyTabs.has(activeTab) && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-[#f2552c] shrink-0" />
            <span>
              Ada perubahan atau gambar baru di tab ini yang <strong>belum disimpan ke Firebase</strong>. Klik tombol{' '}
              <strong>Simpan</strong> agar perubahan tampil di Vercel &amp; perangkat lain.
            </span>
          </div>
        )}

        {/* TAB 1: BERANDA & HEADER */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#004b8e] flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Pengaturan Header, Logo, Banner .GIF &amp; Kontak</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Perubahan langsung tersimpan ke Firebase dan otomatis tampil bagi seluruh pengunjung.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Bawaan</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={saveSettings}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#f2552c] hover:bg-[#d9431d] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Nama Portal / Header Utama</label>
                  <input
                    type="text"
                    value={settingsDraft.siteName}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, siteName: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Teks Label Kecil di Atas Judul Hero</label>
                  <input
                    type="text"
                    value={settingsDraft.headerBadgeText}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, headerBadgeText: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Subjudul Organisasi</label>
                  <input
                    type="text"
                    value={settingsDraft.subtitle}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, subtitle: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
              </div>

              {/* Logo & GIF Header Upload Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">Logo Organisasi</span>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#004b8e] hover:bg-[#003566] text-white text-xs font-semibold rounded-md cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingKey === 'logo' ? 'Mengunggah...' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadFile(file, 'logo', (url) =>
                              setSettingsDraft((prev) => ({ ...prev, logoUrl: url }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0">
                      <SafeImage src={settingsDraft.logoUrl} alt="Preview Logo" className="w-full h-full object-contain p-1" />
                    </div>
                    <div className="flex-1 space-y-1">
                      <input
                        type="text"
                        value={settingsDraft.logoUrl}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })}
                        placeholder="URL atau path gambar logo..."
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(settingsDraft.logoUrl) && (
                        <p className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama tidak terbaca di Vercel. Klik Upload Logo ulang.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">Gambar Header Animasi (.GIF)</span>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f2552c] hover:bg-[#d9431d] text-white text-xs font-semibold rounded-md cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingKey === 'gif' ? 'Mengunggah...' : 'Upload .GIF'}</span>
                      <input
                        type="file"
                        accept="image/gif,image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadFile(file, 'gif', (url) =>
                              setSettingsDraft((prev) => ({ ...prev, gifHeaderUrl: url }))
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-28 h-16 rounded-lg border border-slate-200 bg-[#003566] overflow-hidden shrink-0">
                      <SafeImage src={settingsDraft.gifHeaderUrl} alt="Preview Header GIF" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 space-y-2">
                      <input
                        type="text"
                        value={settingsDraft.gifHeaderUrl}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, gifHeaderUrl: e.target.value })}
                        placeholder="URL atau /uploads/header-kkg-pai.gif"
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(settingsDraft.gifHeaderUrl) && (
                        <p className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama tidak terbaca di Vercel. Upload ulang .GIF (&le; 500 KB).
                        </p>
                      )}
                      <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settingsDraft.useGifBanner}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, useGifBanner: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#004b8e]"
                        />
                        <span className="font-medium">
                          Tampilkan hanya Header .GIF ini sebagai banner utama Beranda
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Slides Spreadsheet Table */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Tabel Slide Banner Hero Beranda</h3>
                    <p className="text-xs text-slate-500">
                      Maksimal 10 slide bergantian (mendukung file .gif maupun .jpg/.png).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={settingsDraft.heroSlides.length >= 10}
                    onClick={() => {
                      const nextSlide: HeroSlide = {
                        id: `slide-${Date.now()}`,
                        title: 'Judul Slide Baru KKG PAI Kota Batu',
                        caption: 'Keterangan singkat kegiatan atau pengumuman.',
                        imageUrl: '/uploads/header-kkg-pai.gif',
                      };
                      setSettingsDraft({
                        ...settingsDraft,
                        heroSlides: [...settingsDraft.heroSlides, nextSlide],
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#004b8e] disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Slide</span>
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <th className="py-2.5 px-3 w-10">#</th>
                        <th className="py-2.5 px-3">Judul Slide</th>
                        <th className="py-2.5 px-3">Keterangan</th>
                        <th className="py-2.5 px-3">URL Gambar / .GIF</th>
                        <th className="py-2.5 px-3 w-24">Upload</th>
                        <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {settingsDraft.heroSlides.map((slide, idx) => (
                        <tr key={slide.id} className="align-top">
                          <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              value={slide.title}
                              onChange={(e) => {
                                const next = [...settingsDraft.heroSlides];
                                next[idx] = { ...slide, title: e.target.value };
                                setSettingsDraft({ ...settingsDraft, heroSlides: next });
                              }}
                              className={cellInputClass}
                            />
                          </td>
                          <td className="py-2 px-2">
                            <textarea
                              rows={2}
                              value={slide.caption}
                              onChange={(e) => {
                                const next = [...settingsDraft.heroSlides];
                                next[idx] = { ...slide, caption: e.target.value };
                                setSettingsDraft({ ...settingsDraft, heroSlides: next });
                              }}
                              className={cellAreaClass}
                            />
                          </td>
                          <td className="py-2 px-2 space-y-1">
                            <input
                              type="text"
                              value={slide.imageUrl}
                              onChange={(e) => {
                                const next = [...settingsDraft.heroSlides];
                                next[idx] = { ...slide, imageUrl: e.target.value };
                                setSettingsDraft({ ...settingsDraft, heroSlides: next });
                              }}
                              className={cellInputClass}
                            />
                            {isLegacyLocalUpload(slide.imageUrl) && (
                              <div className="text-[11px] text-amber-700 font-medium">
                                Path lokal lama — upload ulang agar tampil di Vercel
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-2">
                            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 hover:border-[#004b8e] text-xs font-semibold text-slate-700 rounded-md cursor-pointer whitespace-nowrap">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{uploadingKey === slide.id ? '...' : 'Pilih'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (f) {
                                    const slideId = slide.id;
                                    uploadFile(f, slideId, (url) => {
                                      setSettingsDraft((prev) => ({
                                        ...prev,
                                        heroSlides: prev.heroSlides.map((s) =>
                                          s.id === slideId ? { ...s, imageUrl: url } : s
                                        ),
                                      }));
                                    });
                                  }
                                }}
                              />
                            </label>
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              aria-label="Hapus slide"
                              onClick={() => {
                                setSettingsDraft({
                                  ...settingsDraft,
                                  heroSlides: settingsDraft.heroSlides.filter((s) => s.id !== slide.id),
                                });
                              }}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* CTA Strip, Contact, Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-200">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Teks Pita Motto / CTA Beranda</label>
                  <input
                    type="text"
                    value={settingsDraft.ctaText}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, ctaText: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Teks Tombol CTA</label>
                    <input
                      type="text"
                      value={settingsDraft.ctaButtonLabel}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, ctaButtonLabel: e.target.value })}
                      className={cellInputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Tujuan Menu</label>
                    <select
                      value={settingsDraft.ctaButtonTarget}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, ctaButtonTarget: e.target.value as PageTab })
                      }
                      className={cellInputClass}
                    >
                      <option value="rpp">RPP</option>
                      <option value="game">Game</option>
                      <option value="media">Media</option>
                      <option value="arsip">Arsip</option>
                      <option value="agenda">Agenda</option>
                      <option value="aspirasi">Aspirasi GPAI</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Alamat Sekretariat</label>
                  <input
                    type="text"
                    value={settingsDraft.address}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Email Resmi</label>
                  <input
                    type="email"
                    value={settingsDraft.email}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, email: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Telepon / WhatsApp</label>
                  <input
                    type="text"
                    value={settingsDraft.phone}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })}
                    className={cellInputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Jml Guru PAI</label>
                  <input
                    type="number"
                    value={settingsDraft.stats.teachers}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        stats: { ...settingsDraft.stats, teachers: Number(e.target.value) || 0 },
                      })
                    }
                    className={cellInputClass}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Sekolah Binaan</label>
                  <input
                    type="number"
                    value={settingsDraft.stats.schools}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        stats: { ...settingsDraft.stats, schools: Number(e.target.value) || 0 },
                      })
                    }
                    className={cellInputClass}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Perangkat &amp; Media</label>
                  <input
                    type="number"
                    value={settingsDraft.stats.resources}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        stats: { ...settingsDraft.stats, resources: Number(e.target.value) || 0 },
                      })
                    }
                    className={cellInputClass}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Agenda Tahunan</label>
                  <input
                    type="number"
                    value={settingsDraft.stats.agendas}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        stats: { ...settingsDraft.stats, agendas: Number(e.target.value) || 0 },
                      })
                    }
                    className={cellInputClass}
                  />
                </div>
              </div>
            </div>

            {/* Pengurus Admin Access Management (Super Admin only) */}
            {isSuperAdmin && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#004b8e] flex items-center gap-2">
                    <UserPlus className="w-4 h-4" />
                    <span>Kelola Hak Akses Pengurus Admin (3 Akun / Multi-Admin)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Daftarkan UID akun Email &amp; Password (atau akun Google) yang dibuat di Firebase Console &rarr; Authentication &rarr; Users agar langsung bisa login di Vercel tanpa popup Google.
                  </p>
                </div>

                <form onSubmit={handleAddAdminMember} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="UID Firebase pengguna..."
                    className={cellInputClass}
                  />
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Email akun admin (misal admin1@...)"
                    className={cellInputClass}
                  />
                  <button
                    type="submit"
                    disabled={saving || !newAdminUid.trim() || !newAdminEmail.trim()}
                    className="px-4 py-1.5 bg-[#004b8e] hover:bg-[#003566] disabled:opacity-50 text-white text-xs font-semibold rounded-md cursor-pointer"
                  >
                    Tambah Pengurus Admin
                  </button>
                </form>

                {adminMembers.length > 0 && (
                  <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 text-xs">
                    {adminMembers.map((adm) => (
                      <div key={adm.uid} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-slate-900">{adm.email}</div>
                          <div className="font-mono text-slate-500">{adm.uid}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAdminMember(adm.uid)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                          aria-label="Hapus akses admin"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: VIDEO YOUTUBE */}
        {activeTab === 'videos' && (
          <TableShell
            title="Tabel Tautan Video YouTube"
            subtitle="Tempel URL YouTube (youtube.com/watch?v=... atau youtu.be/...) agar otomatis tampil di pemutar Beranda."
            onAdd={() =>
              setVideosDraft([
                {
                  id: `vid-${Date.now()}`,
                  title: 'Judul Video Baru KKG PAI',
                  youtubeUrl: 'https://www.youtube.com/watch?v=uZWlAV831hc',
                  category: 'Pembelajaran',
                  description: 'Deskripsi singkat video pembelajaran.',
                  publishedAt: 'Des 2026',
                },
                ...videosDraft,
              ])
            }
            onSave={() => saveCollection('videos', videosDraft, 'Video YouTube')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3 w-24">Preview</th>
                  <th className="py-2.5 px-3">Judul Video</th>
                  <th className="py-2.5 px-3">URL YouTube</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Deskripsi</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {videosDraft.map((row, idx) => {
                  const thumb = getYouTubeThumbnailUrl(row.youtubeUrl);
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="py-2 px-2">
                        <div className="w-20 aspect-video rounded bg-slate-100 overflow-hidden border border-slate-200">
                          <SafeImage src={thumb || ''} alt={row.title} className="w-full h-full object-cover" fallbackLabel="YT" />
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.title}
                          onChange={(e) => {
                            const next = [...videosDraft];
                            next[idx] = { ...row, title: e.target.value };
                            setVideosDraft(next);
                          }}
                          className={cellInputClass}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.youtubeUrl}
                          onChange={(e) => {
                            const next = [...videosDraft];
                            next[idx] = { ...row, youtubeUrl: e.target.value };
                            setVideosDraft(next);
                          }}
                          className={cellInputClass}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.category}
                          onChange={(e) => {
                            const next = [...videosDraft];
                            next[idx] = { ...row, category: e.target.value };
                            setVideosDraft(next);
                          }}
                          className={cellInputClass}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.publishedAt}
                          onChange={(e) => {
                            const next = [...videosDraft];
                            next[idx] = { ...row, publishedAt: e.target.value };
                            setVideosDraft(next);
                          }}
                          className={cellInputClass}
                        />
                      </td>
                      <td className="py-2 px-2">
                        <textarea
                          rows={2}
                          value={row.description}
                          onChange={(e) => {
                            const next = [...videosDraft];
                            next[idx] = { ...row, description: e.target.value };
                            setVideosDraft(next);
                          }}
                          className={cellAreaClass}
                        />
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => setVideosDraft(videosDraft.filter((v) => v.id !== row.id))}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 3: BERITA TERKINI */}
        {activeTab === 'news' && (
          <TableShell
            title="Tabel Berita Terkini"
            subtitle="Kelola artikel berita kegiatan KKG PAI Kota Batu beserta foto sampulnya."
            onAdd={() =>
              setNewsDraft([
                {
                  id: `news-${Date.now()}`,
                  title: 'Judul Berita Baru KKG PAI Kota Batu',
                  date: '04 Desember 2026',
                  author: 'Pengurus KKG PAI',
                  category: 'Kegiatan',
                  excerpt: 'Ringkasan singkat berita kegiatan guru PAI SD Kota Batu.',
                  content: 'Isi berita lengkap kegiatan KKG PAI Kota Batu.',
                  imageUrl: '/src/assets/images/news_kurikulum_merdeka_1796392447805.jpg',
                },
                ...newsDraft,
              ])
            }
            onSave={() => saveCollection('news', newsDraft, 'Berita Terkini')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Judul Berita</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Penulis</th>
                  <th className="py-2.5 px-3">Ringkasan</th>
                  <th className="py-2.5 px-3">Isi Lengkap</th>
                  <th className="py-2.5 px-3">URL Foto / Upload</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {newsDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.category}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, category: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.date}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, date: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.author}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, author: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.excerpt}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, excerpt: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.content}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, content: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2 space-y-1.5">
                      <input
                        type="text"
                        value={row.imageUrl}
                        onChange={(e) => {
                          const next = [...newsDraft];
                          next[idx] = { ...row, imageUrl: e.target.value };
                          setNewsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(row.imageUrl) && (
                        <div className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama — upload ulang
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 text-[11px] font-semibold rounded cursor-pointer hover:border-[#004b8e]">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingKey === row.id ? 'Unggah...' : 'Upload Foto'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) {
                              const targetId = row.id;
                              uploadFile(f, targetId, (url) => {
                                setNewsDraft((prev) =>
                                  prev.map((item) =>
                                    item.id === targetId ? { ...item, imageUrl: url } : item
                                  )
                                );
                              });
                            }
                          }}
                        />
                      </label>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setNewsDraft(newsDraft.filter((n) => n.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 4: GALERI FOTO */}
        {activeTab === 'gallery' && (
          <TableShell
            title="Tabel Galeri Foto Kegiatan"
            subtitle="Unggah atau ubah foto dokumentasi kegiatan untuk grid galeri 4 kolom di Beranda."
            onAdd={() =>
              setGalleryDraft([
                {
                  id: `gal-${Date.now()}`,
                  title: 'Dokumentasi Kegiatan Baru',
                  date: 'Des 2026',
                  location: 'Kota Batu',
                  description: 'Deskripsi kegiatan dokumentasi.',
                  imageUrl: '/src/assets/images/gallery_manasik_haji_1796392450032.jpg',
                },
                ...galleryDraft,
              ])
            }
            onSave={() => saveCollection('gallery', galleryDraft, 'Galeri Foto')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3 w-20">Foto</th>
                  <th className="py-2.5 px-3">Judul Kegiatan</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Lokasi</th>
                  <th className="py-2.5 px-3">Keterangan</th>
                  <th className="py-2.5 px-3">URL / Upload Foto</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {galleryDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <div className="w-16 h-16 rounded border border-slate-200 overflow-hidden bg-slate-100">
                        <SafeImage src={row.imageUrl} alt={row.title} className="w-full h-full object-cover" />
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...galleryDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setGalleryDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.date}
                        onChange={(e) => {
                          const next = [...galleryDraft];
                          next[idx] = { ...row, date: e.target.value };
                          setGalleryDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.location}
                        onChange={(e) => {
                          const next = [...galleryDraft];
                          next[idx] = { ...row, location: e.target.value };
                          setGalleryDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.description}
                        onChange={(e) => {
                          const next = [...galleryDraft];
                          next[idx] = { ...row, description: e.target.value };
                          setGalleryDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2 space-y-1.5">
                      <input
                        type="text"
                        value={row.imageUrl}
                        onChange={(e) => {
                          const next = [...galleryDraft];
                          next[idx] = { ...row, imageUrl: e.target.value };
                          setGalleryDraft(next);
                        }}
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(row.imageUrl) && (
                        <div className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama — upload ulang
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 text-[11px] font-semibold rounded cursor-pointer hover:border-[#004b8e]">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingKey === row.id ? 'Unggah...' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) {
                              const targetId = row.id;
                              uploadFile(f, targetId, (url) => {
                                setGalleryDraft((prev) =>
                                  prev.map((item) =>
                                    item.id === targetId ? { ...item, imageUrl: url } : item
                                  )
                                );
                              });
                            }
                          }}
                        />
                      </label>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setGalleryDraft(galleryDraft.filter((g) => g.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 5: GAME INTERAKTIF */}
        {activeTab === 'games' && (
          <TableShell
            title="Tabel Kumpulan Game Interaktif"
            subtitle="Unggah gambar cover game dan tempelkan URL tautan luar (Wordwall, Quizizz, Kahoot, dll.) agar langsung bisa diklik pengunjung."
            onAdd={() =>
              setGamesDraft([
                {
                  id: `game-${Date.now()}`,
                  title: 'Game Interaktif Baru',
                  category: 'Kuis Interaktif',
                  gradeLevel: 'Fase B (Kelas 3-4)',
                  coverUrl: '/src/assets/images/hero_pentas_pai_1796392448477.jpg',
                  type: 'external',
                  externalUrl: 'https://wordwall.net',
                  description: 'Deskripsi singkat permainan edukasi PAI.',
                },
                ...gamesDraft,
              ])
            }
            onSave={() => saveCollection('games', gamesDraft, 'Game Interaktif')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3 w-24">Cover</th>
                  <th className="py-2.5 px-3">Judul Game</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Kelas / Fase</th>
                  <th className="py-2.5 px-3">Upload / URL Cover</th>
                  <th className="py-2.5 px-3">URL Tautan Game</th>
                  <th className="py-2.5 px-3">Deskripsi</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {gamesDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <div className="w-20 aspect-[16/10] rounded border border-slate-200 overflow-hidden bg-slate-100">
                        <SafeImage src={row.coverUrl} alt={row.title} className="w-full h-full object-cover" fallbackLabel="Cover" />
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...gamesDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setGamesDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.category}
                        onChange={(e) => {
                          const next = [...gamesDraft];
                          next[idx] = { ...row, category: e.target.value };
                          setGamesDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.gradeLevel}
                        onChange={(e) => {
                          const next = [...gamesDraft];
                          next[idx] = { ...row, gradeLevel: e.target.value };
                          setGamesDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2 space-y-1.5">
                      <input
                        type="text"
                        value={row.coverUrl}
                        placeholder="URL gambar cover..."
                        onChange={(e) => {
                          const next = [...gamesDraft];
                          next[idx] = { ...row, coverUrl: e.target.value };
                          setGamesDraft(next);
                        }}
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(row.coverUrl) && (
                        <div className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama — upload ulang
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 text-[11px] font-semibold rounded cursor-pointer hover:border-[#004b8e]">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingKey === row.id ? 'Unggah...' : 'Upload Cover'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) {
                              const targetId = row.id;
                              uploadFile(f, targetId, (url) => {
                                setGamesDraft((prev) =>
                                  prev.map((item) =>
                                    item.id === targetId ? { ...item, coverUrl: url } : item
                                  )
                                );
                              });
                            }
                          }}
                        />
                      </label>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.externalUrl}
                        onChange={(e) => {
                          const next = [...gamesDraft];
                          next[idx] = { ...row, type: 'external', externalUrl: e.target.value };
                          setGamesDraft(next);
                        }}
                        placeholder="https://wordwall.net/..."
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.description}
                        onChange={(e) => {
                          const next = [...gamesDraft];
                          next[idx] = { ...row, description: e.target.value };
                          setGamesDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setGamesDraft(gamesDraft.filter((g) => g.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 6: MEDIA PEMBELAJARAN */}
        {activeTab === 'media' && (
          <TableShell
            title="Tabel Media Pembelajaran PAI"
            subtitle="Unggah gambar cover media agar menarik dan tempelkan URL tautan luar (YouTube, Canva, Google Slides)."
            onAdd={() =>
              setMediaDraft([
                {
                  id: `med-${Date.now()}`,
                  title: 'Media Pembelajaran Baru',
                  format: 'Slide Interaktif',
                  gradeLevel: 'Fase B (Kelas 4)',
                  elementPai: 'Akidah',
                  coverUrl: '/src/assets/images/news_kurikulum_merdeka_1796392447805.jpg',
                  url: 'https://www.canva.com',
                  description: 'Deskripsi singkat media ajar.',
                },
                ...mediaDraft,
              ])
            }
            onSave={() => saveCollection('media', mediaDraft, 'Media Pembelajaran')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3 w-24">Cover</th>
                  <th className="py-2.5 px-3">Judul Media</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3">Kelas / Fase</th>
                  <th className="py-2.5 px-3">Elemen PAI</th>
                  <th className="py-2.5 px-3">Upload / URL Cover</th>
                  <th className="py-2.5 px-3">URL Tautan Luar</th>
                  <th className="py-2.5 px-3">Deskripsi</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {mediaDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <div className="w-20 aspect-[16/10] rounded border border-slate-200 overflow-hidden bg-slate-100">
                        <SafeImage src={row.coverUrl} alt={row.title} className="w-full h-full object-cover" fallbackLabel="Cover" />
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setMediaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.format}
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, format: e.target.value as MediaItem['format'] };
                          setMediaDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Video">Video</option>
                        <option value="Slide Interaktif">Slide Interaktif</option>
                        <option value="Poster Infografis">Poster Infografis</option>
                        <option value="Audio Murottal">Audio Murottal</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.gradeLevel}
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, gradeLevel: e.target.value };
                          setMediaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.elementPai}
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, elementPai: e.target.value };
                          setMediaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2 space-y-1.5">
                      <input
                        type="text"
                        value={row.coverUrl}
                        placeholder="URL gambar cover..."
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, coverUrl: e.target.value };
                          setMediaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(row.coverUrl) && (
                        <div className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama — upload ulang
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 text-[11px] font-semibold rounded cursor-pointer hover:border-[#004b8e]">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingKey === row.id ? 'Unggah...' : 'Upload Cover'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) {
                              const targetId = row.id;
                              uploadFile(f, targetId, (url) => {
                                setMediaDraft((prev) =>
                                  prev.map((item) =>
                                    item.id === targetId ? { ...item, coverUrl: url } : item
                                  )
                                );
                              });
                            }
                          }}
                        />
                      </label>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.url}
                        placeholder="https://youtube.com/... atau https://canva.com/..."
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, url: e.target.value };
                          setMediaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.description}
                        onChange={(e) => {
                          const next = [...mediaDraft];
                          next[idx] = { ...row, description: e.target.value };
                          setMediaDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setMediaDraft(mediaDraft.filter((m) => m.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 7: RPP PEMBELAJARAN */}
        {activeTab === 'rpp' && (
          <TableShell
            title="Tabel Bank RPP & Modul Ajar"
            subtitle="Unggah cover modul ajar dan tempelkan tautan Google Drive / OneDrive / Docs RPP agar tidak memenuhi cloud."
            onAdd={() =>
              setRppDraft([
                {
                  id: `rpp-${Date.now()}`,
                  title: 'Modul Ajar PAI Baru',
                  fase: 'Fase A (Kelas 1-2)',
                  semester: 'Ganjil',
                  elementPai: 'Al-Quran Hadis',
                  author: 'Tim KKG PAI Batu',
                  coverUrl: '/src/assets/images/news_kurikulum_merdeka_1796392447805.jpg',
                  fileUrl: 'https://drive.google.com',
                  fileFormat: 'Google Drive / PDF',
                  updatedAt: 'Des 2026',
                },
                ...rppDraft,
              ])
            }
            onSave={() => saveCollection('rpp', rppDraft, 'RPP Pembelajaran')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3 w-24">Cover</th>
                  <th className="py-2.5 px-3">Judul Modul Ajar</th>
                  <th className="py-2.5 px-3">Fase</th>
                  <th className="py-2.5 px-3">Semester</th>
                  <th className="py-2.5 px-3">Elemen PAI</th>
                  <th className="py-2.5 px-3">Penyusun</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3">Upload / URL Cover</th>
                  <th className="py-2.5 px-3">URL Tautan Luar</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rppDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <div className="w-20 aspect-[16/10] rounded border border-slate-200 overflow-hidden bg-slate-100">
                        <SafeImage src={row.coverUrl} alt={row.title} className="w-full h-full object-cover" fallbackLabel="Cover" />
                      </div>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.fase}
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, fase: e.target.value as RppItem['fase'] };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Fase A (Kelas 1-2)">Fase A (Kelas 1-2)</option>
                        <option value="Fase B (Kelas 3-4)">Fase B (Kelas 3-4)</option>
                        <option value="Fase C (Kelas 5-6)">Fase C (Kelas 5-6)</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.semester}
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, semester: e.target.value as RppItem['semester'] };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Ganjil">Ganjil</option>
                        <option value="Genap">Genap</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.elementPai}
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, elementPai: e.target.value };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.author}
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, author: e.target.value };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.fileFormat}
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, fileFormat: e.target.value };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2 space-y-1.5">
                      <input
                        type="text"
                        value={row.coverUrl}
                        placeholder="URL gambar cover..."
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, coverUrl: e.target.value };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      />
                      {isLegacyLocalUpload(row.coverUrl) && (
                        <div className="text-[11px] text-amber-700 font-medium">
                          Path lokal lama — upload ulang
                        </div>
                      )}
                      <label className="inline-flex items-center gap-1 px-2 py-1 border border-slate-200 text-[11px] font-semibold rounded cursor-pointer hover:border-[#004b8e]">
                        <Upload className="w-3 h-3" />
                        <span>{uploadingKey === row.id ? 'Unggah...' : 'Upload Cover'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (f) {
                              const targetId = row.id;
                              uploadFile(f, targetId, (url) => {
                                setRppDraft((prev) =>
                                  prev.map((item) =>
                                    item.id === targetId ? { ...item, coverUrl: url } : item
                                  )
                                );
                              });
                            }
                          }}
                        />
                      </label>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.fileUrl}
                        placeholder="https://drive.google.com/..."
                        onChange={(e) => {
                          const next = [...rppDraft];
                          next[idx] = { ...row, fileUrl: e.target.value };
                          setRppDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setRppDraft(rppDraft.filter((r) => r.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 8: ARSIP DOKUMEN */}
        {activeTab === 'documents' && (
          <TableShell
            title="Tabel Arsip Dokumen Penting Guru"
            subtitle="Masukkan tautan luar Google Drive / Docs untuk SK, Pedoman Lomba, Format Administrasi, dan Surat Edaran."
            onAdd={() =>
              setDocumentsDraft([
                {
                  id: `doc-${Date.now()}`,
                  title: 'Dokumen Resmi Baru KKG PAI',
                  category: 'Surat Edaran',
                  docNumber: 'SE/KKG-PAI/BT/2026',
                  fileFormat: 'Google Drive (PDF)',
                  fileSize: 'Tautan Luar',
                  fileUrl: 'https://drive.google.com',
                  updatedAt: '04 Des 2026',
                  downloads: 0,
                },
                ...documentsDraft,
              ])
            }
            onSave={() => saveCollection('documents', documentsDraft, 'Arsip Dokumen')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Judul Dokumen</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Nomor Surat</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3">Pembaruan</th>
                  <th className="py-2.5 px-3">URL Tautan Luar</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {documentsDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...documentsDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setDocumentsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.category}
                        onChange={(e) => {
                          const next = [...documentsDraft];
                          next[idx] = { ...row, category: e.target.value as DocumentItem['category'] };
                          setDocumentsDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="SK & Legalitas">SK &amp; Legalitas</option>
                        <option value="Pedoman Lomba">Pedoman Lomba</option>
                        <option value="Administrasi Guru">Administrasi Guru</option>
                        <option value="Surat Edaran">Surat Edaran</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.docNumber}
                        onChange={(e) => {
                          const next = [...documentsDraft];
                          next[idx] = { ...row, docNumber: e.target.value };
                          setDocumentsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.fileFormat}
                        onChange={(e) => {
                          const next = [...documentsDraft];
                          next[idx] = { ...row, fileFormat: e.target.value };
                          setDocumentsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.updatedAt}
                        onChange={(e) => {
                          const next = [...documentsDraft];
                          next[idx] = { ...row, updatedAt: e.target.value };
                          setDocumentsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.fileUrl}
                        placeholder="https://drive.google.com/..."
                        onChange={(e) => {
                          const next = [...documentsDraft];
                          next[idx] = { ...row, fileUrl: e.target.value };
                          setDocumentsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setDocumentsDraft(documentsDraft.filter((d) => d.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 9: AGENDA TAHUNAN */}
        {activeTab === 'agenda' && (
          <TableShell
            title="Tabel Agenda Kegiatan Tahunan"
            subtitle="Atur kalender kegiatan tahunan KKG PAI Kota Batu beserta status pelaksanaannya."
            onAdd={() =>
              setAgendaDraft([
                {
                  id: `ag-${Date.now()}`,
                  title: 'Agenda Kegiatan Baru KKG PAI',
                  date: '20 Desember 2026',
                  month: 'Desember',
                  time: '08.00 - 12.00 WIB',
                  location: 'Kota Batu',
                  pic: 'Pengurus KKG PAI',
                  status: 'Terjadwal',
                  description: 'Keterangan singkat kegiatan tahunan.',
                },
                ...agendaDraft,
              ])
            }
            onSave={() => saveCollection('agenda', agendaDraft, 'Agenda Tahunan')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Nama Kegiatan</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Bulan</th>
                  <th className="py-2.5 px-3">Waktu</th>
                  <th className="py-2.5 px-3">Lokasi</th>
                  <th className="py-2.5 px-3">PJ</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Deskripsi</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {agendaDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, title: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.date}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, date: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.month}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, month: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.time}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, time: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.location}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, location: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.pic}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, pic: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.status}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, status: e.target.value as AgendaItem['status'] };
                          setAgendaDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Terjadwal">Terjadwal</option>
                        <option value="Berlangsung">Berlangsung</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.description}
                        onChange={(e) => {
                          const next = [...agendaDraft];
                          next[idx] = { ...row, description: e.target.value };
                          setAgendaDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => setAgendaDraft(agendaDraft.filter((a) => a.id !== row.id))}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}

        {/* TAB 10: ASPIRASI GPAI KOTA BATU */}
        {activeTab === 'aspirations' && (
          <TableShell
            title="Moderasi & Tindak Lanjut Aspirasi GPAI Kota Batu"
            subtitle="Tinjau aspirasi guru PAI yang masuk dari Kecamatan Batu, Junrejo, dan Bumiaji, ubah status, dan tulis tanggapan resmi pengurus."
            onAdd={() =>
              setAspirationsDraft([
                {
                  id: `asp-${Date.now()}`,
                  namaGuru: 'Guru PAI Kota Batu',
                  asalSekolah: 'SDN Kota Batu',
                  kecamatan: 'Batu',
                  kategori: 'Kurikulum & Modul',
                  judul: 'Usulan Program KKG PAI Baru',
                  pesan: 'Tuliskan deskripsi usulan atau masukan di sini.',
                  status: 'Diterima',
                  tanggapanAdmin: '',
                  createdAt: '07 Des 2026',
                },
                ...aspirationsDraft,
              ])
            }
            onSave={() => saveCollection('aspirations', aspirationsDraft, 'Aspirasi GPAI')}
            saving={saving}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10">#</th>
                  <th className="py-2.5 px-3">Nama Guru</th>
                  <th className="py-2.5 px-3">Asal Sekolah</th>
                  <th className="py-2.5 px-3">Kecamatan</th>
                  <th className="py-2.5 px-3">Kategori</th>
                  <th className="py-2.5 px-3">Judul Aspirasi</th>
                  <th className="py-2.5 px-3">Isi Aspirasi</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Tanggapan Pengurus</th>
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3 w-12 text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {aspirationsDraft.map((row, idx) => (
                  <tr key={row.id} className="align-top">
                    <td className="py-2.5 px-3 text-xs font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.namaGuru}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, namaGuru: e.target.value };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.asalSekolah}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, asalSekolah: e.target.value };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.kecamatan}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, kecamatan: e.target.value as AspirationKecamatan };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Batu">Batu</option>
                        <option value="Junrejo">Junrejo</option>
                        <option value="Bumiaji">Bumiaji</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.kategori}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, kategori: e.target.value as AspirationCategory };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Kurikulum & Modul">Kurikulum &amp; Modul</option>
                        <option value="Pelatihan & Kompetensi">Pelatihan &amp; Kompetensi</option>
                        <option value="Pentas PAI & Lomba">Pentas PAI &amp; Lomba</option>
                        <option value="Sarana & Digitalisasi">Sarana &amp; Digitalisasi</option>
                        <option value="Kesejahteraan & Kebijakan">Kesejahteraan &amp; Kebijakan</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.judul}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, judul: e.target.value };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.pesan}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, pesan: e.target.value };
                          setAspirationsDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={row.status}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, status: e.target.value as AspirationStatus };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      >
                        <option value="Diterima">Diterima</option>
                        <option value="Ditindaklanjuti">Ditindaklanjuti</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </td>
                    <td className="py-2 px-2">
                      <textarea
                        rows={2}
                        value={row.tanggapanAdmin}
                        placeholder="Tulis tanggapan resmi pengurus KKG PAI..."
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, tanggapanAdmin: e.target.value };
                          setAspirationsDraft(next);
                        }}
                        className={cellAreaClass}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={row.createdAt}
                        onChange={(e) => {
                          const next = [...aspirationsDraft];
                          next[idx] = { ...row, createdAt: e.target.value };
                          setAspirationsDraft(next);
                        }}
                        className={cellInputClass}
                      />
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          setAspirationsDraft(aspirationsDraft.filter((a) => a.id !== row.id))
                        }
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableShell>
        )}
      </div>

      {/* Confirm Reset Dialog */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            className="bg-white rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 text-[#f2552c]">
              <CheckCircle2 className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Kembalikan Data Firebase ke Bawaan?
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Seluruh isi tabel di Firebase Firestore (Berita, Video, Galeri, Game, Media, RPP, Arsip, Agenda, dan Pengaturan Beranda) akan dikembalikan ke contoh awal KKG PAI Kota Batu.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSeedOrReset(true)}
                className="px-4 py-2 bg-[#f2552c] hover:bg-[#d9431d] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Ya, Reset Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface TableShellProps {
  title: string;
  subtitle: string;
  onAdd: () => void;
  onSave: () => void;
  saving: boolean;
  children: React.ReactNode;
}

const TableShell: React.FC<TableShellProps> = ({
  title,
  subtitle,
  onAdd,
  onSave,
  saving,
  children,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#004b8e]">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#004b8e] hover:bg-[#003566] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Baris</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#f2552c] hover:bg-[#d9431d] disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan ke Firebase'}</span>
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
};
