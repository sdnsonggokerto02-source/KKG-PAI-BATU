import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_PORTAL_DATA } from './src/data/defaultData.ts';
import type { PortalData } from './src/types.ts';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'portal-db.json');

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Generates a valid, lightweight multi-frame animated GIF89a header banner
 * at data/uploads/header-kkg-pai.gif so .gif header support works immediately.
 */
function ensureSampleHeaderGif() {
  const targetPath = path.join(UPLOAD_DIR, 'header-kkg-pai.gif');
  if (fs.existsSync(targetPath)) return;

  const width = 320;
  const height = 100;
  const frames = 12;

  // 4-color global palette:
  // 0: #003566 (Deep Navy)
  // 1: #004b8e (Al Azhar Blue)
  // 2: #f2552c (Warm Coral Orange)
  // 3: #ffffff (Crisp White)
  const palette = Buffer.from([
    0x00, 0x35, 0x66,
    0x00, 0x4b, 0x8e,
    0xf2, 0x55, 0x2c,
    0xff, 0xff, 0xff,
  ]);

  const chunks: Buffer[] = [];
  // GIF89a Header
  chunks.push(Buffer.from('GIF89a', 'ascii'));
  // Logical Screen Descriptor (320x100, Global Color Table Flag=1, 2-bit palette -> 4 colors)
  const lsd = Buffer.alloc(7);
  lsd.writeUInt16LE(width, 0);
  lsd.writeUInt16LE(height, 2);
  lsd[4] = 0b10010001; // GCT=1, ColorRes=1, Sort=0, Size=1 (2^(1+1)=4 colors)
  lsd[5] = 0;
  lsd[6] = 0;
  chunks.push(lsd);
  chunks.push(palette);

  // Netscape 2.0 Looping Application Extension (loop forever)
  chunks.push(
    Buffer.from([
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01, 0x00, 0x00, 0x00,
    ])
  );

  // Helper: Encode uncompressed LZW blocks for 2-bit (minCodeSize = 2 -> clear=4, eoi=5)
  function encodeUncompressedGifPixels(pixels: Uint8Array): Buffer {
    const out: number[] = [];
    // Minimum LZW code size = 2 (clear code = 4, EOI = 5)
    // Wait: to guarantee zero dictionary overflow without full LZW table,
    // emit Clear Code (4) every 3 pixels, keeping codes 3-bit!
    // Actually with 3-bit codes (0..7) we can emit clear (4) + up to 2 pixel codes, wait:
    // Using minCodeSize = 3 (clear = 8, eoi = 9, 4-bit codes 0..15):
    // We can pack 2 codes per byte and emit clear(8) every 6 pixels so code width stays 4 bits!
    const minCodeSize = 3;
    const clearCode = 8;
    const eoiCode = 9;

    const subBlocks: number[] = [];
    let bitBuf = 0;
    let bitCount = 0;
    let codesSinceClear = 0;

    const pushCode = (code: number) => {
      bitBuf |= code << bitCount;
      bitCount += 4;
      while (bitCount >= 8) {
        subBlocks.push(bitBuf & 0xff);
        bitBuf >>= 8;
        bitCount -= 8;
      }
    };

    pushCode(clearCode);
    for (let i = 0; i < pixels.length; i++) {
      pushCode(pixels[i]);
      codesSinceClear++;
      if (codesSinceClear >= 5) {
        pushCode(clearCode);
        codesSinceClear = 0;
      }
    }
    pushCode(eoiCode);
    if (bitCount > 0) {
      subBlocks.push(bitBuf & 0xff);
    }

    out.push(minCodeSize);
    for (let i = 0; i < subBlocks.length; i += 255) {
      const slice = subBlocks.slice(i, i + 255);
      out.push(slice.length);
      out.push(...slice);
    }
    out.push(0x00); // Block terminator
    return Buffer.from(out);
  }

  for (let f = 0; f < frames; f++) {
    // Graphic Control Extension (delay 120ms = 12 * 10ms)
    chunks.push(Buffer.from([0x21, 0xf9, 0x04, 0x00, 12, 0x00, 0x00, 0x00]));
    // Image Descriptor
    const imgDesc = Buffer.alloc(10);
    imgDesc[0] = 0x2c;
    imgDesc.writeUInt16LE(0, 1);
    imgDesc.writeUInt16LE(0, 3);
    imgDesc.writeUInt16LE(width, 5);
    imgDesc.writeUInt16LE(height, 7);
    imgDesc[9] = 0x00;
    chunks.push(imgDesc);

    const pixels = new Uint8Array(width * height);
    const phase = (f / frames) * Math.PI * 2;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Subtle Islamic geometric wave & diagonal light sweep
        const wave = Math.sin(x * 0.045 + phase) * 10 + Math.cos(y * 0.08 - phase) * 6;
        const diag = (x + y * 1.4 - f * 26 + 320) % 320;
        let color = 0;
        if (y > 68 + wave * 0.5) {
          color = 1;
        }
        if (Math.abs(y - (68 + wave * 0.5)) < 2.2) {
          color = 2; // Accent orange wave ribbon
        }
        if (diag >= 0 && diag < 14 && y < 65) {
          color = 1;
        }
        // Decorative glowing stars on right side
        const dx = x - 265;
        const dy = y - 34;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const pulseRadius = 11 + Math.sin(phase) * 2.5;
        if (dist < pulseRadius && Math.abs(dx) + Math.abs(dy) < pulseRadius * 1.25) {
          color = dist < 4.5 ? 3 : 2;
        }
        pixels[y * width + x] = color;
      }
    }

    chunks.push(encodeUncompressedGifPixels(pixels));
  }

  // GIF Trailer
  chunks.push(Buffer.from([0x3b]));
  fs.writeFileSync(targetPath, Buffer.concat(chunks));
}

function readDb(): PortalData {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_PORTAL_DATA, null, 2), 'utf-8');
    return structuredClone(DEFAULT_PORTAL_DATA);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PortalData>;
    return {
      settings: { ...DEFAULT_PORTAL_DATA.settings, ...(parsed.settings || {}) },
      videos: parsed.videos ?? DEFAULT_PORTAL_DATA.videos,
      news: parsed.news ?? DEFAULT_PORTAL_DATA.news,
      gallery: parsed.gallery ?? DEFAULT_PORTAL_DATA.gallery,
      games: (parsed.games ?? DEFAULT_PORTAL_DATA.games).map((g) => ({
        ...g,
        coverUrl: g.coverUrl || '/src/assets/images/hero_pentas_pai_1796392448477.jpg',
      })),
      media: parsed.media ?? DEFAULT_PORTAL_DATA.media,
      rpp: parsed.rpp ?? DEFAULT_PORTAL_DATA.rpp,
      documents: parsed.documents ?? DEFAULT_PORTAL_DATA.documents,
      agenda: parsed.agenda ?? DEFAULT_PORTAL_DATA.agenda,
      aspirations: parsed.aspirations ?? DEFAULT_PORTAL_DATA.aspirations,
    };
  } catch {
    return structuredClone(DEFAULT_PORTAL_DATA);
  }
}

function writeDb(data: PortalData) {
  ensureDirectories();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

function verifyAdminPin(req: express.Request, db: PortalData): boolean {
  const pin = req.header('x-admin-pin') || '';
  return pin === db.settings.adminPin;
}

async function startServer() {
  ensureDirectories();
  ensureSampleHeaderGif();
  readDb();

  const app = express();
  app.use(express.json({ limit: '25mb' }));

  // Serve uploaded files (.gif headers, logos, photos, game covers)
  app.use('/uploads', express.static(UPLOAD_DIR));

  // Public portal payload (strip adminPin for security)
  app.get('/api/portal', (_req, res) => {
    const db = readDb();
    const { adminPin: _hiddenPin, ...publicSettings } = db.settings;
    res.json({
      ...db,
      settings: {
        ...publicSettings,
        adminPin: '',
      },
    });
  });

  // Verify admin PIN
  app.post('/api/auth/verify', (req, res) => {
    const db = readDb();
    const pin = String(req.body?.pin || '').trim();
    if (pin && pin === db.settings.adminPin) {
      res.json({ ok: true });
      return;
    }
    res.status(401).json({ ok: false, message: 'PIN Admin tidak sesuai.' });
  });

  // Update Home Settings
  app.put('/api/portal/settings', (req, res) => {
    const db = readDb();
    if (!verifyAdminPin(req, db)) {
      res.status(401).json({ message: 'Akses ditolak. PIN Admin tidak valid.' });
      return;
    }
    const incoming = req.body || {};
    db.settings = {
      ...db.settings,
      ...incoming,
      adminPin: incoming.adminPin && String(incoming.adminPin).trim().length >= 4
        ? String(incoming.adminPin).trim()
        : db.settings.adminPin,
    };
    writeDb(db);
    const { adminPin: _hiddenPin, ...publicSettings } = db.settings;
    res.json({ ...publicSettings, adminPin: '' });
  });

  // Update any collection table (videos, news, gallery, games, media, rpp, documents, agenda)
  const ALLOWED_COLLECTIONS = new Set<keyof Omit<PortalData, 'settings'>>([
    'videos',
    'news',
    'gallery',
    'games',
    'media',
    'rpp',
    'documents',
    'agenda',
  ]);

  app.put('/api/portal/collection/:key', (req, res) => {
    const db = readDb();
    if (!verifyAdminPin(req, db)) {
      res.status(401).json({ message: 'Akses ditolak. PIN Admin tidak valid.' });
      return;
    }
    const key = req.params.key as keyof Omit<PortalData, 'settings'>;
    if (!ALLOWED_COLLECTIONS.has(key)) {
      res.status(400).json({ message: 'Koleksi tabel tidak dikenal.' });
      return;
    }
    if (!Array.isArray(req.body?.items)) {
      res.status(400).json({ message: 'Format data tabel harus berupa array items.' });
      return;
    }
    (db[key] as unknown) = req.body.items;
    writeDb(db);
    res.json({ ok: true, items: db[key] });
  });

  // Reset to default seed data (admin only)
  app.post('/api/portal/reset', (req, res) => {
    const db = readDb();
    if (!verifyAdminPin(req, db)) {
      res.status(401).json({ message: 'Akses ditolak. PIN Admin tidak valid.' });
      return;
    }
    const fresh = structuredClone(DEFAULT_PORTAL_DATA);
    writeDb(fresh);
    const { adminPin: _hiddenPin, ...publicSettings } = fresh.settings;
    res.json({ ...fresh, settings: { ...publicSettings, adminPin: '' } });
  });

  // File upload endpoint for .gif header, logo, photos, and covers (requires verified Google Admin ID token)
  app.post('/api/upload', async (req, res) => {
    const authHeader = req.header('authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const db = readDb();

    let authorized = verifyAdminPin(req, db);
    if (!authorized && bearer) {
      try {
        const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
        if (fs.existsSync(cfgPath)) {
          const fbCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
          const lookupRes = await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${fbCfg.apiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken: bearer }),
            }
          );
          if (lookupRes.ok) {
            const lookupJson = (await lookupRes.json()) as {
              users?: { localId?: string; email?: string; emailVerified?: boolean }[];
            };
            const user = lookupJson.users?.[0];
            if (user?.emailVerified && user.email === 'sdn.songgokerto02@gmail.com') {
              authorized = true;
            } else if (user?.emailVerified && user.localId) {
              const adminCheck = await fetch(
                `https://firestore.googleapis.com/v1/projects/${fbCfg.projectId}/databases/${fbCfg.firestoreDatabaseId}/documents/admins/${user.localId}`,
                { headers: { Authorization: `Bearer ${bearer}` } }
              );
              if (adminCheck.ok) {
                authorized = true;
              }
            }
          }
        }
      } catch {
        authorized = false;
      }
    }

    if (!authorized) {
      res.status(401).json({ message: 'Akses ditolak. Silakan login sebagai Admin Google.' });
      return;
    }

    const { fileName, dataUrl } = req.body || {};
    if (typeof fileName !== 'string' || typeof dataUrl !== 'string') {
      res.status(400).json({ message: 'File tidak valid.' });
      return;
    }
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      res.status(400).json({ message: 'Format base64 dataUrl tidak valid.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    const ext = path.extname(fileName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
    const base = path
      .basename(fileName, path.extname(fileName))
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .slice(0, 40);
    const safeName = `${base || 'file'}-${Date.now()}${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, safeName), buffer);
    res.json({ url: `/uploads/${safeName}`, fileName: safeName, size: buffer.length });
  });

  // Lightweight external-link click tracker for Arsip Dokumen
  app.post('/api/archive/hit/:id', (req, res) => {
    const db = readDb();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ ok: false });
      return;
    }
    doc.downloads = (doc.downloads || 0) + 1;
    writeDb(db);
    res.json({ ok: true, downloads: doc.downloads });
  });

  // Self-service download handler (increments count & serves uploaded or generated syllabus/document)
  app.get('/api/download/:kind/:id', (req, res) => {
    const db = readDb();
    const { kind, id } = req.params;
    if (kind === 'document') {
      const doc = db.documents.find((d) => d.id === id);
      if (!doc) {
        res.status(404).send('Dokumen tidak ditemukan.');
        return;
      }
      doc.downloads = (doc.downloads || 0) + 1;
      writeDb(db);

      if (doc.fileUrl && doc.fileUrl.startsWith('/uploads/')) {
        const localFile = path.join(UPLOAD_DIR, path.basename(doc.fileUrl));
        if (fs.existsSync(localFile)) {
          res.download(localFile, `${doc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}${path.extname(localFile)}`);
          return;
        }
      }
      if (doc.fileUrl && /^https?:\/\//i.test(doc.fileUrl)) {
        res.redirect(doc.fileUrl);
        return;
      }

      const content = [
        '====================================================================',
        `DOKUMEN RESMI ${db.settings.siteName.toUpperCase()}`,
        '====================================================================',
        `Judul Dokumen  : ${doc.title}`,
        `Kategori       : ${doc.category}`,
        `Nomor Dokumen  : ${doc.docNumber}`,
        `Pembaruan      : ${doc.updatedAt}`,
        `Sekretariat    : ${db.settings.address}`,
        `Email / Kontak : ${db.settings.email} | ${db.settings.phone}`,
        '====================================================================',
        '',
        'Catatan: File ini merupakan dokumen template arsip KKG PAI Kota Batu.',
        'Admin dapat mengunggah file PDF/DOCX asli melalui Panel Admin -> Arsip Dokumen.',
      ].join('\n');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${doc.id}-${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt"`
      );
      res.send(content);
      return;
    }

    if (kind === 'rpp') {
      const item = db.rpp.find((r) => r.id === id);
      if (!item) {
        res.status(404).send('RPP / Modul Ajar tidak ditemukan.');
        return;
      }
      if (item.fileUrl && item.fileUrl.startsWith('/uploads/')) {
        const localFile = path.join(UPLOAD_DIR, path.basename(item.fileUrl));
        if (fs.existsSync(localFile)) {
          res.download(localFile, `${item.title.replace(/[^a-zA-Z0-9_-]/g, '_')}${path.extname(localFile)}`);
          return;
        }
      }
      if (item.fileUrl && /^https?:\/\//i.test(item.fileUrl)) {
        res.redirect(item.fileUrl);
        return;
      }

      const content = [
        '====================================================================',
        `MODUL AJAR / RPP KURIKULUM MERDEKA - ${db.settings.siteName.toUpperCase()}`,
        '====================================================================',
        `Judul Modul    : ${item.title}`,
        `Fase / Kelas   : ${item.fase}`,
        `Semester       : ${item.semester}`,
        `Elemen PAI     : ${item.elementPai}`,
        `Penyusun       : ${item.author}`,
        `Diperbarui     : ${item.updatedAt}`,
        '====================================================================',
        '',
        'A. TUJUAN PEMBELAJARAN',
        '1. Peserta didik mampu memahami konsep pokok materi sesuai Capaian Pembelajaran.',
        '2. Peserta didik mampu mengaitkan nilai-nilai Islam dengan perilaku sehari-hari.',
        '',
        'B. KEGIATAN PEMBELAJARAN INTI',
        '- Pendahuluan: Doa bersama, apersepsi, dan pemantik berbasis media digital.',
        '- Inti: Eksplorasi materi, diskusi kelompok, dan kuis Game Interaktif KKG PAI.',
        '- Penutup: Refleksi, penguatan karakter, dan asesmen formatif.',
        '',
        'C. ASESMEN & TINDAK LANJUT',
        'Penilaian sikap, keterampilan praktik ibadah, dan evaluasi pemahaman konsep.',
      ].join('\n');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${item.id}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt"`
      );
      res.send(content);
      return;
    }

    res.status(400).send('Jenis unduhan tidak valid.');
  });

  // Vite dev middleware or static dist
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KKG PAI Kota Batu server running at http://localhost:${PORT}`);
  });
}

startServer();
