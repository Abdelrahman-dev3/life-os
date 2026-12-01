<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\File;

class PwaController extends Controller
{
    private const STATIC_FILES = ['/offline.html', '/appearance.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png'];

    public function manifest(): JsonResponse
    {
        $icon = fn (string $name, string $sizes, string $purpose = 'any'): array => ['src' => "/icons/{$name}.png", 'sizes' => $sizes, 'type' => 'image/png', 'purpose' => $purpose];
        $shortcut = fn (string $name, string $url): array => ['name' => $name, 'url' => $url, 'icons' => [$icon('icon-192', '192x192')]];

        return response()->json([
            'id' => '/app',
            'name' => 'LIFE OS — نظامك الشخصي',
            'short_name' => 'LIFE OS',
            'description' => 'مساحة شخصية ذكية لتنظيم المهام والحياة والتقدم.',
            'lang' => 'ar',
            'dir' => 'rtl',
            'start_url' => '/app',
            'scope' => '/',
            'display' => 'standalone',
            'background_color' => '#f8f9ff',
            'theme_color' => '#5b45e8',
            'categories' => ['productivity', 'lifestyle'],
            'icons' => [$icon('icon-192', '192x192'), $icon('icon-512', '512x512'), $icon('maskable-192', '192x192', 'maskable'), $icon('maskable-512', '512x512', 'maskable')],
            'shortcuts' => [$shortcut('مهامي', '/tasks'), $shortcut('لوحة القيادة', '/app'), $shortcut('خططي', '/plan')],
        ])->header('Content-Type', 'application/manifest+json');
    }

    /**
     * The worker is rendered from the Vite manifest, so every deploy gets its own
     * cache version and precache list without a build step of its own.
     */
    public function serviceWorker(): Response
    {
        $manifestPath = public_path('build/manifest.json');
        $assets = [];

        if (File::exists($manifestPath)) {
            foreach (File::json($manifestPath) as $chunk) {
                $assets = [...$assets, $chunk['file'], ...($chunk['css'] ?? []), ...($chunk['assets'] ?? [])];
            }
        }

        $precache = [...self::STATIC_FILES, ...array_map(fn (string $file): string => "/build/{$file}", array_values(array_unique(array_filter($assets, fn (string $file): bool => ! str_ends_with($file, '.woff')))))];
        $template = File::get(resource_path('js/pwa/service-worker.js'));
        $version = substr(hash('sha256', $template.json_encode($precache).view('app')->render()), 0, 12);

        return response(str_replace(['__VERSION__', '"__PRECACHE__"'], [$version, json_encode($precache, JSON_UNESCAPED_SLASHES)], $template))
            ->header('Content-Type', 'application/javascript; charset=utf-8')
            ->header('Cache-Control', 'no-cache')
            ->header('Service-Worker-Allowed', '/');
    }
}
