<?php

namespace Database\Seeders\Concerns;

use App\Models\MediaAsset;

trait SeedsMedia
{
    /**
     * Aset demo disajikan dari `public/seed` (bukan UploadThing) agar seed tidak memakai kuota
     * penyimpanan siapa pun. Idempoten lewat `file_id`.
     */
    protected function media(string $key, string $file): MediaAsset
    {
        return MediaAsset::query()->updateOrCreate(
            ['file_id' => "seed-{$key}"],
            ['url' => "/seed/{$file}"],
        );
    }
}
