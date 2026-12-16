<?php

namespace Tests\Feature;

use App\Services\UploadThingMediaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class UploadThingMediaServiceTest extends TestCase
{
    use RefreshDatabase;

    private const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nGQAAAAASUVORK5CYII=';

    private function png(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('bukti.png', base64_decode(self::PNG));
    }

    public function test_it_is_unconfigured_without_a_valid_token(): void
    {
        $service = app(UploadThingMediaService::class);

        $this->assertFalse($service->isConfigured());

        config()->set('services.uploadthing.token', 'bukan-base64-json');
        $this->assertFalse($service->isConfigured());

        config()->set('services.uploadthing.token', base64_encode(json_encode(['apiKey' => 'sk', 'appId' => 'app'])));
        $this->assertFalse($service->isConfigured(), 'Token tanpa region harus ditolak.');

        $this->useUploadThingToken();
        $this->assertTrue($service->isConfigured());
    }

    public function test_it_puts_a_correctly_signed_multipart_request_to_the_regional_ingest_host(): void
    {
        $this->useUploadThingToken('sk_test_secret', 'testapp123', 'sea1');
        Http::fake([
            'https://sea1.ingest.uploadthing.com/*' => Http::response(['ufsUrl' => 'https://testapp123.ufs.sh/f/abc']),
        ]);

        $media = app(UploadThingMediaService::class)->upload($this->png(), 'payment-proofs');

        Http::assertSent(function (Request $request) {
            $parts = parse_url($request->url());
            parse_str($parts['query'], $query);

            // Signature = HMAC-SHA256(apiKey, URL tanpa parameter signature).
            $unsigned = preg_replace('/&signature=.*$/', '', $request->url());
            $expected = 'hmac-sha256='.hash_hmac('sha256', $unsigned, 'sk_test_secret');

            return $request->method() === 'PUT'
                && $parts['scheme'] === 'https'
                && $parts['host'] === 'sea1.ingest.uploadthing.com'
                && $request->isMultipart()
                && ($query['x-ut-identifier'] ?? null) === 'testapp123'
                && ($query['x-ut-file-type'] ?? null) === 'image/png'
                && (int) ($query['x-ut-file-size'] ?? 0) > 0
                && str_starts_with($query['x-ut-file-name'] ?? '', 'payment-proofs-')
                && ($query['expires'] ?? 0) > (microtime(true) * 1000)
                && hash_equals($expected, $query['signature'] ?? '')
                && ! str_contains($request->url(), 'sk_test_secret');
        });

        $this->assertSame('https://testapp123.ufs.sh/f/abc', $media->url);
        $this->assertGreaterThanOrEqual(12 + 36, strlen($media->file_id));
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9]+$/', $media->file_id, 'File key harus aman dipakai di path URL.');
        $this->assertDatabaseHas('media_assets', ['id' => $media->id, 'url' => $media->url]);
    }

    public function test_each_upload_gets_a_unique_file_key(): void
    {
        $this->useUploadThingToken();
        Http::fake(['*' => Http::response(['ufsUrl' => 'https://testapp123.ufs.sh/f/x'])]);

        $service = app(UploadThingMediaService::class);

        $this->assertNotSame(
            $service->upload($this->png())->file_id,
            $service->upload($this->png())->file_id,
        );
    }

    public function test_it_rejects_a_returned_url_outside_the_allowed_hosts(): void
    {
        $this->useUploadThingToken();
        Http::fake(['*' => Http::response(['ufsUrl' => 'https://evil.example.com/f/abc'])]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('whitelist');

        app(UploadThingMediaService::class)->upload($this->png());
    }

    public function test_upstream_errors_do_not_leak_the_signed_url(): void
    {
        $this->useUploadThingToken('sk_test_secret');
        Http::fake(['*' => Http::response(['error' => 'forbidden'], 403)]);

        try {
            app(UploadThingMediaService::class)->upload($this->png());
            $this->fail('Exception diharapkan.');
        } catch (RuntimeException $exception) {
            $this->assertStringContainsString('403', $exception->getMessage());
            $this->assertStringNotContainsString('signature', $exception->getMessage());
            $this->assertStringNotContainsString('sk_test_secret', $exception->getMessage());
            $this->assertStringNotContainsString('ingest.uploadthing.com', $exception->getMessage());
        }
    }

    public function test_it_refuses_to_upload_when_unconfigured(): void
    {
        Http::fake();

        $this->expectException(RuntimeException::class);

        try {
            app(UploadThingMediaService::class)->upload($this->png());
        } finally {
            Http::assertNothingSent();
        }
    }
}
