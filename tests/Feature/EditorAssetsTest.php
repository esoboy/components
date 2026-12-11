<?php

declare(strict_types=1);

namespace Esoboy\Ui\Tests\Feature;

use Esoboy\Ui\Support\UiAssets;
use Esoboy\Ui\Tests\TestCase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

final class EditorAssetsTest extends TestCase
{
    protected function defineEnvironment($app): void
    {
        parent::defineEnvironment($app);

        $app->usePublicPath(Storage::fake('editor-public')->path(''));
    }

    public function test_serves_prebuilt_editor_assets_without_publication_and_rejects_other_files(): void
    {
        URL::useAssetOrigin('https://assets.example.test');

        foreach ([
            'editor.css' => 'text/css; charset=utf-8',
            'editor.js' => 'text/javascript; charset=utf-8',
        ] as $file => $contentType) {
            $source = UiAssets::path($file);
            $version = UiAssets::version($file);
            $url = route('esoboy.ui.asset', ['file' => $file, 'version' => $version]);

            $this->assertSame($url, UiAssets::url($file));

            $response = $this->get($url)
                ->assertOk()
                ->assertHeader('Content-Type', $contentType);

            $this->assertSame(realpath($source), $response->getFile()->getRealPath());
            $this->assertTrue($response->isImmutable());

            $this->get($url, ['If-None-Match' => (string) $response->getEtag()])->assertStatus(304);
            $this->get(route('esoboy.ui.asset', ['file' => $file, 'version' => 'outdated']))->assertNotFound();
            $this->assertFileDoesNotExist(public_path(UiAssets::PUBLIC_DIRECTORY.'/'.$file));
        }

        $this->get(route('esoboy.ui.asset', ['file' => 'ui.css', 'version' => 'anything']))->assertNotFound();
        $this->get(route('esoboy.ui.asset', ['file' => 'ui.js', 'version' => 'anything']))->assertNotFound();
        $this->get(route('esoboy.ui.asset', ['file' => 'catalog.php', 'version' => 'anything']))->assertNotFound();
    }

    public function test_publishes_only_editor_assets_and_falls_back_to_package_route_when_stale(): void
    {
        URL::useAssetOrigin('https://assets.example.test');

        $packageUrls = [
            'editor.css' => UiAssets::url('editor.css'),
            'editor.js' => UiAssets::url('editor.js'),
        ];

        $this->artisan('vendor:publish', ['--tag' => 'ui-assets'])->assertSuccessful();

        $this->assertFileDoesNotExist(public_path(UiAssets::PUBLIC_DIRECTORY.'/ui.css'));
        $this->assertFileDoesNotExist(public_path(UiAssets::PUBLIC_DIRECTORY.'/ui.js'));

        foreach ($packageUrls as $file => $packageUrl) {
            $published = public_path(UiAssets::PUBLIC_DIRECTORY.'/'.$file);
            $this->assertFileEquals(UiAssets::path($file), $published);
            $this->assertSame(
                'https://assets.example.test/vendor/esoboy/ui/'.$file.'?v='.UiAssets::version($file),
                UiAssets::url($file),
            );

            file_put_contents($published, 'stale content');
            $this->assertSame($packageUrl, UiAssets::url($file));
        }
    }
}
