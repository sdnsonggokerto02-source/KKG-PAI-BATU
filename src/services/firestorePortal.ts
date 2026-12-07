import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { DEFAULT_PORTAL_DATA } from '../data/defaultData';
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
  HomeSettings,
  MediaItem,
  NewsItem,
  PortalData,
  RppItem,
  YouTubeVideo,
} from '../types';

export type CollectionKey =
  | 'videos'
  | 'news'
  | 'gallery'
  | 'games'
  | 'media'
  | 'rpp'
  | 'documents'
  | 'agenda'
  | 'aspirations';

const sanitizeId = (id: string, fallbackPrefix: string, index: number): string => {
  const clean = String(id || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  return clean || `${fallbackPrefix}-${Date.now()}-${index}`;
};

const clip = (val: unknown, max: number, fallback = ''): string => {
  const s = typeof val === 'string' ? val : String(val ?? fallback);
  return s.slice(0, max);
};

export function sanitizeSettingsForFirestore(settings: HomeSettings) {
  const slides = (settings.heroSlides || []).slice(0, 10).map((s, i) => ({
    id: sanitizeId(s.id, 'slide', i),
    title: clip(s.title, 200),
    caption: clip(s.caption, 500),
    imageUrl: clip(s.imageUrl, 1000),
  }));

  const allowedTargets = new Set([
    'beranda',
    'game',
    'media',
    'rpp',
    'arsip',
    'agenda',
    'aspirasi',
    'admin',
  ]);

  return {
    siteName: clip(settings.siteName, 120, 'KKG PAI Kota Batu'),
    subtitle: clip(settings.subtitle, 300),
    logoUrl: clip(settings.logoUrl, 1000),
    gifHeaderUrl: clip(settings.gifHeaderUrl, 1000),
    useGifBanner: Boolean(settings.useGifBanner),
    headerBadgeText: clip(settings.headerBadgeText, 120),
    heroSlides: slides,
    ctaText: clip(settings.ctaText, 300),
    ctaButtonLabel: clip(settings.ctaButtonLabel, 80),
    ctaButtonTarget: allowedTargets.has(settings.ctaButtonTarget)
      ? settings.ctaButtonTarget
      : 'rpp',
    email: clip(settings.email, 160),
    phone: clip(settings.phone, 60),
    address: clip(settings.address, 300),
    stats: {
      teachers: Math.max(0, Math.round(Number(settings.stats?.teachers) || 0)),
      schools: Math.max(0, Math.round(Number(settings.stats?.schools) || 0)),
      resources: Math.max(0, Math.round(Number(settings.stats?.resources) || 0)),
      agendas: Math.max(0, Math.round(Number(settings.stats?.agendas) || 0)),
    },
    updatedAt: new Date().toISOString().slice(0, 80),
  };
}

function sanitizeCollectionItem(
  key: CollectionKey,
  item: Record<string, unknown>,
  index: number
): Record<string, unknown> {
  const id = sanitizeId(String(item.id || ''), key, index);
  const sortOrder = index;

  switch (key) {
    case 'videos':
      return {
        id,
        title: clip(item.title, 200),
        youtubeUrl: clip(item.youtubeUrl, 500),
        category: clip(item.category, 80),
        description: clip(item.description, 1000),
        publishedAt: clip(item.publishedAt, 60),
        sortOrder,
      };
    case 'news':
      return {
        id,
        title: clip(item.title, 240),
        date: clip(item.date, 60),
        author: clip(item.author, 120),
        category: clip(item.category, 80),
        excerpt: clip(item.excerpt, 600),
        content: clip(item.content, 10000),
        imageUrl: clip(item.imageUrl, 1000),
        sortOrder,
      };
    case 'gallery':
      return {
        id,
        title: clip(item.title, 200),
        date: clip(item.date, 60),
        location: clip(item.location, 160),
        description: clip(item.description, 600),
        imageUrl: clip(item.imageUrl, 1000),
        sortOrder,
      };
    case 'games':
      return {
        id,
        title: clip(item.title, 200),
        category: clip(item.category, 80),
        gradeLevel: clip(item.gradeLevel, 100),
        coverUrl: clip(item.coverUrl, 1000),
        type: item.type === 'internal' ? 'internal' : 'external',
        externalUrl: clip(item.externalUrl, 1000),
        description: clip(item.description, 1000),
        sortOrder,
      };
    case 'media': {
      const validFormats = new Set([
        'Video',
        'Slide Interaktif',
        'Poster Infografis',
        'Audio Murottal',
      ]);
      const fmt = String(item.format || 'Slide Interaktif');
      return {
        id,
        title: clip(item.title, 200),
        format: validFormats.has(fmt) ? fmt : 'Slide Interaktif',
        gradeLevel: clip(item.gradeLevel, 100),
        elementPai: clip(item.elementPai, 100),
        coverUrl: clip(item.coverUrl, 1000),
        url: clip(item.url, 1000),
        description: clip(item.description, 1000),
        sortOrder,
      };
    }
    case 'rpp': {
      const validFases = new Set([
        'Fase A (Kelas 1-2)',
        'Fase B (Kelas 3-4)',
        'Fase C (Kelas 5-6)',
      ]);
      const fase = String(item.fase || 'Fase A (Kelas 1-2)');
      return {
        id,
        title: clip(item.title, 240),
        fase: validFases.has(fase) ? fase : 'Fase A (Kelas 1-2)',
        semester: item.semester === 'Genap' ? 'Genap' : 'Ganjil',
        elementPai: clip(item.elementPai, 100),
        author: clip(item.author, 140),
        coverUrl: clip(item.coverUrl, 1000),
        fileUrl: clip(item.fileUrl, 1000),
        fileFormat: clip(item.fileFormat, 80),
        updatedAt: clip(item.updatedAt, 60),
        sortOrder,
      };
    }
    case 'documents': {
      const validCats = new Set([
        'SK & Legalitas',
        'Pedoman Lomba',
        'Administrasi Guru',
        'Surat Edaran',
      ]);
      const cat = String(item.category || 'Surat Edaran');
      return {
        id,
        title: clip(item.title, 240),
        category: validCats.has(cat) ? cat : 'Surat Edaran',
        docNumber: clip(item.docNumber, 120),
        fileFormat: clip(item.fileFormat, 80),
        fileSize: clip(item.fileSize, 60),
        fileUrl: clip(item.fileUrl, 1000),
        updatedAt: clip(item.updatedAt, 60),
        downloads: Math.max(0, Math.round(Number(item.downloads) || 0)),
        sortOrder,
      };
    }
    case 'agenda': {
      const validStatuses = new Set(['Terjadwal', 'Berlangsung', 'Selesai']);
      const status = String(item.status || 'Terjadwal');
      return {
        id,
        title: clip(item.title, 240),
        date: clip(item.date, 80),
        month: clip(item.month, 40),
        time: clip(item.time, 80),
        location: clip(item.location, 200),
        pic: clip(item.pic, 140),
        status: validStatuses.has(status) ? status : 'Terjadwal',
        description: clip(item.description, 1000),
        sortOrder,
      };
    }
    case 'aspirations': {
      const validKec = new Set(['Batu', 'Junrejo', 'Bumiaji']);
      const validCats = new Set([
        'Kurikulum & Modul',
        'Pelatihan & Kompetensi',
        'Pentas PAI & Lomba',
        'Sarana & Digitalisasi',
        'Kesejahteraan & Kebijakan',
      ]);
      const validStatuses = new Set(['Diterima', 'Ditindaklanjuti', 'Selesai']);

      const namaGuruRaw = clip(String(item.namaGuru || '').trim(), 120);
      const asalSekolahRaw = clip(String(item.asalSekolah || '').trim(), 160);
      const judulRaw = clip(String(item.judul || '').trim(), 200);
      const pesanRaw = clip(String(item.pesan || '').trim(), 2000);
      const createdRaw = clip(String(item.createdAt || '').trim(), 60);

      const kec = String(item.kecamatan || 'Batu');
      const cat = String(item.kategori || 'Kurikulum & Modul');
      const status = String(item.status || 'Diterima');

      return {
        id,
        namaGuru: namaGuruRaw.length >= 2 ? namaGuruRaw : 'Guru PAI',
        asalSekolah: asalSekolahRaw.length >= 2 ? asalSekolahRaw : 'SD Kota Batu',
        kecamatan: validKec.has(kec) ? kec : 'Batu',
        kategori: validCats.has(cat) ? cat : 'Kurikulum & Modul',
        judul: judulRaw.length >= 3 ? judulRaw : 'Aspirasi GPAI',
        pesan: pesanRaw.length >= 5 ? pesanRaw : 'Usulan untuk KKG PAI Kota Batu.',
        status: validStatuses.has(status) ? status : 'Diterima',
        tanggapanAdmin: clip(item.tanggapanAdmin, 1500),
        createdAt: createdRaw.length >= 1 ? createdRaw : 'Hari ini',
        sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : sortOrder,
      };
    }
  }
}

function sortByOrder<T extends { sortOrder?: number }>(list: T[]): T[] {
  return [...list].sort((a, b) => (a.sortOrder ?? 9999) - (b.sortOrder ?? 9999));
}

const PORTAL_CACHE_KEY = 'kkg_portal_cache_v1';
const PORTAL_CACHE_TTL_MS = 90 * 1000;

export function invalidatePortalCache(): void {
  try {
    sessionStorage.removeItem(PORTAL_CACHE_KEY);
  } catch {
    // ignore storage access issues
  }
}

function readCachedPortal(): { data: PortalData; isSeededInCloud: boolean } | null {
  try {
    const raw = sessionStorage.getItem(PORTAL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      ts?: number;
      isSeededInCloud?: boolean;
      data?: PortalData;
    };
    if (!parsed.ts || !parsed.data || Date.now() - parsed.ts > PORTAL_CACHE_TTL_MS) {
      return null;
    }
    return {
      data: parsed.data,
      isSeededInCloud: Boolean(parsed.isSeededInCloud),
    };
  } catch {
    return null;
  }
}

function writeCachedPortal(data: PortalData, isSeededInCloud: boolean): void {
  try {
    sessionStorage.setItem(
      PORTAL_CACHE_KEY,
      JSON.stringify({ ts: Date.now(), isSeededInCloud, data })
    );
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchPortalDataFromFirestore(
  forceRefresh = false
): Promise<{ data: PortalData; isSeededInCloud: boolean }> {
  if (!forceRefresh) {
    const cached = readCachedPortal();
    if (cached) return cached;
  }

  const keys: CollectionKey[] = [
    'videos',
    'news',
    'gallery',
    'games',
    'media',
    'rpp',
    'documents',
    'agenda',
    'aspirations',
  ];

  try {
    const settingsSnap = await getDoc(doc(db, 'portalSettings', 'main'));
    const settingsExists = settingsSnap.exists();
    const nextData: PortalData = structuredClone(DEFAULT_PORTAL_DATA);

    if (settingsExists) {
      const raw = settingsSnap.data() as Partial<HomeSettings>;
      nextData.settings = {
        ...DEFAULT_PORTAL_DATA.settings,
        ...raw,
        adminPin: '',
      };
    }

    const colSnaps = await Promise.all(
      keys.map((key) => getDocs(query(collection(db, key), limit(100))))
    );

    keys.forEach((key, index) => {
      const snap = colSnaps[index];
      if (snap.empty && !settingsExists) {
        // Keep bundled fallback until cloud is seeded
        return;
      }
      const items = sortByOrder(
        snap.docs.map((d) => d.data() as PortalData[typeof key][number] & { sortOrder?: number })
      );
      (nextData[key] as unknown) = items;
    });

    writeCachedPortal(nextData, settingsExists);
    return { data: nextData, isSeededInCloud: settingsExists };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'portalSettings/main');
  }
}

export function subscribePortalData(
  onData: (data: PortalData, isSeededInCloud: boolean) => void,
  onReady?: () => void
): Unsubscribe {
  let settingsExists = false;
  let currentData: PortalData = structuredClone(DEFAULT_PORTAL_DATA);
  let settledCount = 0;
  const totalStreams = 10;
  let readyFired = false;

  const markSettled = () => {
    settledCount++;
    if (!readyFired && settledCount >= totalStreams) {
      readyFired = true;
      onReady?.();
    }
    onData(currentData, settingsExists);
  };

  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'portalSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          settingsExists = true;
          const raw = snap.data() as Partial<HomeSettings>;
          currentData = {
            ...currentData,
            settings: {
              ...DEFAULT_PORTAL_DATA.settings,
              ...raw,
              adminPin: '',
            },
          };
        } else {
          settingsExists = false;
        }
        markSettled();
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'portalSettings/main');
      }
    )
  );

  const subscribeList = <K extends CollectionKey>(
    key: K,
    fallback: PortalData[K]
  ) => {
    unsubs.push(
      onSnapshot(
        collection(db, key),
        (snap) => {
          if (snap.empty && !settingsExists) {
            currentData = { ...currentData, [key]: fallback };
          } else {
            const items = sortByOrder(
              snap.docs.map((d) => d.data() as PortalData[K][number] & { sortOrder?: number })
            );
            currentData = { ...currentData, [key]: items };
          }
          markSettled();
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, key);
        }
      )
    );
  };

  subscribeList('videos', DEFAULT_PORTAL_DATA.videos as YouTubeVideo[]);
  subscribeList('news', DEFAULT_PORTAL_DATA.news as NewsItem[]);
  subscribeList('gallery', DEFAULT_PORTAL_DATA.gallery as GalleryItem[]);
  subscribeList('games', DEFAULT_PORTAL_DATA.games as GameItem[]);
  subscribeList('media', DEFAULT_PORTAL_DATA.media as MediaItem[]);
  subscribeList('rpp', DEFAULT_PORTAL_DATA.rpp as RppItem[]);
  subscribeList('documents', DEFAULT_PORTAL_DATA.documents as DocumentItem[]);
  subscribeList('agenda', DEFAULT_PORTAL_DATA.agenda as AgendaItem[]);
  subscribeList('aspirations', DEFAULT_PORTAL_DATA.aspirations as AspirationItem[]);

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function saveSettingsToFirestore(settings: HomeSettings): Promise<void> {
  const path = 'portalSettings/main';
  try {
    await setDoc(doc(db, 'portalSettings', 'main'), sanitizeSettingsForFirestore(settings));
    invalidatePortalCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCollectionToFirestore<K extends CollectionKey>(
  key: K,
  items: PortalData[K]
): Promise<void> {
  try {
    const existingSnap = await getDocs(collection(db, key));
    const sanitized = items.map((item, idx) =>
      sanitizeCollectionItem(key, item as unknown as Record<string, unknown>, idx)
    );
    const keepIds = new Set(sanitized.map((s) => String(s.id)));

    const batch = writeBatch(db);
    for (const existingDoc of existingSnap.docs) {
      if (!keepIds.has(existingDoc.id)) {
        batch.delete(existingDoc.ref);
      }
    }
    for (const row of sanitized) {
      batch.set(doc(db, key, String(row.id)), row);
    }
    await batch.commit();
    invalidatePortalCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, key);
  }
}

export async function seedDefaultDataToFirestore(force = false): Promise<boolean> {
  try {
    if (!force) {
      const snap = await getDoc(doc(db, 'portalSettings', 'main'));
      if (snap.exists()) return false;
    }

    await saveSettingsToFirestore(DEFAULT_PORTAL_DATA.settings);
    const keys: CollectionKey[] = [
      'videos',
      'news',
      'gallery',
      'games',
      'media',
      'rpp',
      'documents',
      'agenda',
      'aspirations',
    ];
    for (const k of keys) {
      await saveCollectionToFirestore(k, DEFAULT_PORTAL_DATA[k]);
    }
    invalidatePortalCache();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'portalSettings/main');
  }
}

export interface SubmitAspirationInput {
  namaGuru: string;
  asalSekolah: string;
  kecamatan: AspirationKecamatan;
  kategori: AspirationCategory;
  judul: string;
  pesan: string;
}

function formatAspirationDate(date: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = String(date.getDate()).padStart(2, '0');
  const month = months[date.getMonth()] || 'Des';
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export async function submitAspirationToFirestore(
  input: SubmitAspirationInput
): Promise<AspirationItem> {
  const namaGuru = clip(input.namaGuru.trim(), 120);
  const asalSekolah = clip(input.asalSekolah.trim(), 160);
  const judul = clip(input.judul.trim(), 200);
  const pesan = clip(input.pesan.trim(), 2000);

  if (namaGuru.length < 2) {
    throw new Error('Nama Guru minimal 2 karakter.');
  }
  if (asalSekolah.length < 2) {
    throw new Error('Asal Sekolah minimal 2 karakter.');
  }
  if (judul.length < 3) {
    throw new Error('Judul aspirasi minimal 3 karakter.');
  }
  if (pesan.length < 5) {
    throw new Error('Isi aspirasi minimal 5 karakter.');
  }

  const validKec: AspirationKecamatan[] = ['Batu', 'Junrejo', 'Bumiaji'];
  const validCats: AspirationCategory[] = [
    'Kurikulum & Modul',
    'Pelatihan & Kompetensi',
    'Pentas PAI & Lomba',
    'Sarana & Digitalisasi',
    'Kesejahteraan & Kebijakan',
  ];

  const id = sanitizeId(`asp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, 'asp', 0);
  const payload: AspirationItem = {
    id,
    namaGuru,
    asalSekolah,
    kecamatan: validKec.includes(input.kecamatan) ? input.kecamatan : 'Batu',
    kategori: validCats.includes(input.kategori) ? input.kategori : 'Kurikulum & Modul',
    judul,
    pesan,
    status: 'Diterima' as AspirationStatus,
    tanggapanAdmin: '',
    createdAt: formatAspirationDate(new Date()),
    sortOrder: -Date.now(),
  };

  const path = `aspirations/${id}`;
  try {
    await setDoc(doc(db, 'aspirations', id), payload);
    invalidatePortalCache();
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function incrementDocumentHitInFirestore(docId: string): Promise<void> {
  const path = `documents/${docId}`;
  try {
    const ref = doc(db, 'documents', docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, { downloads: increment(1) });
    invalidatePortalCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function checkIsAdminInFirestore(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function listAdminsInFirestore(): Promise<AdminMember[]> {
  try {
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => d.data() as AdminMember);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admins');
  }
}

export async function addAdminMemberInFirestore(uid: string, email: string): Promise<void> {
  const cleanUid = sanitizeId(uid, 'admin', 0);
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: clip(email.trim(), 160),
      role: 'admin',
      addedAt: new Date().toISOString().slice(0, 80),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeAdminMemberInFirestore(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'admins', uid));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

const portalAssetCache = new Map<string, string>();
const portalAssetPending = new Map<string, Promise<string | null>>();
const ASSET_LS_PREFIX = 'kkg_fb_asset_';

function readAssetFromLocalStorage(cleanId: string): string | null {
  try {
    return localStorage.getItem(`${ASSET_LS_PREFIX}${cleanId}`);
  } catch {
    return null;
  }
}

function writeAssetToLocalStorage(cleanId: string, dataUrl: string): void {
  try {
    localStorage.setItem(`${ASSET_LS_PREFIX}${cleanId}`, dataUrl);
  } catch {
    // Evict older cached assets if localStorage is full, then retry once
    try {
      const keys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(ASSET_LS_PREFIX)) keys.push(k);
      }
      keys.sort().slice(0, Math.ceil(keys.length / 2)).forEach((k) => {
        localStorage.removeItem(k);
      });
      localStorage.setItem(`${ASSET_LS_PREFIX}${cleanId}`, dataUrl);
    } catch {
      // ignore if still exceeding browser storage
    }
  }
}

export async function resolvePortalAssetUrl(assetId: string): Promise<string | null> {
  const cleanId = sanitizeId(assetId, 'asset', 0);
  const cached = portalAssetCache.get(cleanId);
  if (cached) return cached;

  const lsCached = readAssetFromLocalStorage(cleanId);
  if (lsCached) {
    portalAssetCache.set(cleanId, lsCached);
    return lsCached;
  }

  const existingPromise = portalAssetPending.get(cleanId);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'portalAssets', cleanId));
      if (!snap.exists()) return null;
      const dataUrl = String((snap.data() as { dataUrl?: string }).dataUrl || '');
      if (dataUrl) {
        portalAssetCache.set(cleanId, dataUrl);
        writeAssetToLocalStorage(cleanId, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      portalAssetPending.delete(cleanId);
    }
  })();

  portalAssetPending.set(cleanId, promise);
  return promise;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageForCloud(file: File): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  if (file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif')) {
    return rawUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // Keep original PNG if already compact to preserve alpha transparency
      if (file.type === 'image/png' && rawUrl.length <= 700000) {
        resolve(rawUrl);
        return;
      }

      const presets: [number, number][] = [
        [960, 0.78],
        [800, 0.68],
        [640, 0.56],
        [480, 0.48],
      ];

      let best = rawUrl;
      for (const [maxDim, quality] of presets) {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) break;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', quality);
        if (compressed.length < best.length) {
          best = compressed;
        }
        if (best.length <= 700000) {
          break;
        }
      }
      resolve(best);
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export async function uploadImageAsset(file: File): Promise<string> {
  const dataUrl = await compressImageForCloud(file);
  if (dataUrl.length > 720000) {
    throw new Error(
      'Ukuran file .GIF melebihi batas 500 KB untuk sinkronisasi cloud Firebase & Vercel. Kompres .GIF di bawah 500 KB atau tempel URL gambar.'
    );
  }

  const assetId = `asset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `portalAssets/${assetId}`;
  try {
    await setDoc(doc(db, 'portalAssets', assetId), {
      id: assetId,
      fileName: clip(file.name, 140, 'image.jpg'),
      dataUrl,
      createdAt: new Date().toISOString().slice(0, 80),
    });
    portalAssetCache.set(assetId, dataUrl);
    return `fb-asset://${assetId}`;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
