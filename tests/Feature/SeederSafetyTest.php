<?php

namespace Tests\Feature;

use App\Models\MediaAsset;
use App\Models\User;
use Database\Seeders\DemoContentSeeder;
use Database\Seeders\DemoStoreSeeder;
use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeederSafetyTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_accounts_are_seeded_outside_production(): void
    {
        $this->seed(UserSeeder::class);

        $this->assertDatabaseHas('users', ['email' => 'admin@180dc.com', 'role' => 'admin']);
    }

    public function test_seeders_with_known_credentials_or_demo_data_refuse_to_run_in_production(): void
    {
        $this->app['env'] = 'production';

        // Dipanggil langsung: `db:seed` di production meminta konfirmasi interaktif.
        $this->app->make(UserSeeder::class)->run();
        $this->app->make(DemoStoreSeeder::class)->run();

        $this->assertSame(0, User::query()->count());
        $this->assertDatabaseCount('products', 0);
    }

    public function test_demo_content_seeder_fills_every_public_list_and_is_idempotent(): void
    {
        $this->seed(DemoContentSeeder::class);
        $this->seed(DemoContentSeeder::class);

        $this->getJson('/api/services?per_page=50')->assertOk()->assertJsonPath('meta.total', 8);
        $this->getJson('/api/services?is_featured=true')->assertOk()->assertJsonPath('meta.total', 4);
        $this->getJson('/api/service-categories')->assertOk()->assertJsonCount(4, 'data');
        $this->getJson('/api/team-members')->assertOk()->assertJsonPath('meta.total', 12);
        $this->getJson('/api/team-levels')->assertOk()->assertJsonCount(4, 'data');
        $this->getJson('/api/clients')->assertOk()->assertJsonPath('meta.total', 8);
        $this->getJson('/api/events')->assertOk()->assertJsonPath('meta.total', 5);
        $this->getJson('/api/articles')->assertOk()->assertJsonCount(6, 'data');
        $this->getJson('/api/products')->assertOk()->assertJsonCount(13, 'data');

        // Setiap kartu bergambar: gambar disajikan dari public/seed.
        $this->getJson('/api/team-members')->assertJsonPath('data.0.image.url', fn ($url) => str_starts_with($url, '/seed/'));
        $this->assertDatabaseCount('orders', 5);
    }

    public function test_seeded_demo_assets_exist_on_disk(): void
    {
        $this->seed(DemoContentSeeder::class);

        foreach (MediaAsset::query()->where('url', 'like', '/seed/%')->pluck('url') as $url) {
            $this->assertFileExists(public_path(ltrim($url, '/')), "Aset seed hilang: {$url}");
        }
    }

    public function test_demo_content_seeder_refuses_to_run_in_production(): void
    {
        $this->app['env'] = 'production';

        $this->app->make(DemoContentSeeder::class)->run();

        $this->assertDatabaseCount('services', 0);
        $this->assertDatabaseCount('team_members', 0);
    }
}
