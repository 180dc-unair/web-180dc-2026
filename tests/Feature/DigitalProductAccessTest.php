<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class DigitalProductAccessTest extends TestCase
{
    use RefreshDatabase;

    private const FILE_URL = 'https://files.example.com/private/casebook.pdf';

    private function user(string $role = 'user'): User
    {
        return User::query()->create([
            'role' => $role,
            'name' => ucfirst($role),
            'username' => $role.'-'.Str::random(8),
            'email' => $role.'-'.Str::random(8).'@example.com',
            'password' => Hash::make('password'),
        ]);
    }

    private function digitalProduct(): Product
    {
        return Product::query()->create([
            'title' => 'Casebook',
            'slug' => 'casebook-'.Str::random(6),
            'type' => 'digital',
            'status' => 'active',
            'price' => 75000,
            'stock' => 0,
            'digital_file_url' => self::FILE_URL,
        ]);
    }

    private function orderFor(User $user, Product $product, string $status): Order
    {
        $order = Order::query()->create([
            'user_id' => $user->id,
            'order_number' => 'ORD-'.strtoupper(Str::random(8)),
            'status' => $status,
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'subtotal_amount' => 75000,
            'total_amount' => 75000,
            'currency' => 'IDR',
            'expired_at' => now()->addHours(24),
        ]);
        OrderItem::query()->create([
            'order_id' => $order->id,
            'product_id' => $product->id,
            'item_type' => 'product',
            'name' => $product->title,
            'quantity' => 1,
            'unit_price' => 75000,
            'total_price' => '75000.00',
        ]);

        return $order;
    }

    public function test_guests_never_receive_the_digital_file_url(): void
    {
        $product = $this->digitalProduct();

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonMissingPath('data.0.digital_file_url');

        $this->getJson("/api/products/{$product->slug}")
            ->assertOk()
            ->assertJsonMissingPath('data.digital_file_url');

        $this->assertStringNotContainsString(self::FILE_URL, $this->getJson('/api/products')->getContent());
    }

    public function test_regular_users_never_receive_the_digital_file_url(): void
    {
        $product = $this->digitalProduct();

        $this->actingAs($this->user())
            ->getJson("/api/products/{$product->slug}")
            ->assertOk()
            ->assertJsonMissingPath('data.digital_file_url');
    }

    public function test_admins_can_still_read_the_digital_file_url(): void
    {
        $product = $this->digitalProduct();

        $this->actingAs($this->user('admin'))
            ->getJson("/api/products/{$product->slug}")
            ->assertOk()
            ->assertJsonPath('data.digital_file_url', self::FILE_URL);
    }

    public function test_buyer_gets_a_download_url_only_after_the_order_is_paid(): void
    {
        $buyer = $this->user();
        $product = $this->digitalProduct();
        $order = $this->orderFor($buyer, $product, 'pending');

        $this->actingAs($buyer)->getJson("/api/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.items.0.download_url', null);

        $order->update(['status' => 'paid', 'paid_at' => now()]);

        $this->actingAs($buyer)->getJson("/api/orders/{$order->id}")
            ->assertOk()
            ->assertJsonPath('data.items.0.download_url', self::FILE_URL);
    }

    public function test_download_url_is_not_exposed_on_cancelled_or_expired_orders(): void
    {
        $buyer = $this->user();
        $product = $this->digitalProduct();

        foreach (['cancelled', 'expired'] as $status) {
            $order = $this->orderFor($buyer, $product, $status);

            $this->actingAs($buyer)->getJson("/api/orders/{$order->id}")
                ->assertOk()
                ->assertJsonPath('data.items.0.download_url', null);
        }
    }

    public function test_another_user_cannot_read_a_paid_order_download_url(): void
    {
        $order = $this->orderFor($this->user(), $this->digitalProduct(), 'paid');

        $this->actingAs($this->user())->getJson("/api/orders/{$order->id}")->assertNotFound();
    }
}
