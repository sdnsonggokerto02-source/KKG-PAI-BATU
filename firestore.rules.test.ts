/**
 * Dirty Dozen Security Rule Verification Cases for KKG PAI Kota Batu.
 * Every payload below violates the Eight Pillars and MUST result in PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'delete' | 'list';
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    name: '1. Ghost Field Shadow Update on news',
    collection: 'news/news-1',
    operation: 'create',
    payload: {
      id: 'news-1',
      title: 'Berita',
      date: '2026',
      author: 'Admin',
      category: 'Umum',
      excerpt: 'Ringkasan',
      content: 'Konten',
      imageUrl: 'https://example.com/a.jpg',
      isVerified: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '2. Email Spoofing with email_verified = false',
    collection: 'games/game-1',
    operation: 'update',
    payload: { title: 'Spoofed Write' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '3. Document ID Poisoning (>128 chars or invalid chars)',
    collection: `games/${'a'.repeat(200)}`,
    operation: 'create',
    payload: { id: 'a'.repeat(200) },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '4. Oversized String Payload (> maxLength)',
    collection: 'games/game-1',
    operation: 'create',
    payload: {
      id: 'game-1',
      title: 'x'.repeat(300),
      category: 'Kuis',
      gradeLevel: 'Fase B',
      coverUrl: 'https://example.com/c.jpg',
      type: 'external',
      externalUrl: 'https://wordwall.net',
      description: 'Desc',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '5. Non-superadmin privilege escalation into /admins',
    collection: 'admins/attacker-uid',
    operation: 'create',
    payload: {
      uid: 'attacker-uid',
      email: 'attacker@example.com',
      role: 'admin',
      addedAt: '2026-12-04',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '6. Downloads counter manipulation on /documents',
    collection: 'documents/doc-1',
    operation: 'update',
    payload: { downloads: 999999, fileUrl: 'https://evil.example.com' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '7. Invalid enum status on /agenda',
    collection: 'agenda/ag-1',
    operation: 'create',
    payload: {
      id: 'ag-1',
      title: 'Rapat',
      date: '12 Des',
      month: 'Desember',
      time: '08.00',
      location: 'Batu',
      pic: 'Ketua',
      status: 'DibatalkanPaksa',
      description: 'Ket',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '8. Invalid enum format on /media',
    collection: 'media/med-1',
    operation: 'create',
    payload: {
      id: 'med-1',
      title: 'Media',
      format: 'Executable',
      gradeLevel: 'Fase A',
      elementPai: 'Akidah',
      coverUrl: 'https://example.com/c.jpg',
      url: 'https://example.com',
      description: 'Ket',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '9. Invalid enum fase on /rpp',
    collection: 'rpp/rpp-1',
    operation: 'create',
    payload: {
      id: 'rpp-1',
      title: 'Modul',
      fase: 'Fase X',
      semester: 'Ganjil',
      elementPai: 'Fikih',
      author: 'Tim',
      coverUrl: 'https://example.com/c.jpg',
      fileUrl: 'https://drive.google.com',
      fileFormat: 'PDF',
      updatedAt: 'Des 2026',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '10. Unbounded heroSlides array (> 10)',
    collection: 'portalSettings/main',
    operation: 'update',
    payload: {
      heroSlides: new Array(12).fill({
        id: 's',
        title: 't',
        caption: 'c',
        imageUrl: 'u',
      }),
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '11. Missing required coverUrl on /games',
    collection: 'games/game-missing',
    operation: 'create',
    payload: {
      id: 'game-missing',
      title: 'Game Tanpa Cover',
      category: 'Kuis',
      gradeLevel: 'Fase B',
      type: 'external',
      externalUrl: 'https://wordwall.net',
      description: 'Desc',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unauthorized list scraping on /admins',
    collection: 'admins',
    operation: 'list',
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
