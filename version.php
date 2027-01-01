<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');

$fallback = [
    'versionCode' => 1,
    'versionName' => '1.0.0',
    'downloadUrl' => 'release/app-release.apk',
    'notes' => '首个发布版本',
    'releaseDate' => null,
    'history' => [],
];

$payload = $fallback;

$file = __DIR__ . '/version.json';
if (is_file($file) && is_readable($file)) {
    $raw = file_get_contents($file);
    if ($raw !== false) {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) {
            $payload = array_merge($fallback, $decoded);
        }
    }
}

$apk = __DIR__ . '/app/release/app-release.apk';
if (is_file($apk)) {
    $payload['apkSize'] = filesize($apk);
    $payload['apkModified'] = gmdate('c', (int) filemtime($apk));
} else {
    $payload['apkSize'] = null;
    $payload['apkModified'] = null;
}

echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);