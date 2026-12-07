# Security Specification — KKG PAI Kota Batu Portal

## 1. Data Invariants
1. Seluruh koleksi konten portal (`/portalSettings`, `/videos`, `/news`, `/gallery`, `/games`, `/media`, `/rpp`, `/documents`, `/agenda`) bersifat **public read**, namun operasi **create**, **update**, dan **delete** wajib melalui verifikasi **Admin Terautentikasi** (`isAdmin()`): Super Admin (`sdn.songgokerto02@gmail.com` dengan `email_verified == true`) atau pengurus yang UID-nya terdaftar di `/admins/{uid}`.
2. Satu-satunya mutasi non-admin yang diizinkan adalah penambahan `downloads` secara atomik sebesar tepat `+1` pada `/documents/{docId}` dengan `affectedKeys().hasOnly(['downloads'])`.
3. Seluruh field ID dokumen wajib lolos regex `^[a-zA-Z0-9_\-]+$` dan panjang `<= 128` karakter.
4. Seluruh string memiliki batas `.size() <= MAX` sesuai `firebase-blueprint.json` untuk mencegah Denial of Wallet.
5. Daftar pengurus `/admins/{userId}` hanya boleh dibaca oleh pemilik UID atau admin, dan hanya dapat ditambah/diubah/dihapus oleh Super Admin terverifikasi (`sdn.songgokerto02@gmail.com`).

## 2. "Dirty Dozen" Adversarial Payloads
1. **Ghost Field / Shadow Update**: Menambahkan field liar `isVerified: true` saat `create` atau `update` pada `/news/{newsId}`. Harus ditolak oleh `keys().hasOnly(...)`.
2. **Unverified Email Spoof**: Mengirim request dengan `email == 'sdn.songgokerto02@gmail.com'` tetapi `email_verified: false`. Harus ditolak oleh `request.auth.token.email_verified == true`.
3. **ID Poisoning**: Mengirim dokumen dengan `docId` sepanjang 1.500 karakter atau mengandung karakter `/../`. Harus ditolak oleh `isValidId()`.
4. **Oversized String**: Mengirim `news.content` sepanjang > 10.000 karakter atau `game.title` > 200 karakter. Harus ditolak oleh batas `.size()`.
5. **Privilege Escalation (`/admins/{uid}`)**: Pengguna biasa mencoba membuat dokumen di `/admins/{ownUid}`. Harus ditolak oleh `isSuperAdmin()`.
6. **Downloads Tampering**: Pengunjung mencoba mengubah `downloads` menjadi `99999` atau `-1` atau mengubah `fileUrl` sekaligus di `/documents/{docId}`. Harus ditolak karena `affectedKeys().hasOnly(['downloads'])` dan `incoming().downloads == existing().downloads + 1`.
7. **Invalid Enum Status**: Mengirim `agenda.status = 'DibatalkanPaksa'` di luar enum `['Terjadwal', 'Berlangsung', 'Selesai']`. Harus ditolak.
8. **Invalid Enum Format Media**: Mengirim `media.format = 'Executable'`. Harus ditolak.
9. **Invalid Enum Fase RPP**: Mengirim `rpp.fase = 'Fase X'`. Harus ditolak.
10. **Unbounded Hero Slides Array**: Mengirim `portalSettings.heroSlides` lebih dari 10 item. Harus ditolak oleh `heroSlides.size() <= 10`.
11. **Missing Required Field**: Mengirim `game` tanpa `coverUrl` atau tanpa `externalUrl`. Harus ditolak oleh `keys().hasAll(...)`.
12. **PII / Admin List Scraping**: Pengunjung anonim mencoba melakukan `list` pada koleksi `/admins`. Harus ditolak oleh `allow list: if isAdmin()`.
