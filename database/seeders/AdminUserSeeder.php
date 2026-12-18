<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Membuat satu akun administrator untuk environment nyata (production/staging).
 *
 * Kredensial dibaca dari environment, tidak pernah ditulis di repo:
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... [ADMIN_NAME=...] [ADMIN_USERNAME=...] \
 *     php artisan db:seed --class=AdminUserSeeder --force
 *
 * Akun yang sudah ada tidak diubah (password tidak ditimpa), kecuali
 * ADMIN_UPDATE_PASSWORD=true diberikan secara eksplisit.
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = trim((string) env('ADMIN_EMAIL'));
        $password = (string) env('ADMIN_PASSWORD');

        if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new \InvalidArgumentException('ADMIN_EMAIL wajib diisi dengan email yang valid.');
        }

        if (strlen($password) < 8) {
            throw new \InvalidArgumentException('ADMIN_PASSWORD wajib diisi (minimal 8 karakter).');
        }

        $user = User::query()->firstOrCreate(
            ['email' => $email],
            [
                'role' => 'admin',
                'name' => env('ADMIN_NAME', 'Admin 180DC'),
                'username' => env('ADMIN_USERNAME', 'admin-180dc'),
                'password' => Hash::make($password),
            ],
        );

        if ($user->wasRecentlyCreated) {
            $this->command?->info("Admin {$email} dibuat.");

            return;
        }

        if (filter_var(env('ADMIN_UPDATE_PASSWORD'), FILTER_VALIDATE_BOOLEAN)) {
            $user->update(['password' => Hash::make($password)]);
            $this->command?->info("Password admin {$email} diperbarui.");

            return;
        }

        $this->command?->info("Admin {$email} sudah ada; tidak diubah.");
    }
}
