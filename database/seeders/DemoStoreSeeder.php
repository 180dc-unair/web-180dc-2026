<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductCategory;
use Database\Seeders\Concerns\SeedsMedia;
use Illuminate\Database\Seeder;

/**
 * Data demo toko untuk pengembangan lokal dan E2E.
 *
 * Tidak dipanggil dari DatabaseSeeder. Jalankan manual:
 *   php artisan db:seed --class=DemoStoreSeeder
 */
class DemoStoreSeeder extends Seeder
{
    use SeedsMedia;

    public function run(): void
    {
        if (app()->isProduction()) {
            $this->command?->warn('DemoStoreSeeder dilewati di production.');

            return;
        }

        $this->seed();
    }

    /** Isi katalog toko; dipakai juga oleh InitialContentSeeder (tanpa penjaga production). */
    public function seed(): void
    {
        $categories = collect([
            ['name' => 'Casebook', 'slug' => 'casebook', 'sort_order' => 1],
            ['name' => 'Framework Bank', 'slug' => 'framework-bank', 'sort_order' => 2],
            ['name' => 'Merchandise', 'slug' => 'merchandise', 'sort_order' => 3],
        ])->mapWithKeys(fn (array $category) => [
            $category['slug'] => ProductCategory::query()->updateOrCreate(['slug' => $category['slug']], $category),
        ]);

        $products = [
            [
                'category' => 'casebook',
                'title' => '180DC Casebook Vol. 1',
                'slug' => '180dc-casebook-vol-1',
                'image' => 'toolkit-impact-book.jpg',
                'type' => 'digital',
                'status' => 'active',
                'price' => 75000,
                'stock' => 0,
                'is_featured' => true,
                'is_best_seller' => true,
                'sold_count' => 42,
                'short_description' => 'Kumpulan studi kasus konsultasi sosial dari proyek 180DC UNAIR.',
                'description' => '<p>Casebook digital berisi ringkasan masalah, kerangka analisis, dan rekomendasi dari proyek nyata.</p>',
                'digital_file_url' => 'https://files.example.com/demo/casebook-vol-1.pdf',
            ],
            [
                'category' => 'framework-bank',
                'title' => 'Consulting Framework Bank',
                'slug' => 'consulting-framework-bank',
                'image' => 'toolkit-consulting-deck.jpg',
                'type' => 'digital',
                'status' => 'active',
                'price' => 120000,
                'stock' => 0,
                'is_featured' => true,
                'is_best_seller' => false,
                'sold_count' => 17,
                'short_description' => 'Kumpulan kerangka berpikir untuk analisis masalah bisnis dan sosial.',
                'description' => '<p>Kerangka siap pakai untuk menyusun struktur masalah dan hipotesis.</p>',
                'digital_file_url' => 'https://files.example.com/demo/framework-bank.pdf',
            ],
            [
                'category' => 'merchandise',
                'title' => 'Tote Bag 180DC',
                'slug' => 'tote-bag-180dc',
                'image' => 'tote-bag.svg',
                'type' => 'physical',
                'status' => 'active',
                'price' => 85000,
                'stock' => 25,
                'is_featured' => false,
                'is_best_seller' => true,
                'sold_count' => 63,
                'short_description' => 'Tote bag kanvas dengan sablon logo 180DC UNAIR.',
                'description' => '<p>Bahan kanvas tebal, cocok untuk kegiatan harian.</p>',
                'digital_file_url' => null,
            ],
            [
                'category' => 'merchandise',
                'title' => 'Hoodie 180DC',
                'slug' => 'hoodie-180dc',
                'image' => 'hoodie.svg',
                'type' => 'physical',
                'status' => 'active',
                'price' => 250000,
                'stock' => 3,
                'is_featured' => true,
                'is_best_seller' => false,
                'sold_count' => 9,
                'short_description' => 'Hoodie hangat dengan bordir logo. Stok terbatas.',
                'description' => '<p>Bahan fleece premium. Stok terbatas untuk menguji batas pembelian.</p>',
                'digital_file_url' => null,
            ],
            [
                'category' => 'merchandise',
                'title' => 'Sticker Pack',
                'slug' => 'sticker-pack',
                'image' => 'sticker-pack.svg',
                'type' => 'physical',
                'status' => 'active',
                'price' => 25000,
                'stock' => 0,
                'is_featured' => false,
                'is_best_seller' => false,
                'sold_count' => 120,
                'short_description' => 'Satu set stiker brand 180DC. Saat ini habis.',
                'description' => '<p>Produk dengan stok habis untuk menguji state out-of-stock.</p>',
                'digital_file_url' => null,
            ],
            ['category' => 'casebook', 'title' => '180DC Casebook Vol. 2', 'slug' => '180dc-casebook-vol-2', 'image' => 'casebook-vol-2.svg', 'type' => 'digital', 'status' => 'active', 'price' => 95000, 'stock' => 0, 'is_featured' => true, 'is_best_seller' => false, 'sold_count' => 21, 'short_description' => 'Studi kasus lanjutan dengan kerangka analisis yang lebih mendalam.', 'description' => '<p>Lanjutan casebook pertama dengan lebih banyak studi kasus lintas sektor.</p>', 'digital_file_url' => 'https://files.example.com/demo/casebook-vol-2.pdf'],
            ['category' => 'framework-bank', 'title' => 'Case Interview Prep Guide', 'slug' => 'case-interview-prep-guide', 'image' => 'case-interview-guide.svg', 'type' => 'digital', 'status' => 'active', 'price' => 65000, 'stock' => 0, 'is_featured' => false, 'is_best_seller' => true, 'sold_count' => 54, 'short_description' => 'Panduan persiapan case interview: struktur, hipotesis, dan latihan.', 'description' => '<p>Ringkasan metode dan contoh latihan untuk persiapan case interview.</p>', 'digital_file_url' => 'https://files.example.com/demo/case-interview.pdf'],
            ['category' => 'framework-bank', 'title' => 'Impact Dashboard Template', 'slug' => 'impact-dashboard-template', 'image' => 'toolkit-impact-dashboard.jpg', 'type' => 'digital', 'status' => 'active', 'price' => 29000, 'stock' => 0, 'is_featured' => false, 'is_best_seller' => false, 'sold_count' => 33, 'short_description' => 'Template dasbor untuk mengukur dan melaporkan dampak program.', 'description' => '<p>Template dasbor sederhana untuk organisasi sosial.</p>', 'digital_file_url' => 'https://files.example.com/demo/impact-dashboard.xlsx'],
            ['category' => 'framework-bank', 'title' => 'Financial Impact Model', 'slug' => 'financial-impact-model', 'image' => 'toolkit-financial-model.jpg', 'type' => 'digital', 'status' => 'active', 'price' => 45000, 'stock' => 0, 'is_featured' => false, 'is_best_seller' => false, 'sold_count' => 12, 'short_description' => 'Model keuangan otomatis untuk proyeksi dampak dan biaya.', 'description' => '<p>Model Excel dengan asumsi yang dapat disesuaikan.</p>', 'digital_file_url' => 'https://files.example.com/demo/financial-model.xlsx'],
            ['category' => 'merchandise', 'title' => 'Ceramic Mug 180DC', 'slug' => 'ceramic-mug-180dc', 'image' => 'mug.svg', 'type' => 'physical', 'status' => 'active', 'price' => 55000, 'stock' => 40, 'is_featured' => false, 'is_best_seller' => false, 'sold_count' => 18, 'short_description' => 'Mug keramik dengan logo 180DC.', 'description' => '<p>Mug keramik 350 ml, aman untuk mesin pencuci piring.</p>', 'digital_file_url' => null],
            ['category' => 'merchandise', 'title' => 'Notebook 180DC', 'slug' => 'notebook-180dc', 'image' => 'notebook.svg', 'type' => 'physical', 'status' => 'active', 'price' => 35000, 'stock' => 60, 'is_featured' => false, 'is_best_seller' => true, 'sold_count' => 77, 'short_description' => 'Buku catatan A5 untuk rapat dan brainstorming.', 'description' => '<p>Buku catatan A5 bergaris dengan sampul keras.</p>', 'digital_file_url' => null],
            ['category' => 'merchandise', 'title' => 'Dad Cap 180DC', 'slug' => 'dad-cap-180dc', 'image' => 'cap.svg', 'type' => 'physical', 'status' => 'active', 'price' => 75000, 'stock' => 15, 'is_featured' => false, 'is_best_seller' => false, 'sold_count' => 9, 'short_description' => 'Topi dengan bordir logo, ukuran dapat disesuaikan.', 'description' => '<p>Topi katun dengan penutup belakang yang dapat diatur.</p>', 'digital_file_url' => null],
            ['category' => 'merchandise', 'title' => 'Lanyard 180DC', 'slug' => 'lanyard-180dc', 'image' => 'lanyard.svg', 'type' => 'physical', 'status' => 'active', 'price' => 20000, 'stock' => 100, 'is_featured' => false, 'is_best_seller' => false, 'sold_count' => 140, 'short_description' => 'Tali lanyard untuk kartu panitia dan peserta.', 'description' => '<p>Lanyard dengan cetak dua sisi.</p>', 'digital_file_url' => null],
            [
                'category' => 'casebook',
                'title' => 'Arsip Casebook (Nonaktif)',
                'slug' => 'arsip-casebook-nonaktif',
                'image' => 'toolkit-impact-dashboard.jpg',
                'type' => 'digital',
                'status' => 'inactive',
                'price' => 50000,
                'stock' => 0,
                'is_featured' => false,
                'is_best_seller' => false,
                'sold_count' => 0,
                'short_description' => 'Produk nonaktif; tidak boleh tampil atau dibeli.',
                'description' => null,
                'digital_file_url' => 'https://files.example.com/demo/arsip.pdf',
            ],
        ];

        foreach ($products as $product) {
            $category = $categories->get($product['category']);
            $image = $this->media($product['slug'], $product['image']);
            unset($product['category'], $product['image']);

            Product::query()->updateOrCreate(
                ['slug' => $product['slug']],
                $product + ['category_id' => $category->id, 'image_id' => $image->id],
            );
        }
    }
}
