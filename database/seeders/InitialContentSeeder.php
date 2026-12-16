<?php

namespace Database\Seeders;

/**
 * Konten awal situs untuk environment nyata (production/staging): kategori, layanan, tim, klien,
 * event, artikel, dan katalog toko, sama seperti data lokal.
 *
 * Sengaja TIDAK membuat akun demo (password publik), komentar, pesanan, atau pembayaran fiktif;
 * itu fixture pengembangan dan hanya ada di DemoContentSeeder. Admin dibuat lewat AdminUserSeeder,
 * jalankan seeder itu lebih dulu agar artikel memakai admin tersebut sebagai penulis.
 *
 *   php artisan db:seed --class=InitialContentSeeder --force
 */
class InitialContentSeeder extends DemoContentSeeder
{
    public function run(): void
    {
        $this->call(PaymentMethodSeeder::class);

        $store = new DemoStoreSeeder();
        $store->setContainer($this->container)->setCommand($this->command);
        $store->seed();

        $this->services();
        $this->team();
        $this->clients();
        $this->events();
        $this->articles();
    }
}
