<?php

namespace Tests\Feature\Admin;

use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminDashboardCacheTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Driver `array` biasa tidak men-serialize; paksa seperti driver database/file/redis di runtime.
        config()->set('cache.stores.array.serialize', true);
        Cache::forgetDriver('array');
        Cache::flush();
    }

    private function admin(): User
    {
        return User::query()->create([
            'role' => 'admin',
            'name' => 'Dash Admin',
            'username' => 'dash-admin',
            'email' => 'dash@example.com',
            'password' => Hash::make('password'),
        ]);
    }

    public function test_cached_dashboard_summary_keeps_lists_as_plain_arrays_on_cache_hit(): void
    {
        Product::query()->create(['title' => 'Kaos', 'slug' => 'kaos', 'type' => 'physical', 'status' => 'active', 'price' => 1000, 'stock' => 1]);
        $admin = $this->admin();

        $miss = $this->actingAs($admin)->getJson('/api/admin/dashboard')->assertOk();
        $hit = $this->actingAs($admin)->getJson('/api/admin/dashboard')->assertOk();

        foreach (['articles', 'products', 'comments', 'orders'] as $key) {
            $this->assertIsList($hit->json("data.recent.{$key}"), "recent.{$key} harus berupa array saat cache hit.");
        }

        $this->assertSame($miss->json('data'), $hit->json('data'));
        $this->assertSame('Kaos', $hit->json('data.recent.products.0.title'));
    }
}
