<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    public function createApplication()
    {
        foreach ([
            'APP_ENV' => 'testing',
            'BCRYPT_ROUNDS' => '4',
            'CACHE_STORE' => 'array',
            'DB_CONNECTION' => 'sqlite',
            'DB_DATABASE' => ':memory:',
            'DB_URL' => '',
            'MAIL_MAILER' => 'array',
            'QUEUE_CONNECTION' => 'sync',
            'SESSION_DRIVER' => 'array',
            // Jangan pernah memakai kredensial nyata dari .env saat testing.
            'UPLOADTHING_TOKEN' => '',
            'MIDTRANS_SERVER_KEY' => '',
        ] as $key => $value) {
            putenv("{$key}={$value}");
            $_ENV[$key] = $value;
            $_SERVER[$key] = $value;
        }

        return parent::createApplication();
    }

    /**
     * Pasang token UploadThing palsu (format asli: base64 dari JSON apiKey/appId/regions).
     */
    protected function useUploadThingToken(string $apiKey = 'sk_test_secret', string $appId = 'testapp123', string $region = 'sea1'): void
    {
        config()->set('services.uploadthing.token', base64_encode(json_encode([
            'apiKey' => $apiKey,
            'appId' => $appId,
            'regions' => [$region],
        ])));
    }
}
