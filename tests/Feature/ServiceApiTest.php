<?php

namespace Tests\Feature;

use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ServiceApiTest extends TestCase
{
    use RefreshDatabase;

    private function service(string $title, array $overrides = []): Service
    {
        return Service::query()->create($overrides + [
            'title' => $title,
            'slug' => str($title)->slug()->toString(),
            'short_description' => "Short {$title}",
            'is_active' => true,
            'is_featured' => false,
            'sort_order' => 0,
        ]);
    }

    public function test_public_lists_only_active_services_with_category_and_meta(): void
    {
        $category = ServiceCategory::query()->create(['name' => 'Strategy', 'slug' => 'strategy', 'sort_order' => 1]);
        $this->service('Planning', ['category_id' => $category->id]);
        $this->service('Hidden', ['is_active' => false]);

        $this->getJson('/api/services')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Planning')
            ->assertJsonPath('data.0.category.slug', 'strategy')
            ->assertJsonPath('meta.total', 1);
    }

    public function test_featured_category_and_search_filters_are_applied(): void
    {
        $strategy = ServiceCategory::query()->create(['name' => 'Strategy', 'slug' => 'strategy', 'sort_order' => 1]);
        $research = ServiceCategory::query()->create(['name' => 'Research', 'slug' => 'research', 'sort_order' => 2]);
        $this->service('Strategic Planning', ['category_id' => $strategy->id, 'is_featured' => true]);
        $this->service('Market Research', ['category_id' => $research->id]);
        $this->service('Impact Study', ['category_id' => $research->id, 'is_featured' => true]);

        $this->getJson('/api/services?is_featured=true')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/services?is_featured=false')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Market Research');
        $this->getJson("/api/services?category_id={$research->id}")->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/services?search=planning')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_per_page_is_clamped_and_results_follow_sort_order(): void
    {
        $this->service('Second', ['sort_order' => 2]);
        $this->service('First', ['sort_order' => 1]);

        $this->getJson('/api/services?per_page=100000')->assertOk()->assertJsonPath('meta.per_page', 100);
        $this->getJson('/api/services')->assertOk()->assertJsonPath('data.0.title', 'First');
    }

    public function test_show_returns_the_service_and_hides_inactive_ones_from_the_public(): void
    {
        $this->service('Planning');
        $this->service('Hidden', ['is_active' => false]);

        $this->getJson('/api/services/planning')->assertOk()->assertJsonPath('data.title', 'Planning');
        $this->getJson('/api/services/hidden')->assertNotFound();
        $this->getJson('/api/services/does-not-exist')->assertNotFound();
    }

    public function test_admin_can_see_and_filter_inactive_services(): void
    {
        $this->service('Planning');
        $this->service('Hidden', ['is_active' => false]);

        $admin = User::query()->create(['role' => 'admin', 'name' => 'Admin', 'username' => 'svc-admin', 'email' => 'svc@example.com', 'password' => Hash::make('password')]);

        $this->actingAs($admin)->getJson('/api/services')->assertOk()->assertJsonCount(2, 'data');
        $this->actingAs($admin)->getJson('/api/services?is_active=false')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.title', 'Hidden');
    }
}
