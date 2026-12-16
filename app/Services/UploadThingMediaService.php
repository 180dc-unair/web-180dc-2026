<?php

namespace App\Services;

use App\Models\MediaAsset;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;
use Sqids\Sqids;

/**
 * Server-side upload ke UploadThing lewat presigned ingest URL.
 *
 * Alur mengikuti https://docs.uploadthing.com/uploading-files (Server Side Uploads):
 * token -> file key (Sqids) -> signed URL (HMAC-SHA256) -> PUT multipart.
 */
class UploadThingMediaService
{
    private const SIGNED_URL_TTL_SECONDS = 300;

    private const SIGNATURE_PREFIX = 'hmac-sha256=';

    public function isConfigured(): bool
    {
        return $this->credentials() !== null;
    }

    /**
     * @throws RuntimeException
     */
    public function upload(UploadedFile $file, string $purpose = 'general'): MediaAsset
    {
        $credentials = $this->credentials();

        if ($credentials === null) {
            throw new RuntimeException('UploadThing belum dikonfigurasi.');
        }

        $extension = preg_replace('/[^a-z0-9]/', '', strtolower((string) ($file->guessExtension() ?: 'jpg'))) ?: 'jpg';
        $slug = preg_replace('/[^a-z0-9-]/', '', strtolower($purpose)) ?: 'general';
        $fileName = $slug.'-'.Str::uuid()->toString().'.'.$extension;
        $mimeType = $file->getMimeType() ?: 'application/octet-stream';
        $key = $this->generateKey($credentials['app_id']);

        $signedUrl = $this->signedUrl($credentials, $key, [
            'x-ut-identifier' => $credentials['app_id'],
            'x-ut-file-name' => $fileName,
            'x-ut-file-size' => (int) $file->getSize(),
            'x-ut-file-type' => $mimeType,
            'x-ut-content-disposition' => 'inline',
        ]);

        try {
            $response = Http::acceptJson()
                ->timeout(60)
                ->attach('file', $file->get(), $fileName, ['Content-Type' => $mimeType])
                ->put($signedUrl)
                ->throw();
        } catch (RequestException $exception) {
            // Pesan bawaan memuat URL bertanda tangan; jangan ikut ke log.
            throw new RuntimeException('Upload ke UploadThing gagal (HTTP '.$exception->response->status().').');
        } catch (ConnectionException) {
            throw new RuntimeException('UploadThing tidak dapat dihubungi.');
        }

        $url = $response->json('ufsUrl') ?? $response->json('url');

        if (! is_string($url) || $url === '') {
            throw new RuntimeException('Respons UploadThing tidak lengkap.');
        }

        $this->assertAllowedUrl($url, $credentials['app_id']);

        return MediaAsset::query()->create([
            'file_id' => $key,
            'url' => $url,
        ]);
    }

    /**
     * UPLOADTHING_TOKEN adalah base64 dari JSON {apiKey, appId, regions[]}.
     *
     * @return array{api_key: string, app_id: string, region: string}|null
     */
    private function credentials(): ?array
    {
        $token = trim((string) config('services.uploadthing.token'));

        if ($token === '') {
            return null;
        }

        $decoded = base64_decode($token, true);
        $payload = $decoded === false ? null : json_decode($decoded, true);

        $apiKey = is_array($payload) ? ($payload['apiKey'] ?? null) : null;
        $appId = is_array($payload) ? ($payload['appId'] ?? null) : null;
        $region = is_array($payload) && is_array($payload['regions'] ?? null) ? ($payload['regions'][0] ?? null) : null;

        if (! is_string($apiKey) || $apiKey === ''
            || ! is_string($appId) || ! preg_match('/^[a-z0-9]+$/i', $appId)
            || ! is_string($region) || ! preg_match('/^[a-z0-9]+$/i', $region)) {
            return null;
        }

        return ['api_key' => $apiKey, 'app_id' => $appId, 'region' => $region];
    }

    /**
     * Key = Sqids(appId, minLength 12) + seed unik yang aman dipakai di URL.
     */
    private function generateKey(string $appId): string
    {
        $sqids = new Sqids($this->shuffle(Sqids::DEFAULT_ALPHABET, $appId), 12);

        return $sqids->encode([abs($this->hash($appId))]).bin2hex(random_bytes(18));
    }

    /**
     * Port dari `Hash.string` (djb2 varian effect) yang dipakai SDK UploadThing.
     */
    private function hash(string $value): int
    {
        $h = 5381;

        for ($i = strlen($value) - 1; $i >= 0; $i--) {
            $h = (($h * 33) ^ ord($value[$i])) & 0xFFFFFFFF;
        }

        $h = ($h & 0xBFFFFFFF) | (($h >> 1) & 0x40000000);

        return $h >= 0x80000000 ? $h - 0x100000000 : $h;
    }

    private function shuffle(string $alphabet, string $seed): string
    {
        $chars = str_split($alphabet);
        $count = count($chars);
        $seedNumber = $this->hash($seed);

        for ($i = 0; $i < $count; $i++) {
            $j = (($seedNumber % ($i + 1)) + $i) % $count;
            [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]];
        }

        return implode('', $chars);
    }

    /**
     * @param  array{api_key: string, app_id: string, region: string}  $credentials
     * @param  array<string, string|int>  $params
     */
    private function signedUrl(array $credentials, string $key, array $params): string
    {
        $query = http_build_query(
            ['expires' => (int) (microtime(true) * 1000) + self::SIGNED_URL_TTL_SECONDS * 1000] + $params,
            '',
            '&',
            PHP_QUERY_RFC3986,
        );

        $url = "https://{$credentials['region']}.ingest.uploadthing.com/{$key}?{$query}";
        $signature = self::SIGNATURE_PREFIX.hash_hmac('sha256', $url, $credentials['api_key']);

        return $url.'&signature='.rawurlencode($signature);
    }

    private function assertAllowedUrl(string $url, string $appId): void
    {
        $parts = parse_url($url);
        $host = strtolower((string) ($parts['host'] ?? ''));
        $allowed = array_map('strtolower', [
            strtolower($appId).'.ufs.sh',
            'utfs.io',
            ...(array) config('services.uploadthing.allowed_url_hosts', []),
        ]);

        if (($parts['scheme'] ?? '') !== 'https' || $host === '' || ! in_array($host, $allowed, true)) {
            throw new RuntimeException('URL media tidak termasuk whitelist.');
        }
    }
}
