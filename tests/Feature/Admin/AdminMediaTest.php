<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AdminMediaTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_uploadthing_media_and_receive_media_asset_id(): void
    {
        $this->useUploadThingToken();

        Http::fake([
            'https://sea1.ingest.uploadthing.com/*' => Http::response([
                'ufsUrl' => 'https://testapp123.ufs.sh/f/cover-key',
                'url' => 'https://utfs.io/f/cover-key',
                'appUrl' => 'https://utfs.io/a/testapp123/cover-key',
                'fileHash' => 'abc123',
            ], 200),
        ]);

        $admin = User::query()->create([
            'role' => 'admin',
            'name' => 'Media Admin',
            'username' => 'media-admin',
            'email' => 'media@example.com',
            'password' => Hash::make('password'),
        ]);

        $response = $this->actingAs($admin)->post('/api/admin/media', [
            'file' => UploadedFile::fake()->createWithContent(
                'cover.png',
                base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nGQAAAAASUVORK5CYII='),
            ),
            'purpose' => 'articles',
        ], ['Accept' => 'application/json']);

        $response
            ->assertCreated()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.url', 'https://testapp123.ufs.sh/f/cover-key');

        $this->assertDatabaseHas('media_assets', [
            'url' => 'https://testapp123.ufs.sh/f/cover-key',
        ]);

        Http::assertSentCount(1);
    }

    public function test_media_upload_reports_unconfigured_uploadthing(): void
    {
        Http::fake();

        $admin = User::query()->create([
            'role' => 'admin',
            'name' => 'Unconfigured Admin',
            'username' => 'unconfigured-admin',
            'email' => 'unconfigured@example.com',
            'password' => Hash::make('password'),
        ]);

        $this->actingAs($admin)
            ->post('/api/admin/media', [
                'file' => UploadedFile::fake()->image('cover.png'),
                'purpose' => 'articles',
            ], ['Accept' => 'application/json'])
            ->assertStatus(503)
            ->assertJsonPath('status', 'error');

        Http::assertNothingSent();
    }

    public function test_media_upload_requires_an_admin_and_valid_image(): void
    {
        $this->post('/api/admin/media', [], ['Accept' => 'application/json'])->assertUnauthorized();

        $admin = User::query()->create([
            'role' => 'admin',
            'name' => 'Validation Admin',
            'username' => 'validation-admin',
            'email' => 'validation@example.com',
            'password' => Hash::make('password'),
        ]);

        $this->actingAs($admin)
            ->post('/api/admin/media', [
                'file' => UploadedFile::fake()->create('document.pdf', 10, 'application/pdf'),
                'purpose' => 'articles',
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('file');
    }
}
