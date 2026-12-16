# Audit Sistem Frontend + Alur Pembelian

Tanggal: 2026-10-24 · Repo: `web-180dc-2026` · Branch: `main` (HEAD `930f0cc`, belum ada commit dari pekerjaan ini)

Dokumen ini mencatat apa yang **dibuktikan** (source, respons API, test otomatis, observasi browser), bukan apa yang diasumsikan dari dokumentasi lama. Matriks per-fungsi ada di [`API_INTEGRATION_MATRIX.md`](./API_INTEGRATION_MATRIX.md).

## 1. Stack aktual (dikonfirmasi dari source)

| Lapisan | Fakta | Bukti |
|---|---|---|
| Backend | Laravel 13.13, PHP 8.4, Sanctum 4 (`statefulApi()` aktif), MySQL 8.4 (dev), SQLite in-memory (test) | `composer.json`, `bootstrap/app.php`, `phpunit.xml` |
| Frontend | Inertia 3 + React 19 + TypeScript 6, TanStack Query 5, Redux Toolkit (hanya `auth`), Tailwind 4, shadcn/base-ui, GSAP 3.15 | `package.json`, `resources/js/app.tsx` |
| Auth pelanggan | Email+password → **Bearer token Sanctum** (disimpan di `sessionStorage`/`localStorage`) | `AuthService`, `resources/js/lib/auth-storage.ts` |
| Auth admin | Form `/admin/login` → **sesi cookie**; panel memanggil `/api/admin/*` dengan cookie + CSRF | `AdminAuthController`, `lib/admin-api.ts` |
| Pembayaran | Gateway `manual` (transfer BCA + bukti) dan `midtrans` (Core API **Virtual Account BCA**, tanpa `payment_url`) | `ManualGateway`, `MidtransGateway` |
| OAuth | **Tidak ada** (tanpa Socialite/Passport, tanpa kolom provider) | `composer.json`, tabel `users` |

Dokumen lama menyebut `resources/js/`, Inertia, React/TS, TanStack Query: **benar**. Endpoint cart/checkout/order/payment di dokumen: **ada di route dan berfungsi** (folder `docs/API/Planned` berisi Cart/Cart Item, yang kini sudah diimplementasikan).

## 2. Baseline sebelum perubahan

| Pemeriksaan | Hasil |
|---|---|
| `php artisan test` | **119 lulus, 2 gagal** (fixture/ekspektasi usang, lihat F-15) |
| `npm run typecheck` | Bersih |
| Browser, `/store` | `GET /api/clients?per_page=12` → **500** (F-07) |
| Browser, login | `POST /api/auth/login` → **500** (F-01) |
| Browser, panel admin | Dashboard, Pesanan, Pembayaran, dan seluruh halaman CRUD **layar putih** (F-04, F-05, F-06) |

## 3. Temuan

Severity: **P0** transaksi salah/keamanan/kebocoran/crash · **P1** pembelian, checkout, payment, auth · **P2** usability/aksesibilitas/kontrak · **P3** non-kritis.
Status: **FIXED** (ada bukti) · **OPEN** (belum diperbaiki, alasan dicantumkan).

| ID | Sev | Temuan | Akar masalah | Perbaikan | Bukti | Status |
|---|---|---|---|---|---|---|
| F-01 | P0 | Login dan register selalu 500 | `AppServiceProvider.php:79` memakai `Str::lower()` tanpa `use Illuminate\Support\Str` pada limiter `auth-credential` | Tambah import | `AuthApiTest` (5 dari 6 test **gagal** pada kode lama, lulus setelah fix); browser: login → 200 | FIXED |
| F-02 | P0 | `digital_file_url` produk digital berbayar bocor ke publik (`GET /api/products*`) | `ProductResource` selalu menyertakannya | Hanya admin yang melihat; pembeli menerima `download_url` pada item pesanan **setelah** `paid`/`completed` | `DigitalProductAccessTest` (2 test gagal pada kode lama) | FIXED |
| F-03 | P0/P1 | **Tidak ada alur belanja pelanggan.** Tombol "Beli Sekarang" hanyalah `<Link href="/login">`; tidak ada halaman cart/checkout/pesanan/pembayaran; `fetchJson` tidak pernah mengirim `Authorization` | Frontend publik tidak pernah dibangun | Dibangun penuh (lihat §5) | Perjalanan browser §6 | FIXED |
| F-04 | P1 | Seluruh panel admin crash saat dibuka | `useDebouncedValue` mengembalikan **string**, tetapi 3 pemanggil mendestrukturisasi sebagai tuple (`const [search] = …`) → `undefined.trim()`. TypeScript tidak menandai karena string *iterable*. Diperkenalkan di commit `85b1feb` | 3 pemanggil memakai nilai langsung | Browser: 7 halaman admin render tanpa `pageerror` | FIXED |
| F-05 | P1 | Halaman admin Pesanan dan Pembayaran tidak pernah berfungsi | Service mengharapkan `{items, meta}`, sedangkan `adminRequest` membuang `meta` dan hanya mengembalikan `data` | `getAdminList()` yang mempertahankan `meta` | Browser: daftar tampil, termasuk pembayaran E2E | FIXED |
| F-06 | P1 | Dashboard admin crash pada **cache hit** | Ringkasan di-*cache* berisi Eloquent Collection; `cache.serializable_classes=false` mengembalikannya sebagai `__PHP_Incomplete_Class`. Test memakai driver `array` yang tak men-serialize sehingga tak pernah terdeteksi | Normalisasi ke array murni sebelum di-cache | `AdminDashboardCacheTest` (gagal pada kode lama); browser 5/5 muat ulang → tanpa error | FIXED |
| F-07 | P1 | `GET /api/clients` → 500 (landing dan toko) | `ClientRepository` memfilter kolom `is_active` yang tidak ada di migrasi/model/resource | Hapus filter dan parameter `$includeAll` yang tak bermakna | `ClientApiTest` (baru, 3 test); semua endpoint publik 200 | FIXED |
| F-08 | P1 | Metode pembayaran ditawarkan padahal tak bisa dipakai (rekening manual kosong → 503 dan baris payment `failed`) | `GET /api/payment-methods` hanya memfilter `is_active` | `isAvailable()` pada kontrak gateway; daftar publik hanya memuat gateway yang terkonfigurasi | `PaymentMethodApiTest` (+3); browser: hanya `manual_bca` muncul | FIXED |
| F-09 | P2 | Idempotensi checkout tidak berlaku bila dikirim di body | Kontrak backend memakai **header** `Idempotency-Key`; `StoreOrderRequest::prepareForValidation` menimpa field body dengan nilai header | Klien mengirim header | Terdeteksi dari `idempotency_key = NULL` di DB; test backend yang sudah ada mengunci kontrak header | FIXED |
| F-10 | P2 | Salinan menjanjikan "QRIS" dan "file dikirim ke email" | Backend hanya mendukung transfer BCA manual dan VA BCA; tidak ada pengiriman email | Salinan diganti sesuai kemampuan nyata | `contants/public/store.ts` | FIXED |
| F-11 | P2 | Tautan `/about`, `/contact`, `/privacy-policy`, `/terms` → 404 | Halamannya tidak pernah dibuat | `/about` dan `/services` kini halaman nyata (lihat §10); CTA landing yang menuju `/contact` diganti | `curl`: keempatnya 404 sebelum fix | **OPEN** sebagian: Contact, Privacy, Terms butuh konten dari owner (tidak saya karang) |
| F-12 | P2 | Produk stok habis tampil tanpa penanda | `ProductCard` tidak membaca `stock` | Badge "Habis" + gambar diredam | Browser: badge ada pada Sticker Pack | FIXED |
| F-13 | P2 | Identitas tertukar: token pelanggan + sesi admin di browser sama → API bertindak sebagai **admin** | `statefulApi()` mengutamakan sesi cookie atas Bearer | Middleware `UseTokenAuthWhenBearerPresent`: request ber-Bearer dianggap token-only | Browser: sebelum `admin@180dc.com`, sesudah `user@180dc.com`; Bearer palsu → 401; panel admin berbasis cookie tetap 200; `AuthApiTest` +2 | FIXED |
| F-14 | P2 | Upload media memakai ImageKit | Permintaan: ganti ke UploadThing | `UploadThingMediaService` (presigned ingest URL, HMAC-SHA256) | `UploadThingMediaServiceTest` (6) + upload live ke `*.ufs.sh` (200, lalu dihapus) | FIXED |
| F-15 | P3 | 2 test backend gagal di baseline | Fixture `Payment` tanpa `expired_at`; ekspektasi 422 padahal semua transisi status memakai 409 | Perbaiki fixture dan ekspektasi (asersi tidak dilemahkan) | Suite hijau | FIXED |
| F-16 | P3 | `UserSeeder` membuat admin dengan password `password` | Seeder tanpa pengaman lingkungan | Menolak berjalan di production | `SeederSafetyTest` | FIXED |
| F-17 | P2 | Bukti transfer (data pribadi) berupa URL publik (UploadThing ACL bawaan) | Perilaku default; tanpa tanda tangan | Belum diubah: butuh keputusan owner (ACL privat + URL bertanda tangan) | Smoke test: URL file terbuka tanpa kredensial | **OPEN** |
| F-18 | P3 | Dependensi rentan | Composer: **28 advisory di 6 paket** (1 critical, 10 high); npm: **53** (4 critical, 16 high, 33 moderate) | Belum dikerjakan (perlu kompatibilitas Laravel 13 / lockfile) | `composer audit`, `npm audit` | **OPEN** |
| F-19 | P3 | Pesan error backend berbahasa Inggris ("Only 3 available.", "Payment gateway error.") di UI berbahasa Indonesia | Pesan dari backend ditampilkan apa adanya | Belum diubah | Browser | **OPEN** |
| F-20 | P3 | Tidak ada test frontend | Tidak ada runner unit/E2E di repo; F-04/F-05 lolos tipe dan CI | Belum ditambah (library baru perlu persetujuan) | `package.json` | **OPEN** |
| F-21 | P3 | Chunk `vendor` 1,14 MB (364 KB gzip) dimuat di **setiap** halaman publik | Entri mengimpor `vendor` secara statis, dan `vendor` memuat `recharts` (670 KB src), `tiptap`+`prosemirror` (~800 KB), `zod`, Redux; semuanya admin-only kecuali Redux. Lalu setelah dipisah, Rolldown menelan dependensi bersama (Redux, `clsx`) ke chunk admin (`includeDependenciesRecursively` bawaan `true`), sehingga `charts`/`editor` tetap ikut ke halaman publik | `codeSplitting.groups` per pemakai, grup admin-only dengan `includeDependenciesRecursively: false`, grup `utils`/`state` berprioritas lebih tinggi (`vite.config.js`) | Static JS gzip per halaman (konfigurasi lama vs baru, kode sumber sama): About 512→**275** KB, Services 508→**271**, Store 500→**263**, Home 511→275, Login 495→288, Admin 493→299. `charts` (91 KB) kini hanya di admin; `editor` tidak ada di graf statis mana pun. Build produksi dijalankan di browser (About, Services): tanpa error konsol | **FIXED** (lihat §14) |
| F-22 | P1 | `GET /api/services/{slug}` menampilkan layanan **nonaktif** ke publik | `findBySlug` tidak memfilter `is_active` (daftar publik memfilternya) | Detail hanya untuk layanan aktif; admin tetap bisa melihat semua | `ServiceApiTest` (gagal pada kode lama) | FIXED |
| F-23 | P2 | Filter `is_featured`/`is_active` pada `GET /api/services` diabaikan; `per_page` tanpa batas | Controller meneruskan filter, repository tidak menerapkannya | Filter diterapkan, `per_page` dibatasi 1–100 | `ServiceApiTest`; Home membutuhkan filter unggulan | FIXED |
| F-24 | P2 | Home memakai data cadangan yang ditulis di kode (nama klien merek nyata, produk, artikel) bila API kosong | Sisa implementasi awal | Semua section Home dibaca dari API dengan state loading/kosong/galat; konstanta cadangan dihapus | `constants/public/landing.ts` hanya berisi teks; Browser: Home memanggil 6 endpoint | FIXED |
| F-25 | P2 | Panel admin: tabel **tidak menyegarkan setelah tambah/ubah** (baru berubah setelah reload); hanya hapus yang menyegarkan | `ResourceForm` memanggil `resourceService.create/update` langsung dan `onSaved` hanya menampilkan toast, jadi tidak ada invalidasi cache (berlaku untuk semua resource, bukan hanya yang baru) | `AdminCrudPage.handleSaved` meng-invalidate `['admin','resource',key]` dan cache dropdown relasi endpoint itu | Browser: sebelum perbaikan `PATCH` tanpa `GET` susulan (juga di `service-categories`); sesudahnya `PATCH→GET`, `POST→GET` dan baris berubah. Tanpa test otomatis (F-20) | FIXED |
| F-26 | P2 | `/admin/team-levels` → **404** | `AdminPageController::RESOURCES` adalah allowlist kedua di luar `whereIn` pada route; hanya route yang saya perbarui | `team-levels` ditambahkan ke allowlist | `TeamHierarchyApiTest::test_admin_page_for_team_levels…` (gagal tanpa perbaikan: 404 ≠ 200). Ditemukan saat verifikasi fitur baru | FIXED |
| F-27 | P2 | 500 sporadis pada API publik: `Deadlock found … insert ignore into cache` (`/api/articles`) | Middleware `throttle` memakai store cache `database`; hit pertama yang serentak pada MySQL bisa deadlock. Stack: `ThrottleRequests → RateLimiter::hit → DatabaseStore::add → insertOrIgnore`; 4 kejadian di `laravel.log` | Opsi `CACHE_LIMITER_STORE` (`config/cache.php` → `cache.limiter`) ditambahkan, **tidak diaktifkan** secara default. Percobaan `file` **dibatalkan**: file cache buatan root (perintah `artisan`/test dari `docker exec`) tidak bisa dibuka proses web → `Permission denied` → `POST /api/auth/login` 500 | Tidak bisa direproduksi (burst 40 paralel × 8 putaran, semuanya 200), jadi hanya log yang menjadi bukti; test memakai `CACHE_LIMITER_STORE=array` agar terisolasi | **OPEN** (rekomendasi: Redis di production) |
| F-28 | P3 | `/about` overflow horizontal 13 px di 390 px | Daftar event `<ul class="grid gap-4">` tanpa `grid-cols-1`: kolom implisit melebar mengikuti konten kartu | `grid-cols-1 lg:grid-cols-2` | Browser: 10 halaman publik, overflow 0 di 390 px | FIXED |

## 4. Keamanan dan transaksi (ringkas)

Terbukti benar, tidak diubah: harga dan total dihitung server dari DB (frontend hanya menampilkan); stok dikunci `lockForUpdate` saat checkout dan diverifikasi ulang saat settlement; snapshot nama/harga pada `order_items`; status `paid` hanya lewat webhook bertanda tangan (`hash_equals`, jumlah dicocokkan) atau konfirmasi admin; frontend tidak pernah menetapkan `paid`; webhook idempoten.

Otorisasi diuji dengan login pelanggan sungguhan: 13 dari 13 batas sesuai harapan (403 di endpoint admin, 404 untuk order/payment orang lain, 401 tanpa token atau setelah logout).

Catatan: stok baru berkurang saat pembayaran terkonfirmasi (bukan saat order dibuat), jadi dua pembeli dapat membuat order untuk stok terakhir; pembayaran yang kedua ditolak saat settlement (`409 Insufficient stock`). Ini desain backend yang sudah ada; UI menampilkan error servernya apa adanya.

## 5. Yang dibangun

- **Klien API pelanggan** (`lib/customer-api.ts`): Bearer + CSRF, penanganan 401 (bersihkan sesi + arahkan ke login membawa `redirect`), 419, 429, galat jaringan; `safeRedirectPath` menolak open redirect.
- **Halaman**: `/cart`, `/checkout`, `/orders`, `/orders/{id}` (Inertia), lengkap dengan state loading, kosong, galat, dan sukses.
- **Pembayaran**: pemilih metode dari server, instruksi manual (salin nomor rekening), unggah bukti (validasi jenis/ukuran, pratinjau, sekali), Virtual Account, polling status (5 dtk selama 2 menit lalu 30 dtk, berhenti di status terminal, tidak jalan saat tab tersembunyi), batalkan pembayaran/pesanan dengan konfirmasi.
- **Header**: badge keranjang, menu akun, logout (mencabut token di server), validasi sesi saat dimuat.
- **Niat beli tamu**: tamu menekan beli → login → pembelian dilanjutkan otomatis.
- **Catatan implementasi**: memulai `mutate()` di efek saat-mount di bawah React StrictMode membuat TanStack Query melepas observer (`isPending` terkunci); diatasi dengan menunda ke setelah siklus remount dan membatalkannya di cleanup. Ditemukan lewat browser, bukan lewat tipe.

## 6. Verifikasi browser (Playwright MCP, `localhost:8080`, uang tidak pernah dipakai)

Desktop 1440×900 dan mobile 390×844.

| Perjalanan | Hasil |
|---|---|
| Tamu → tambah ke keranjang → diarahkan `/login?redirect=…` | ✅ |
| Login → kembali ke produk → item **otomatis** ditambahkan (`POST /cart/items` 201) | ✅ |
| Ubah jumlah di keranjang (3→4), total dihitung server (Rp 340.000) | ✅ |
| Batas stok: stepper berhenti di stok; menambah melebihi stok → 409, pesan tampil | ✅ |
| Checkout: validasi (nama kosong ditolak); **klik ganda → 1 order**; total server Rp 1.090.000; keranjang dikosongkan | ✅ |
| Bayar manual: instruksi + salin; file `.txt` ditolak di klien; unggah PNG → UploadThing (`*.ufs.sh`); status "menunggu verifikasi" | ✅ |
| Admin konfirmasi → halaman pelanggan berubah sendiri ke "Pembayaran diterima"; stok 25→21 dan 3→0; polling berhenti | ✅ |
| Batalkan pembayaran → pemilih metode kembali ("Dibatalkan"); batalkan pesanan → "Pesanan dibatalkan" | ✅ |
| Logout mencabut token; token lama → 401 | ✅ |
| 10 rute publik di 390 px: tanpa overflow horizontal, tanpa error konsol, tanpa API gagal | ✅ |
| 7 halaman admin (dashboard ×2 cache miss/hit, pesanan, pembayaran, produk, artikel, metode pembayaran) | ✅ tanpa `pageerror` |
| `prefers-reduced-motion`: statistik langsung bernilai akhir, tidak ada animasi | ✅ |

Bukti visual: [`screenshots/`](./screenshots/).

**Belum terverifikasi di browser (jangan dianggap lolos):** pembayaran Midtrans VA (tidak ada server key sandbox; hanya diuji test backend + webhook), status `failed`/`expired` di UI pelanggan (hanya `failed` terlihat di admin), progres unggahan (tidak diimplementasikan: `fetch` tidak menyediakannya), checkout dan form pembayaran di viewport mobile (hanya cek overflow dan satu screenshot), aksesibilitas pembaca layar sungguhan.

## 7. Desain, GSAP, dan Three.js

**Identitas dipertahankan**: palet hijau/biru, Poppins, hero, kartu produk, tombol, dan navigasi tidak diubah; halaman baru memakai komponen dan token yang ada.

**Referensi `180dcugm.com` dan `180dcits.com`**: yang bisa saya ambil hanya *struktur* (teks halaman), bukan token visual. Palet, font, dan spasi tidak terbaca dan saya tidak membuka situs itu di browser. Pola yang dipinjam: pasangan CTA terisi + outline pada produk, penanda status pada kartu (badge "Habis"), dan counter statistik yang menghitung naik.

**GSAP (selektif)**: stagger daftar produk/pesanan, count-up statistik landing, lonjakan badge keranjang, efek tekan tombol. Hanya `opacity`/`transform`; `clearProps` melepas style; `gsap.context`/cleanup; mati pada reduced motion; tidak menghalangi klik.

**Three.js: sengaja tidak ditambahkan.** Hero memakai bidang warna datar dengan ornamen 2D (`ShardCluster`) dan kedua situs referensi juga memakai ornamen datar. Kanvas WebGL menambah beban bundle dan GPU, kerumitan fallback dan reduced-motion, tanpa nilai bagi alur pembelian yang menjadi prioritas.

## 8. Cara mengulang

```bash
docker compose up -d --build
docker compose exec app php artisan db:seed                          # akun + metode pembayaran
docker compose exec app php artisan db:seed --class=DemoContentSeeder  # data demo lengkap (produk, layanan, tim, klien, event, artikel, pesanan; ditolak di production)
docker compose exec app php artisan test                             # 178 test
docker compose exec node npm run typecheck && docker compose exec node npm run build
```

Akun demo (hanya lokal): `user@180dc.com`, `admin@180dc.com`, password `password`. Isi `MANUAL_BANK_*` dan `UPLOADTHING_TOKEN` di `.env`; tanpa rekening manual, metode manual **tidak ditawarkan**.

## 9. Redesain landing, header, dan Three.js (2026-10-24)

**Palet tidak diubah.** Semua warna memakai token yang sudah ada (`--primary`, `--foreground`, abu `--muted-foreground`, putih). Dari kedua situs referensi hanya *gaya* yang diambil. Token mereka terbaca langsung di browser tetapi **tidak dipakai**: UGM (`#202020`, hijau `#77BA47`, Avenir Black, tombol radius 10 px) dan ITS (`#09090B`, hijau neon `#3CF167`, Geist, tombol pil).

| Gaya dipinjam | Dari | Penerapan |
|---|---|---|
| Eyebrow monospace kecil dengan titik berdenyut, judul dengan satu kata beraksen, tautan "View all →" di kanan judul | ITS | `SectionHeader`, pill eyebrow hero |
| Kartu 16 px bergaris tipis, ubin statistik bergaya bento, CTA pil | ITS | Statistik, Services, Toolkit, Partners |
| Hero berlapis foto + tekstur titik, kata kunci beraksen di judul, kartu kaca di kanan, marquee klien | UGM | Hero, Partners |
| Ornamen bergaya stiker (cincin, bintang, badge melengkung, tag miring), garis hijau 3 px di atas footer | UGM | `Ornaments.tsx`, footer |

**Border beranimasi** (`.ab`, di `app.css`): hairline statis + sorot `conic-gradient` yang berputar lewat `@property --ab-angle`. Varian: selalu aktif, saat hover/fokus (`ab--hover`, animasi dijeda saat tidak aktif), dipicu hover induk (`ab--group`), serta untuk latar hijau (`ab--on-primary`). Terukur: sudut berputar (132° → 5° dalam 700 ms), varian hover berpindah `paused/opacity 0` → `running/opacity 1`, 7 border selalu-aktif tetap 58 FPS. Reduced motion: sorot mati, hairline tetap. Catatan teknis: kelas kustom `text-glow` ditabrak `tailwind-merge` (dianggap warna teks, sehingga `text-primary` terbuang); diganti `glow-text`.

**Header dinamis**: di atas = bar penuh; setelah scroll (ambang 48 px masuk, 8 px keluar) = pil melayang 66 rem dengan blur, bayangan, dan border beranimasi; garis progres scroll di dasarnya. Lebar beranimasi mulus (terukur `1425 → 1229 → 1084 → 1060 → 1056` px) dan kembali penuh di atas. Tinggi total tetap sehingga konten tidak melompat (selisih 1 px). Strip pengumuman dipindah keluar header sticky agar ikut tergulir. Mobile: pil 351 px dengan margin 12 px.

**Three.js (bola dunia "180°")**: titik dan jaring kawat, tiga pita spiral (gema logo), dua cincin orbit dengan satelit; berputar pelan, parallax pointer, dan **berputar tepat 180° mengikuti scroll**. Warna dibaca dari token CSS (`oklch` → RGB lewat kanvas). Batasan yang dipenuhi: dimuat malas setelah idle (chunk `three` 548 KB / 137 KB gzip, **tidak** terjangkau lewat impor statis dari entri, terverifikasi dari manifest), pixel ratio ≤ 1,5, `powerPreference: low-power`, render berhenti saat kanvas di luar layar atau tab tersembunyi, `ResizeObserver`, dispose geometri/material/renderer + `forceContextLoss`, kanvas `pointer-events: none`, **tidak dibuat** pada layar < 768 px, mode hemat data, atau reduced motion (terverifikasi: kanvas tak terinisialisasi), dan bila WebGL gagal ornamen 2D menjadi cadangan.

## 10. About dan Services (semua data dari API)

| Halaman | Endpoint | Catatan |
|---|---|---|
| `/services` | `GET /api/service-categories`, `GET /api/services?category_id&search&per_page=24`, `GET /api/services?per_page=100` | Daftar yang tampil difilter **server** (kategori, pencarian); permintaan `per_page=100` hanya untuk hitungan per kategori dan ringkasan hero. Lihat §12 |
| `/services/{slug}` | `GET /api/services/{slug}`, `GET /api/services?category_id` | Deskripsi disanitasi (DOMPurify), layanan terkait; CTA hanya ke halaman yang ada |
| `/about` | `GET /api/team-members?per_page=100`, `/api/services?is_featured=true&per_page=3`, `/api/clients?per_page=12`, `/api/events?per_page=12`, plus `meta.total` dari services/clients/team-members/events (`per_page=1`) | Hampir semua seksi memakai ulang komponen Home. Event dipisah mendatang/lalu di klien. Lihat §12 |
| Home | `/api/services?is_featured`, `/api/products`, `/api/articles`, `/api/clients`, `/api/team-members`, `/api/events` | Angka statistik = `meta.total` masing-masing endpoint, bukan klaim manual |

**Riset konten dan batasannya.** LinkedIn dan Instagram 180DC UNAIR **tidak diakses**: keduanya menuntut login dan saya tidak menembusnya; pencarian publik juga tidak mengembalikan isinya. Satu-satunya sumber yang dibaca: UNAIR News, *"180DC UNAIR, Wadahi Bakat Minat Mahasiswa di Bidang Konsultan"*. Dari sana diambil dan diberi atribusi di UI: misi (membantu UMKM, wadah mahasiswa konsultasi, jembatan ke dunia profesional), mekanisme *train → deliver → learn*, moto *lead integrity, conquer complexity*, angka jaringan 175+ cabang / 35+ negara / 7.800+ proyek / 60.000+ pemimpin (dilaporkan artikel, bukan data internal cabang), dan susunan **tim pendiri** (nama dan peran seperti diberitakan).

**Data seed** (`php artisan db:seed --class=DemoContentSeeder`, idempoten, ditolak di production; produk lewat `--class=DemoStoreSeeder`): 8 layanan / 4 kategori, 12 anggota tim dalam 4 level (lihat §11), 8 klien, 5 event / 3 kategori, 6 artikel + 4 komentar, 14 produk bergambar (13 aktif + 1 nonaktif), 5 pesanan contoh. Aset di `public/seed/` (gambar dibuat sendiri; avatar tim berupa SVG inisial).

**Terbuka:** tautan sosial footer masih `#`; `/contact`, `/privacy-policy`, `/terms` belum ada.

## 11. Carousel Toolkit, hierarki tim, komentar artikel, dan marquee (2026-10-24)

**Toolkit & Digital Assets.** Backend: `GET /api/products?per_page=12&page=1` mengembalikan satu halaman beserta `meta` (`per_page` dibatasi 1–100). **Tanpa `per_page` perilaku lama tetap** (seluruh daftar tanpa `meta`, dipakai halaman Store). Urutan dibuat stabil (`latest`, lalu `id`) agar halaman tidak menduplikasi atau melewatkan produk ber-timestamp sama. Frontend `ProductCarousel`: 4 kartu per slide di ≥1024 px, 2 di ≥640 px, 1 di bawahnya, dan slide bergeser sebanyak kartu yang terlihat; GSAP menggeser trek dan memunculkan kartu bertahap; autoplay 5,5 dtk berhenti saat hover, fokus keyboard, di luar layar, tab tersembunyi, atau dijeda pengguna; `prefers-reduced-motion` = tanpa autoplay dan tanpa animasi; tombol prev/next, titik (penghitung "n / total" bila slide >6, supaya muat di ponsel), drag/swipe, `role="region" aria-roledescription="carousel"`, slide di luar tampilan `inert`.

| Pemeriksaan browser | Hasil |
|---|---|
| Satu request `per_page=12` → 12 produk | ✅ 3 slide × 4 (desktop), 6 × 2 (768 px), 12 × 1 (390 px) |
| Next/prev, wrap-around, autoplay maju sendiri | ✅ |
| Hover menahan autoplay (7 dtk), tombol jeda menahan (7 dtk), autoplay lanjut setelah klik mouse | ✅ |
| Drag 150 px kiri/kanan mengganti slide tanpa navigasi; drag 30 px kembali; klik kartu membuka `/store/{slug}` | ✅ |
| `prefers-reduced-motion`: 7 dtk tanpa pergantian, tombol jeda tidak ada, next tetap berfungsi | ✅ |
| Overflow horizontal di 390 px | ✅ 0 |

Cacat yang ditemukan **pada fitur ini sendiri** saat verifikasi dan sudah diperbaiki: (1) autoplay terkunci setelah klik mouse karena fokus mouse dihitung sebagai fokus keyboard → memakai `:focus-visible`; (2) irisan 8 px slide berikutnya menyembul di tepi kanan → padding dipindah ke dalam slide; (3) drag mouse tidak bekerja karena drag native `<a>`/`<img>` membatalkan pointer events → `dragstart` dicegah; (4) 12 titik terlalu sesak di ponsel → penghitung.

**Hierarki tim.** Tabel baru `team_levels` (`name`, `slug` unik, `rank`; 1 = teratas) dan kolom `team_members.level_id` (FK nullable, `nullOnDelete`), `position`, `department`, `sort_order`. `GET /api/team-levels` publik (urut pangkat + `members_count` aktif); `POST/PATCH/DELETE` khusus admin. `GET /api/team-members` memuat `level{id,name,slug,rank}`, `position`, `department`, `sort_order`, filter `level_id`/`level_slug`/`department`, dengan urutan bawaan pangkat level → `sort_order` → nama (tanpa level di akhir). Menghapus level **tidak** menghapus anggota. Admin: menu "Jenjang Tim" dan form Tim dengan dropdown level, jabatan, departemen, urutan (terverifikasi: tambah, ubah, hapus level lewat UI; dropdown terisi dari API). UI `/about` mengelompokkan menurut level dari data, jadi level baru dari admin muncul otomatis, level kosong tersembunyi, anggota tanpa level di kelompok terakhir: level 1 kartu besar, level 2 sedang, level tengah grid, level terakhir kartu ringkas; judul level hanya H3 tanpa badge.

- **Catatan jujur:** About memanggil `GET /api/team-members?per_page=100` dan membaca `level` yang ikut dalam respons; ia **tidak** memanggil `/api/team-levels` (dipakai dropdown admin dan konsumen lain).
- **Data seed:** 4 level; 8 pendiri dengan jabatan dari UNAIR News (**perlu diverifikasi owner**); 4 staf berlabel "Staff Contoh" yang **bukan orang nyata**. Ganti lewat panel admin sebelum dipakai publik.

**Komentar artikel.** Browser: tamu melihat daftar dari API tanpa editor; login → kirim (`POST` 201) → balas (201) → edit (`PATCH` 200, terisi awal) → hapus balasan (`DELETE` 200) → hapus induk (200, balasan ikut terhapus); komentar milik pengguna lain hanya menampilkan "Balas". Aturan backend (batas 20.000 karakter, balasan hanya ke komentar induk artikel yang sama, edit/hapus hanya pemilik atau admin, moderasi khusus admin, artikel tak terbit → 404) dicakup `ArticleCommentApiTest` (7).

**Marquee Partners.** Setelah perbaikan `rowCount`: 2 baris bergerak berlawanan arah (−142 px dan +141 px per 1,5 dtk), melambat saat hover (−16 px), **0** peringatan GSAP (sebelumnya 1.106 "target not found"). Penguat kecepatan saat scroll tidak diukur secara terpisah.

Bukti visual: `screenshots/28-toolkit-carousel.jpg`, `29-toolkit-carousel-mobile.jpg`, `30-team-hierarchy.jpg`, `31-admin-team-levels.jpg`.

**Test:** 178 lulus (naik dari 159: komentar 7, paginasi produk 4, hierarki tim 8). Typecheck bersih, build produksi berhasil, Pint bersih untuk file yang disentuh.

## 12. Redesain Services dan About (2026-10-24)

**Palet tidak diubah** (hanya token `--primary`, `--foreground`, abu, putih) dan **tidak ada label/badge**: setiap seksi hanya H1/H2 (H3 untuk judul kartu). Angka pada tab dan kartu adalah data, bukan badge. Halaman Articles/Store masih memakai `PageHero` lama.

**Blok bersama baru**

| Blok | Isi | Catatan |
|---|---|---|
| `ImmersiveHero` | Hero selapis hero Home: tekstur titik, orb cahaya, ornamen, grain, parallax saat scroll (GSAP `scrub`), slot kanan untuk kartu kaca atau Three.js | Parallax dan reveal dilewati pada reduced motion |
| `GlowCard` + `usePointerGlow` + `.glow-layer` | Border beranimasi + sorot radial yang mengikuti pointer | Hanya `(hover: hover) and (pointer: fine)` dan tanpa reduced motion; lapisan CSS disembunyikan selain itu |
| `ProcessSteps` (diganti) | Timeline: garis penghubung terisi mengikuti scroll (`scrub`), nomor langkah menyala saat tercapai | Reduced motion: semua langkah langsung aktif |
| `PageCta` | Panel CTA hijau; `LandingCta` Home kini membungkusnya | Menghapus duplikasi markup |
| `StatValue` | Mendukung pemisah ribuan ("7,800+", "60,000+") | Sebelumnya `7,800+` akan dihitung salah (7 lalu ",800+") |

**Services** (`/services`, `/services/{slug}`): hero dengan kartu kaca (total layanan dan pintasan per kategori; angka dari API; memilih kategori memfilter dan menggulir ke daftar); tab kategori berbentuk pil dengan indikator yang bergeser (GSAP) dan hitungan per kategori (kategori tanpa layanan aktif disembunyikan); pencarian dengan tombol hapus; kartu layanan dengan sorot pointer; **layanan unggulan tampil besar** hanya pada tampilan penuh tanpa filter (≥4 layanan); seksi "Who We Support" (empat sasaran sebagaimana deskripsi resmi, tanpa klaim baru); timeline proses; CTA. Halaman detail memakai hero imersif, artikel dengan konten kaya, kartu samping `GlowCard`, layanan terkait, dan CTA.

**About** (`/about`): hero dengan **Three.js globe** (maknanya: jaringan global 180DC) berlapis siluet gedung UNAIR; pita statistik hidup (komponen Home yang sama); "Who We Are" dengan foto berbingkai border beranimasi dan panel **jaringan 180DC** berpenghitung; misi sebagai bento bernomor dengan sorot pointer; timeline "How We Work"; hierarki tim baru; layanan unggulan, marquee mitra, dan CTA dari komponen Home; agenda event bergaya timeline (kolom judul menempel di desktop, "Past events" dapat dibuka). Hierarki tim: dua level teratas berupa kartu horizontal (foto besar di kiri), level tengah grid portrait, level terbawah kartu ringkas, garis penghubung tergambar saat tampil.

| Pemeriksaan (Playwright, `localhost:8080`) | Hasil |
|---|---|
| Services: pilih kategori dari hero → menggulir ke daftar, tab terpilih, 1 request `category_id`, 2 kartu | ✅ |
| Indikator tab menempel tepat pada tab terpilih (offset dan lebar sama) | ✅ |
| Pencarian → request `search=market`; layanan unggulan disembunyikan saat difilter; hapus/Reset mengembalikan 8 | ✅ |
| Hasil kosong → `EmptyState` + "Reset filters" | ✅ |
| Timeline: garis 0 → 0,91 → 1 mengikuti scroll, langkah menyala | ✅ |
| Penghitung jaringan berakhir di `175+`, `35+`, `7,800+`, `60,000+` | ✅ |
| Garis penghubung tim tergambar penuh; sorot pointer menyetel `--mx/--my`; "Past events" terbuka | ✅ |
| Reduced motion: 0 elemen tertahan, semua langkah aktif, sorot mati, angka langsung final | ✅ |
| Overflow horizontal di 390 / 768 / 1024 px pada `/services`, `/services/{slug}`, `/about` | ✅ 0 (9 kombinasi) |
| Error halaman, peringatan konsol, respons API ≥400 | ✅ tidak ada |

Cacat yang ditemukan pada pekerjaan ini sendiri dan sudah diperbaiki: baris tab terpotong di desktop (pencarian dipindah ke baris sendiri), kartu ringkasan hero yang melayang terus membuat tombol di dalamnya bergerak (animasi `float-still` dihapus dari kartu interaktif), dan angka dekoratif "01/02/03" terpotong di kartu misi.

Bukti visual: `screenshots/32-services-redesign.jpg`, `33-about-redesign.jpg`, `34-services-about-mobile.jpg`.

## 13. Batasan dan yang belum diverifikasi

- **LinkedIn dan Instagram 180DC UNAIR tidak diakses** (butuh login); konten tim/layanan memakai UNAIR News dan situs referensi. Jabatan pendiri perlu dikonfirmasi owner.
- **F-27 (deadlock rate limiter) belum terbukti teratasi**: tidak bisa direproduksi, mitigasi hanya berupa opsi konfigurasi yang belum diaktifkan.
- Tidak ada test frontend otomatis (F-20): perbaikan F-25 dan seluruh perilaku carousel diverifikasi manual lewat Playwright, tidak terkunci oleh test.
- Dependensi rentan (F-18), ACL bukti transfer (F-17), ukuran chunk `vendor` (F-21), dan pesan error berbahasa Inggris (F-19) tetap **OPEN**.
- Browser yang diuji hanya Chromium (Playwright); tidak ada perangkat iOS/Android nyata. Uang sungguhan tidak pernah dipakai; pembayaran hanya diuji pada mode manual/VA sandbox.
- Token UploadThing hanya ada di `.env` (diabaikan git); pemindaian rahasia dijalankan ulang di bagian akhir sesi.
- Redesain Services/About hanya diuji di Chromium. Tidak ada test frontend otomatis, jadi interaksi tab, timeline, dan sorot pointer tidak terkunci oleh test.
- Three.js hanya dipakai pada hero About (bola dunia); Services sengaja tanpa 3D karena tidak ada makna yang dilayani. Globe tidak dimuat di bawah 768 px, pada reduced motion, atau data hemat (kanvasnya tetap ada di DOM).
- Sesi ini tidak menjalankan ulang Lighthouse atau pengukuran FPS untuk dua halaman ini; performa runtime hanya diamati lewat tidak adanya error dan jank yang nyata.

## 14. Audit lanjutan dan redesain About/Services dengan referensi 180DC global (2026-10-28)

### 14.1 Referensi: situs 180DC global (`180dc.org`)

Dibuka di Chromium 1440×900 (bukan hanya dibaca teksnya, seperti referensi UGM/ITS di §7). Terbaca: dibangun dengan Webflow; heading Avenir Black 900 (hero 53 px/60), body Lato 16/28, teks `#414042`, hijau `#73B744`, tombol pil `#049648`; **tidak memakai GSAP maupun Three.js** (`window.gsap`/`THREE` tidak ada); satu-satunya `<canvas>` (172×172) adalah globe titik "Our Global Footprint" di footer. Token warna dan font mereka **tidak dipakai**: palet UNAIR dan Poppins tetap. Hanya gaya yang dipinjam:

| Gaya di situs global | Penerapan di sini |
|---|---|
| Foto dipotong bulat besar, bertumpuk | `CircleImage` di "Who We Are" (dua lingkaran, foto bergeser di dalam bingkai) |
| Bentuk gelombang organik hijau | `WaveDivider` di dasar hero About/Services dan "Who We Are" |
| Pita marquee miring yang saling menumpuk | `TiltedMarquee` di About (moto + Train/Deliver/Learn) dan Services (nama kategori dari API) |
| Angka statistik raksasa berwarna hijau | Panel angka di `AboutGlobal` |
| Globe titik-titik benua | `lib/three/globe-scene.ts` (titik dari topeng Natural Earth 110m, domain publik) |

### 14.2 Temuan audit

| ID | Sev | Temuan | Bukti | Status |
|---|---|---|---|---|
| F-29 | P2 | **Posisi ScrollTrigger basi** setelah data API mengubah tinggi dokumen. Timeline proses dan reveal di bawah daftar layanan menyala terlambat | `ScrollTrigger.getAll()` dibandingkan dengan hasil `refresh()`: `/about` **17 dari 33** basi (selisih maks **2.076 px**), `/services` **8 dari 13** (**392 px**). Sesudah: `/about` **1 dari 47** (5 px), `/services` **2 dari 18** (maks 24 px) | **FIXED**: satu `ResizeObserver` pada `<body>` memanggil `ScrollTrigger.refresh()` (`lib/gsap.ts`) |
| F-21 | P3 | Chunk `vendor` dimuat di semua halaman publik | Lihat baris F-21 di tabel §3 | **FIXED** |
| F-30 | P3 | Angka statistik hijau tampil "0" di layar pertama | Elemen di y=829 px, pemicu `top 90%` baru aktif di 810 px | **FIXED**: pemicu `top 98%` |
| F-31 | P3 | `npm run typecheck` di **host** gagal (70 galat, sebagian besar "Cannot find module") | `gsap`, `three`, `recharts`, `dompurify`, `@reduxjs/toolkit`, `react-redux` tidak ada di `node_modules` host (volume Docker `node_modules` terpisah). Di container: typecheck bersih | **OPEN** (lingkungan, tidak diubah): jalankan lewat `docker compose exec node npm run typecheck` atau `npm ci` di host |
| F-20 | P3 | Tidak ada test frontend otomatis | Tetap seperti §3 | **OPEN** |
| F-27 | P2 | **Bukti baru**: deadlock rate limiter terjadi saat halaman About dimuat | Satu kali muat `/about` (build dev) menembakkan beberapa request API serentak. Konsol browser: `500` pada `/api/team-members?per_page=1` dan `/api/services?per_page=1`; `storage/logs/laravel.log` pada detik yang sama: dua `SQLSTATE[40001] Deadlock found … insert ignore into cache` (kunci throttle). Percobaan memicu ulang dari `curl` paralel tidak menghasilkan 500 (hanya 200 dan 429), jadi masih tidak deterministik. TanStack Query mencoba ulang sekali (`retry: 1`); hasil percobaan ulang pada kejadian ini tidak saya periksa | **OPEN**: perlu keputusan owner (store limiter Redis di production, lihat F-27 di §3); tidak diubah pada pekerjaan ini |

Catatan teknis F-21: pemisahan chunk pertama (`manualChunks`) **tidak cukup**. Rolldown memasukkan dependensi modul ke grup yang sama secara rekursif (`includeDependenciesRecursively`, default `true`), sehingga `charts` menelan Redux dan `clsx`, dan `editor` menelan pustaka bersama; entri yang membutuhkan Redux lalu tetap menyeret kedua chunk ke halaman publik. Terukur dari sourcemap (`charts` berisi `@reduxjs/toolkit`, `immer`, `react-redux`, `clsx`). Penyelesaian: `codeSplitting.groups` dengan prioritas dan `includeDependenciesRecursively: false` pada grup admin-only, ditambah `strictExecutionOrder: true` sesuai peringatan dokumentasi Rolldown.

### 14.3 Yang dibangun (GSAP + Three.js)

| Blok | Isi | Catatan |
|---|---|---|
| `lib/gsap.ts` | Satu tempat mendaftarkan `ScrollTrigger` + `SplitText`, `prefersReducedMotion()`, penjaga layout (F-29) | Menggantikan `registerPlugin` yang tersebar di 7 modul |
| `globe-scene.ts` (ditulis ulang) | Titik benua (shader titik bulat, tepi bola memudar), atmosfer, badan bola yang menutup titik belakang, penanda Surabaya berdenyut, 8 busur jaringan dengan denyut cahaya, 2 cincin orbit, `focus(lat, lon, zoom)` | Kota pada busur adalah **ilustrasi** jaringan, tanpa label dan tanpa klaim lokasi cabang |
| `AboutGlobal` | Seksi **pin** (GSAP ScrollTrigger): panel angka raksasa berganti, ubin aktif, bar progres, globe berputar ke wilayah berikutnya lewat `focus()` | Hanya ≥1024 px tanpa reduced motion; selain itu tanpa pin dan tanpa globe, empat ubin biasa. Panel besar `aria-hidden` karena isinya sama dengan ubin |
| `orbit-scene.ts` + `ServicesOrbit` | Orbit 3D: satu satelit per kategori layanan, label adalah **tombol HTML sungguhan** yang mengikuti posisi satelit (proyeksi per frame); hover/fokus menyorot satelit dan memperlambat orbit; klik memfilter daftar | Kartu kaca lama menjadi cadangan (layar <768 px, reduced motion, hemat data, WebGL gagal) |
| `useSplitHeading` | Judul dipecah per kata (GSAP SplitText, `autoSplit`) dan naik bertahap; dipakai `SectionHeader` dan `h1` hero | Diputar sekali; dilewati pada reduced motion |
| `useTilt` / `GlowCard tilt` | Kemiringan 3D mengikuti pointer (`gsap.quickTo`) pada `ServiceCard`, kartu misi, dan panel audiens | Hanya pointer halus; style inline dilepas saat dibongkar |
| `AudienceSection` | Panel "Who We Support" melebar saat hover/fokus (`flexGrow` GSAP) | Hanya ≥1024 px + pointer halus |
| `CircleImage`, `WaveDivider`, `TiltedMarquee` | Lihat §14.1 | `clip-path` reveal, parallax scrub, kecepatan marquee mengikuti scroll |

### 14.4 Verifikasi (Playwright, `localhost:8080`, Chromium; build produksi dan server dev)

| Pemeriksaan | Hasil |
|---|---|
| `npm run typecheck` (container) setelah tiap perubahan | Bersih |
| Build produksi dijalankan di browser (About, Services) | Tanpa error/peringatan konsol; `charts`/`editor` tidak dimuat; `three` dan `globe-scene` dimuat malas |
| FPS (GPU AMD Radeon iGPU): hero About diam | **60 FPS** (p95 16,8 ms) |
| FPS: scroll melewati seksi globe ber-pin | **59,5 FPS** (p95 16,7 ms; satu frame terburuk 33 ms) |
| Pin: langkah 1 → 4 mengubah ubin aktif, panel angka, dan arah globe (Indonesia → Afrika/Eropa → Amerika) | ✅ (keempat langkah dilihat langsung; langkah 4: Asia Tenggara, panel "60,000+", ubin keempat aktif) |
| Chip orbit Services: klik "Research & Insights" memfilter ke 2 layanan | ✅ |
| Panel audiens: `flexGrow` `[1, 2.3, 1, 1]` saat hover, kembali `[1,1,1,1]` saat keluar | ✅ |
| `prefers-reduced-motion`: tanpa WebGL, tanpa pin, tanpa split-kata, 0 elemen tertahan `opacity:0`, angka langsung final, marquee statis | ✅ |
| 390 px: `/about` dan `/services` tanpa overflow horizontal, tanpa canvas, kartu kaca cadangan tampil | ✅ |

Bukti visual: `screenshots/35-about-hero-dotted-globe.jpg`, `36-about-who-circles.jpg`, `37-about-network-scrollytelling.jpg`, `38-services-orbit-hero.jpg`, `39-services-audience-marquee.jpg`, `40-about-network-mobile.jpg`, `41-about-network-step4.jpg`.

### 14.5 Cacat pada pekerjaan ini sendiri yang ditemukan lewat browser dan sudah diperbaiki

1. Globe melempar `Cannot read properties of undefined (reading 'x')` di frame pertama: timestamp rAF pertama bisa **lebih tua** dari `performance.now()` saat loop dimulai, `delta` negatif, indeks busur negatif. Diperbaiki dengan `clamp` dan `euclideanModulo`.
2. Delapan peringatan GSAP "target not found": `useReveal` dan `useSplitHeading` kini memeriksa target dulu.
3. Teks "60,000+" meluber dari ubin jaringan; tepi globe menyala karena titik menumpuk di sudut pandang miring (diberi *limb fade* di shader); pita marquee hijau tertutup pita biru; angka watermark "01–04" menimpa teks; celah 1 px dan celah kiri pada gelombang.
4. Chunk `clsx` tertelan ke `charts` (F-21), ditemukan dari sourcemap, bukan dari ukuran total.

### 14.6 Batasan

- Globe dan orbit hanya dibuat di ≥768 px, tanpa reduced motion, tanpa mode hemat data. FPS hanya diukur di satu GPU (AMD iGPU) dan Chromium; tidak diuji di iOS/Android nyata, Safari, atau Firefox. Pada GPU rendah/perangkat tua belum ada pengukuran.
- Angka jaringan (175+/35+/7.800+/60.000+) tetap kutipan UNAIR News; teks keterangan per langkah hanya menyusun ulang fakta yang sudah ada di halaman (UNAIR News dan deskripsi resmi), tanpa klaim baru.
- Tidak ada test frontend otomatis (F-20): hasil di atas diverifikasi manual dan tidak terkunci oleh test.
- Hover chip orbit pada perangkat sentuh tidak diuji langsung.
- Konfigurasi chunking baru belum dicoba pada deployment sebenarnya; hanya build produksi lokal yang dijalankan di browser.
