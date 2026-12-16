# API Integration Matrix

Tanggal: 2026-10-24 · Pendamping [`FRONTEND_SYSTEM_AUDIT.md`](./FRONTEND_SYSTEM_AUDIT.md)

**Status**: `WORKING` terbukti (browser dan/atau test) · `PARTIAL` sebagian terbukti · `MOCKED` data palsu di runtime · `BROKEN` rusak · `UNAVAILABLE` tidak ada di backend · `NOT TESTED`.
Kolom **Was** = status di baseline sebelum perbaikan. **Bukti**: `B` = observasi browser (Playwright, 2026-10-24); nama class = test backend (`php artisan test`, 178 lulus); `curl` = respons HTTP langsung.

Tidak ada `MOCKED`: tidak ada data palsu atau local state yang menyamarkan backend. Semua mutasi memanggil server lalu membaca ulang hasilnya.

## Katalog

| UI action | Handler/hook | Endpoint aktual | Auth | Request | Response | Was | Status | Akar masalah / perbaikan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Daftar produk | `useProducts` | `GET /api/products` | publik | – | `data: Product[]` (tanpa `digital_file_url` bagi non-admin) | WORKING (bocor, F-02) | WORKING | `digital_file_url` hanya admin | `DigitalProductAccessTest`, B |
| Carousel Toolkit (landing) | `useProductPage(12)` | `GET /api/products?per_page=12&page=1` | publik | `per_page` (1–100), `page` | `data`, `meta{current_page,last_page,per_page,total}` | – (baru) | WORKING | Tanpa `per_page` perilaku lama tetap; urutan stabil (`latest`, `id`) | `ProductPaginationTest` (4), B |
| Detail produk | `useProduct(slug)` | `GET /api/products/{slug}` | publik | – | `data: Product` | WORKING (bocor) | WORKING | idem | `DigitalProductAccessTest`, B |
| Kategori produk | `useProductCategories` | `GET /api/product-categories` | publik | – | `data: Category[]` | WORKING | WORKING | – | `curl` 200, B |
| Filter tipe/kategori/sort/paginasi toko | `useQueryParams` (klien) | *(memakai `GET /api/products` lalu menyaring di klien)* | publik | – | – | WORKING | **PARTIAL** | Pencarian/filter/sort dilakukan di klien atas seluruh daftar produk; belum memakai parameter server. Tidak ada endpoint baru yang dikarang | B |
| Mitra/klien (landing, toko) | `useClients` | `GET /api/clients?per_page=12` | publik | – | `data`, `meta` | **BROKEN** (500) | WORKING | `is_active` tidak ada di tabel (F-07) | `ClientApiTest`, B |
| Marquee mitra (Home dan About) | `useClients(12)` | `GET /api/clients?per_page=12` | publik | – | `data`, `meta` | – | WORKING | About kini memakai marquee yang sama dengan Home (sebelumnya grid kartu); tautan situs mitra dipertahankan | `ClientApiTest`, B |
| Artikel, event, layanan, tim | hook publik masing-masing | `GET /api/articles`, `/events`, `/services`, `/team-members` | publik | – | `data`, `meta` | WORKING | WORKING | – | `curl` 200 semua |
| Metode pembayaran | `usePaymentMethods` | `GET /api/payment-methods` | publik | – | `data: PaymentMethod[]` (hanya aktif **dan** terkonfigurasi) | PARTIAL (menawarkan metode tak terpakai, F-08) | WORKING | `isAvailable()` per gateway | `PaymentMethodApiTest`, B |
| Daftar layanan | `useServices` | `GET /api/services?category_id&search&is_featured&per_page` | publik | – | `data`, `meta` | **PARTIAL** (filter unggulan diabaikan, F-23) | WORKING | Filter diterapkan, `per_page` dibatasi | `ServiceApiTest`, B |
| Hitungan per kategori dan ringkasan hero Services | `useServices({per_page:100})` | `GET /api/services?per_page=100` | publik | `per_page` 1–100 | `data`, `meta.total` | – (baru) | WORKING | Hanya untuk angka tab dan hero; daftar yang tampil tetap diminta ke server dengan `category_id`/`search` | B (request terlihat, hitungan 2/2/2/2 = 8) |
| Filter kategori dan pencarian Services | `useServices({category_id, search, per_page:24})` | `GET /api/services?category_id=…&search=…&per_page=24` | publik | `category_id`, `search` | `data`, `meta` | WORKING | WORKING | Diterapkan di server (F-23); `search` didebounce 300 ms | `ServiceApiTest`, B (`category_id` dan `search=market` terbukti di request) |
| Detail layanan | `useService(slug)` | `GET /api/services/{slug}` | publik | – | `data: Service` | **BROKEN** (nonaktif terbuka, F-22) | WORKING | Hanya layanan aktif untuk publik | `ServiceApiTest`, B |
| Kategori layanan | `useServiceCategories` | `GET /api/service-categories` | publik | – | `data` | WORKING | WORKING | – | B |
| Tim (hierarki) | `useTeamMembers(100)` | `GET /api/team-members?per_page=100` | publik | filter `level_id`, `level_slug`, `department` | `data[]` + `level`, `position`, `department`, `sort_order`; `meta` | WORKING (alfabetis, tanpa jenjang) | WORKING | Urut pangkat level → `sort_order` → nama; tanpa level di akhir | `TeamHierarchyApiTest`, B |
| Jenjang tim | dropdown admin | `GET /api/team-levels` | publik | – | `data: [{id,name,slug,rank,members_count}]` | – (baru) | WORKING | Urut pangkat; `members_count` hanya anggota aktif. About membaca `level` dari respons anggota, tidak memanggil endpoint ini | `TeamHierarchyApiTest`, B |
| Event | `useEvents` | `GET /api/events?sort=start_at` | publik | – | `data`, `meta` | WORKING | WORKING | Mendatang/lalu dipisah di klien | `EventApiTest`, B |
| Statistik Home dan About | `LandingStats` | `meta.total` dari services, clients, team-members, events | publik | – | angka dari server | **MOCKED** (angka manual) | WORKING | Angka tidak lagi ditulis di kode | B |

## Auth

| UI action | Handler/hook | Endpoint | Auth | Request | Response | Was | Status | Akar masalah / perbaikan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Register | `useRegister` | `POST /api/auth/register` | publik, `throttle:auth-credential` | `name, username, email, password, password_confirmation` | `201 {user, token}` | **BROKEN** (500) | WORKING | `use Str` hilang (F-01). `role` tidak bisa diisi sendiri | `AuthApiTest` |
| Login | `useLogin` | `POST /api/auth/login` | publik, throttle 5/menit per email+IP | `email, password` | `{user, token}`; salah → `422 errors.email` | **BROKEN** (500) | WORKING | idem | `AuthApiTest`, B |
| Redirect setelah login | `Login.tsx` | – | – | `?redirect=` (hanya path relatif) | – | NOT IMPLEMENTED | WORKING | `safeRedirectPath` | B |
| Validasi sesi saat muat | `useSessionValidation` | `GET /api/auth/me` | Bearer | – | `data: User` | tidak ada | WORKING | 401 → sesi lokal dibersihkan | `AuthApiTest`, B |
| Logout | `useLogout` | `POST /api/auth/logout` | Bearer | – | `200`, token dicabut | tidak ada | WORKING | Sesi lokal dibersihkan walau server gagal | `AuthApiTest`, B (token tercabut → 401) |
| Bearer + sesi admin di browser sama | `apiRequest` | semua `/api/*` ber-Bearer | Bearer | – | harus pelanggan, bukan admin | **BROKEN** (identitas tertukar, F-13) | WORKING | `UseTokenAuthWhenBearerPresent` | `AuthApiTest`, B |
| Admin login (sesi) | `/admin/login` | `POST /admin/login` | publik | form | sesi cookie | WORKING | WORKING | – | B |
| OAuth / login sosial | – | – | – | – | – | – | **UNAVAILABLE** | Tidak ada di aplikasi ini | `composer.json`, skema `users` |

## Keranjang

| UI action | Handler/hook | Endpoint | Auth | Request | Response | Was | Status | Akar masalah / perbaikan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Badge keranjang | `useCart` | `GET /api/cart` | Bearer | – | `data: Cart{items,summary}` | **tidak ada UI** | WORKING | – | `CartApiTest`, B |
| Tambah ke keranjang / Beli sekarang | `useAddToCart` | `POST /api/cart/items` | Bearer | `{product_id, quantity}` | `201 data: CartItem`, `meta.cart_summary` | **tombol = link ke /login** (F-03) | WORKING | Handler nyata; tamu → login → dilanjutkan otomatis | `CartItemApiTest`, B |
| Melebihi stok / produk nonaktif | – | idem | Bearer | – | `409 errors.quantity` / `errors.product_id` | – | WORKING | Pesan server ditampilkan | `CartItemApiTest`, B |
| Ubah jumlah | `useUpdateCartItem` | `PATCH /api/cart/items/{id}` | Bearer | `{quantity}` | `data: CartItem` | tidak ada UI | WORKING | Total dibaca ulang dari server | `CartItemApiTest`, B |
| Hapus item | `useRemoveCartItem` | `DELETE /api/cart/items/{id}` | Bearer | – | `data: null` | tidak ada UI | PARTIAL | Hook ada, kontrak diuji backend; tombol hapus tidak diklik di browser | `CartItemApiTest` |
| Kosongkan keranjang | `useClearCart` | `DELETE /api/cart` | Bearer | – | `data: Cart` | tidak ada UI | PARTIAL | Dialog konfirmasi ada; tidak diklik di browser | `CartApiTest` |
| Item tidak valid (`is_valid=false`) | `CartItemRow` | dari `GET /api/cart` | – | – | `invalid_reason: inactive/out_of_stock` | tidak ada UI | PARTIAL | Checkout dinonaktifkan + alasan tampil; skenario tak diuji di browser | `CartApiTest` |

## Pesanan dan checkout

| UI action | Handler/hook | Endpoint | Auth | Request | Response | Was | Status | Akar masalah / perbaikan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Buat pesanan | `useCheckout` | `POST /api/orders` | Bearer + header `Idempotency-Key` | `{customer_name?, customer_email?, notes?}` | `201 data: Order` | tidak ada UI | WORKING | Kunci dikirim di **header** (F-09); total/harga dari server; keranjang kosong hanya jika sukses | `OrderCheckoutTest`, B (klik ganda → 1 order) |
| Daftar pesanan | `useOrders` | `GET /api/orders?status&page&per_page` | Bearer | query | `data`, `meta` | tidak ada UI | WORKING | – | `OrderCheckoutTest`, B |
| Detail pesanan | `useOrder` | `GET /api/orders/{id}` | Bearer (pemilik) | – | `data: Order` + `items[].download_url` | tidak ada UI | WORKING | Order orang lain → 404 | `OrderCheckoutTest`, `DigitalProductAccessTest`, `curl` |
| Batalkan pesanan | `useCancelOrder` | `POST /api/orders/{id}/cancel` | Bearer | – | `data: Order(cancelled)` | tidak ada UI | WORKING | Hanya status `pending`; Midtrans pending → 409 | `OrderCheckoutTest`, B |
| Unduh produk digital | tautan di detail pesanan | `download_url` | Bearer | – | URL berkas | **bocor ke publik** | WORKING | Hanya setelah `paid`/`completed` | `DigitalProductAccessTest` |

## Pembayaran

| UI action | Handler/hook | Endpoint | Auth | Request | Response | Was | Status | Akar masalah / perbaikan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Buat payment manual | `useCreatePayment` | `POST /api/orders/{id}/payments` | Bearer (pemilik) | `{payment_method_code, idempotency_key}` (**body**) | `201 data: Payment{instructions}` | tidak ada UI | WORKING | Kunci baru dibuat ulang setelah galat (payment `failed` tersimpan dengan kunci lama) | `PaymentApiTest`, B |
| Buat payment Midtrans VA | idem | idem | Bearer | idem | `instructions.{bank,va_number}` | tidak ada UI | **PARTIAL** | UI ada dan disiapkan; **tidak ada server key sandbox** → hanya diuji test backend, tidak di browser | `PaymentApiTest`, `WebhookTest` |
| Status pembayaran (polling) | `usePaymentStatus` | `GET /api/payments/{id}` | Bearer | – | `data: Payment` | tidak ada UI | WORKING | 5 dtk → 30 dtk, berhenti di terminal, tidak jalan saat tab tersembunyi | B (berhenti tepat setelah `paid`) |
| Unggah bukti | `useUploadProof`, `ProofUploader` | `POST /api/payments/{id}/proof` (multipart `proof`) | Bearer (pemilik) | file ≤10 MB jpg/png/webp | `201 data: Payment{proof}` | tidak ada UI | WORKING | Disimpan ke **UploadThing** (menggantikan ImageKit); sekali saja | `PaymentApiTest`, `UploadThingMediaServiceTest`, B |
| Batalkan payment | `useCancelPayment` | `POST /api/payments/{id}/cancel` | Bearer | – | `data: Payment(cancelled)` | tidak ada UI | WORKING | Hanya manual; Midtrans → 409 | `PaymentApiTest`, B |
| Status `failed`/`expired` di UI pelanggan | `PaymentPanel` | dari `Order.payments` | – | – | – | – | PARTIAL | `failed` dan `cancelled` terlihat; `expired` tidak dipicu di browser | `PaymentApiTest` |
| Webhook Midtrans | – | `POST /api/webhooks/midtrans` | tanda tangan SHA-512 | payload gateway | `200`/`403` | WORKING | WORKING | `hash_equals`, jumlah dicocokkan, idempoten | `WebhookTest`, `GatewaySignatureTest` (bukan dari browser) |

## Komentar artikel

| UI action | Handler/hook | Endpoint | Auth | Request | Response | Was | Status | Catatan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Daftar komentar | `useArticleComments(slug)` | `GET /api/articles/{slug}/comments` | publik | – | `data` (induk + balasan) | – (baru) | WORKING | Artikel tak terbit → 404; `is_approved=false` disembunyikan dari publik | `ArticleCommentApiTest`, B |
| Kirim komentar/balasan | `useCreateComment` | `POST /api/articles/{slug}/comments` | Bearer | `{content ≤ 20000, parent_id?}` | `201 data` | – (baru) | WORKING | Balasan hanya ke komentar induk artikel yang sama; tamu tidak melihat editor | `ArticleCommentApiTest`, B |
| Edit | `useUpdateComment` | `PATCH /api/article-comments/{id}` | pemilik/admin | `{content}` | `200 data` | – (baru) | WORKING | Orang lain → 403 | `ArticleCommentApiTest`, B |
| Hapus | `useDeleteComment` | `DELETE /api/article-comments/{id}` | pemilik/admin | – | `200` | – (baru) | WORKING | Menghapus induk ikut menghapus balasan; konfirmasi dialog | `ArticleCommentApiTest`, B |
| Moderasi | halaman admin Komentar | `PATCH /api/article-comments/{id}/moderate`, `GET /api/admin/article-comments` | admin | `{is_approved}` | `200` | – (baru) | WORKING | Khusus admin | `ArticleCommentApiTest` (API); UI admin Komentar **tidak diuji ulang** di sesi ini |

## Admin

| UI action | Handler/hook | Endpoint | Auth | Request | Response | Was | Status | Akar masalah / perbaikan | Bukti |
|---|---|---|---|---|---|---|---|---|---|
| Dashboard | `useDashboardSummary` | `GET /api/admin/dashboard` | sesi admin | – | `data{metrics,recent,activity}` | **BROKEN** pada cache hit (F-06) | WORKING | Cache hanya berisi array murni | `AdminDashboardCacheTest`, B |
| Daftar pesanan | `useOrdersQuery` | `GET /api/admin/orders` | admin | filter | `data`, `meta` | **BROKEN** (`meta` hilang, F-05) | WORKING | `getAdminList` | `AdminOrderListTest`, B |
| Ubah status pesanan | `useUpdateOrderStatus` | `PATCH /api/admin/orders/{id}/status` | admin | `{status}` | `data: Order`; transisi tak sah → **409** | WORKING (test usang) | WORKING | Ekspektasi test 422→409 | `AdminOrderStatusUpdateTest` |
| Daftar pembayaran | `usePaymentsQuery` | `GET /api/admin/payments` | admin | filter | `data`, `meta` | **BROKEN** (F-05) | WORKING | `getAdminList` | `AdminPaymentListTest`, B |
| Konfirmasi pembayaran manual | `usePayments` (admin) | `POST /api/admin/payments/{id}/confirm` | admin | – | `data: Payment(paid)` | WORKING (test usang) | WORKING | Wajib ada bukti; stok berkurang | `AdminPaymentConfirmTest`, `curl` + B (pelanggan melihat perubahan) |
| CRUD produk, artikel, dst. | `AdminCrudPage` | `/api/{resource}` | admin | – | – | **BROKEN** (F-04) | WORKING | `useDebouncedValue` | B (produk, artikel, metode pembayaran render); tabel disegarkan setelah tambah/ubah (F-25, B) |
| CRUD Jenjang Tim | `AdminCrudPage` (`team-levels`) | `POST /api/team-levels`, `PATCH /api/team-levels/{id}`, `DELETE /api/team-levels/{id}`; halaman `/admin/team-levels` | admin | `{name, rank}` (slug otomatis bila kosong) | `201`/`200` | – (baru) | WORKING | Allowlist `AdminPageController` (F-26); hapus level tidak menghapus anggota | `TeamHierarchyApiTest`, B |
| Form Tim: level, jabatan, departemen, urutan | `ResourceForm` (`team-members`) | `PATCH /api/team-members/{id}` | admin | `{level_id, position, department, sort_order}` | `200 data` + `level` | – (baru) | WORKING | `level_id` divalidasi `exists:team_levels,id` | `TeamHierarchyApiTest`, B (form, dropdown terpilih; simpan dari UI **tidak** dijalankan pada anggota) |
| Upload gambar admin | `uploadAdminMedia` | `POST /api/admin/media` | admin | multipart `file`, `purpose` | `201 data: Media{url}` | WORKING (ImageKit) | WORKING | UploadThing; belum dikonfigurasi → 503 jelas | `AdminMediaTest`, upload live |
| Admin sebagai pelanggan biasa | – | `/api/admin/*` | Bearer user | – | `403` | WORKING | WORKING | – | `curl` 13/13 batas otorisasi |

## Catatan

- File bukti E2E tersisa di UploadThing: key `L7c2JRqY80pwa5743cbc7e732fec04ff79b268356a3ae491`, terkait pesanan uji `ORD-20261024-LAOGB2` di DB lokal. Aman dihapus lewat dashboard UploadThing.
- File smoke test awal (1×1 PNG) sudah dihapus dari UploadThing dan database.
