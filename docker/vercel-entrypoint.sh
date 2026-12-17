#!/bin/sh
# Entrypoint runtime Vercel.
#
# Jika ADMIN_EMAIL dan ADMIN_PASSWORD diset, buat akun admin lewat
# AdminUserSeeder sebelum FrankenPHP start. Jalankan hanya untuk provisioning;
# setelah akun dibuat, hapus env tersebut dari Vercel agar blok ini menjadi
# no-op pada deploy berikutnya.
set -e

if [ -n "$ADMIN_EMAIL" ] && [ -n "$ADMIN_PASSWORD" ]; then
    attempt=1
    while [ "$attempt" -le 3 ]; do
        if php artisan db:seed --class=AdminUserSeeder --force; then
            echo "Admin seeding selesai."
            break
        fi
        echo "Admin seeding gagal (percobaan $attempt/3)." >&2
        attempt=$((attempt + 1))
        sleep 3
    done
fi

exec frankenphp run --config /etc/frankenphp/Caddyfile
