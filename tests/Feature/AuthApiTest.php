<?php

namespace Tests\Feature;

use App\Http\Middleware\UseTokenAuthWhenBearerPresent;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    private function user(string $email = 'buyer@example.com', string $password = 'password123'): User
    {
        return User::query()->create([
            'role' => 'user',
            'name' => 'Buyer',
            'username' => 'buyer-'.substr(md5($email), 0, 6),
            'email' => $email,
            'password' => Hash::make($password),
        ]);
    }

    public function test_user_can_login_and_receives_a_working_bearer_token(): void
    {
        $this->user();

        $response = $this->postJson('/api/auth/login', ['email' => 'buyer@example.com', 'password' => 'password123'])
            ->assertOk()
            ->assertJsonPath('data.user.email', 'buyer@example.com')
            ->assertJsonStructure(['data' => ['token', 'user' => ['id', 'name', 'role']]]);

        $this->withToken($response->json('data.token'))
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'buyer@example.com');
    }

    public function test_login_with_wrong_credentials_is_a_validation_error_not_a_server_error(): void
    {
        $this->user();

        $this->postJson('/api/auth/login', ['email' => 'buyer@example.com', 'password' => 'salah'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');

        $this->postJson('/api/auth/login', ['email' => 'tidak-ada@example.com', 'password' => 'apa-saja'])
            ->assertUnprocessable();
    }

    public function test_register_creates_a_regular_user_and_returns_a_token(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Pembeli Baru',
            'username' => 'pembeli-baru',
            'email' => 'baru@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])
            ->assertCreated()
            ->assertJsonPath('data.user.role', 'user')
            ->assertJsonStructure(['data' => ['token']]);

        $this->assertDatabaseHas('users', ['email' => 'baru@example.com', 'role' => 'user']);
    }

    public function test_register_cannot_self_assign_the_admin_role(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Penyusup',
            'username' => 'penyusup',
            'email' => 'penyusup@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ])->assertCreated();

        $this->assertDatabaseHas('users', ['email' => 'penyusup@example.com', 'role' => 'user']);
    }

    public function test_protected_endpoints_reject_guests_and_revoked_tokens(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/cart')->assertUnauthorized();
        $this->getJson('/api/orders')->assertUnauthorized();

        $user = $this->user();
        $token = $user->createToken('auth-token')->plainTextToken;

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_credential_endpoints_are_rate_limited_per_email_and_ip(): void
    {
        $this->user();

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/auth/login', ['email' => 'buyer@example.com', 'password' => 'salah'])->assertUnprocessable();
        }

        $this->postJson('/api/auth/login', ['email' => 'buyer@example.com', 'password' => 'salah'])->assertStatus(429);
        // Email lain dari IP yang sama memakai bucket berbeda.
        $this->postJson('/api/auth/login', ['email' => 'lain@example.com', 'password' => 'salah'])->assertUnprocessable();
    }

    public function test_bearer_requests_are_token_only_and_never_fall_back_to_a_browser_session(): void
    {
        $middleware = new UseTokenAuthWhenBearerPresent;
        $seen = [];
        $next = function (Request $request) use (&$seen) {
            $seen = ['origin' => $request->headers->has('Origin'), 'referer' => $request->headers->has('Referer')];

            return response('ok');
        };

        // Request ber-Bearer dari origin sendiri: Origin/Referer dibuang agar Sanctum tidak memakai sesi cookie.
        $withBearer = Request::create('/api/cart', 'GET', server: [
            'HTTP_AUTHORIZATION' => 'Bearer abc',
            'HTTP_ORIGIN' => 'http://localhost:8080',
            'HTTP_REFERER' => 'http://localhost:8080/store',
        ]);
        $middleware->handle($withBearer, $next);
        $this->assertSame(['origin' => false, 'referer' => false], $seen);

        // Tanpa Bearer (panel admin berbasis cookie) tetap stateful.
        $cookieOnly = Request::create('/api/admin/orders', 'GET', server: [
            'HTTP_ORIGIN' => 'http://localhost:8080',
            'HTTP_REFERER' => 'http://localhost:8080/admin',
        ]);
        $middleware->handle($cookieOnly, $next);
        $this->assertSame(['origin' => true, 'referer' => true], $seen);
    }

    public function test_middleware_is_registered_before_sanctum_stateful_middleware(): void
    {
        $api = app('router')->getMiddlewareGroups()['api'];
        $tokenOnly = array_search(UseTokenAuthWhenBearerPresent::class, $api, true);
        $stateful = array_search(EnsureFrontendRequestsAreStateful::class, $api, true);

        $this->assertNotFalse($tokenOnly);
        $this->assertNotFalse($stateful);
        $this->assertLessThan($stateful, $tokenOnly);
    }
}
