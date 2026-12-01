<?php

namespace Tests\Feature;

use Tests\TestCase;

class PwaTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_manifest_is_installable(): void
    {
        $manifest = $this->get('/manifest.webmanifest')->assertOk()->assertHeader('Content-Type', 'application/manifest+json')
            ->assertJsonPath('display', 'standalone')->assertJsonPath('start_url', '/app')->json();

        $this->assertSame(['any', 'any', 'maskable', 'maskable'], array_column($manifest['icons'], 'purpose'));

        foreach ($manifest['icons'] as $icon) {
            $this->assertSame($icon['sizes'], implode('x', array_slice(getimagesize(public_path($icon['src'])), 0, 2)));
        }
    }

    public function test_service_worker_is_rendered_with_root_scope(): void
    {
        $response = $this->get('/sw.js')->assertOk()->assertHeader('Service-Worker-Allowed', '/');

        $this->assertStringStartsWith('application/javascript', $response->headers->get('Content-Type'));
        $this->assertStringNotContainsString('__VERSION__', $response->getContent());
        $this->assertStringNotContainsString('__PRECACHE__', $response->getContent());
        $this->assertStringContainsString('/offline.html', $response->getContent());
    }

    public function test_client_routes_return_the_shell_while_unknown_api_paths_do_not(): void
    {
        foreach (['/', '/app', '/tasks', '/invite/some-token', '/reset-password'] as $path) {
            $this->get($path)->assertOk()->assertSee('id="app"', false)->assertHeader('X-Frame-Options', 'DENY');
        }

        $this->get('/api/v1/unknown')->assertNotFound()->assertJsonStructure(['message']);
        $this->get('/up')->assertOk();
    }
}
