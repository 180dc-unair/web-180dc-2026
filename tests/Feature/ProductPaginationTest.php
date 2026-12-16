<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductPaginationTest extends TestCase
{
    use RefreshDatabase;

    private function products(int $count, string $status = 'active'): void
    {
        foreach (range(1, $count) as $index) {
            Product::query()->create([
                'title' => "Produk {$index} {$status}",
                'slug' => "produk-{$index}-{$status}",
                'type' => 'digital',
                'status' => $status,
                'price' => 1000 * $index,
                'stock' => 0,
            ]);
        }
    }

    public function test_per_page_returns_a_page_with_meta_and_without_it_the_full_list_is_unchanged(): void
    {
        $this->products(15);

        $this->getJson('/api/products?per_page=12')
            ->assertOk()
            ->assertJsonCount(12, 'data')
            ->assertJsonPath('meta.total', 15)
            ->assertJsonPath('meta.per_page', 12)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson('/api/products?per_page=12&page=2')->assertOk()->assertJsonCount(3, 'data')->assertJsonPath('meta.current_page', 2);

        $all = $this->getJson('/api/products')->assertOk()->assertJsonCount(15, 'data');
        $this->assertArrayNotHasKey('meta', $all->json());
    }

    public function test_pages_never_repeat_or_skip_products_even_with_identical_timestamps(): void
    {
        $this->products(14);
        Product::query()->update(['created_at' => now()->startOfSecond()]);

        $first = collect($this->getJson('/api/products?per_page=5&page=1')->json('data'))->pluck('id');
        $second = collect($this->getJson('/api/products?per_page=5&page=2')->json('data'))->pluck('id');
        $third = collect($this->getJson('/api/products?per_page=5&page=3')->json('data'))->pluck('id');

        $this->assertCount(14, $first->merge($second)->merge($third)->unique());
    }

    public function test_per_page_is_clamped_and_inactive_products_stay_hidden_from_the_public(): void
    {
        $this->products(3);
        $this->products(2, 'inactive');

        $this->getJson('/api/products?per_page=100000')->assertOk()->assertJsonPath('meta.per_page', 100)->assertJsonPath('meta.total', 3);
        $this->getJson('/api/products?per_page=0')->assertOk()->assertJsonPath('meta.per_page', 1);
    }

    public function test_filters_still_apply_when_paginating(): void
    {
        $this->products(6);
        Product::query()->where('slug', 'produk-1-active')->update(['is_best_seller' => true]);

        $this->getJson('/api/products?per_page=12&is_best_seller=true')->assertOk()->assertJsonPath('meta.total', 1);
    }
}
