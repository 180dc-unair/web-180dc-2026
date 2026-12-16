<?php

namespace Tests\Feature;

use App\Models\Client;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientApiTest extends TestCase
{
    use RefreshDatabase;

    private function client(string $name, array $overrides = []): Client
    {
        return Client::query()->create($overrides + [
            'name' => $name,
            'slug' => str($name)->slug()->toString(),
            'type' => 'CASE_COLLABORATION',
            'is_featured' => false,
            'sort_order' => 0,
        ]);
    }

    public function test_public_can_list_clients_with_pagination_meta(): void
    {
        $this->client('Alpha Foundation');
        $this->client('Beta Collective');

        $this->getJson('/api/clients?per_page=12')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 12);
    }

    public function test_clients_can_be_filtered_by_type_search_and_featured_flag(): void
    {
        $this->client('Alpha Foundation', ['is_featured' => true]);
        $this->client('Beta Media', ['type' => 'MEDIA_PARTNER']);

        $this->getJson('/api/clients?type=MEDIA_PARTNER')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Beta Media');
        $this->getJson('/api/clients?search=alpha')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/clients?is_featured=true')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Alpha Foundation');
    }

    public function test_public_can_show_a_client_by_slug_and_unknown_slug_is_404(): void
    {
        $this->client('Alpha Foundation');

        $this->getJson('/api/clients/alpha-foundation')->assertOk()->assertJsonPath('data.name', 'Alpha Foundation');
        $this->getJson('/api/clients/does-not-exist')->assertNotFound();
    }
}
