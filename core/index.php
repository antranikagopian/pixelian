<?php
declare(strict_types=1);

/**
 * Application entry point with server-rendered HTML,
 * configuration inlining, and client startup.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

date_default_timezone_set('UTC');

header('Content-Type: text/html; charset=utf-8');

/* HELPERS */

/**
 * Pixel layout calculation shared with js/core/pixels.js.
 *
 * @param int $len - Flat pattern length.
 * @param int $override - Column override when positive.
 * @return array{0:int, 1:int} Column and row counts.
 */
function computePixelLayout(int $len, int $override = 0): array
{
    if ($override > 0)
    {
        return [$override, max(1, (int) ceil($len / $override))];
    }
    $sqrt = (int) round(sqrt($len));
    if ($sqrt > 0 && $sqrt * $sqrt === $len && $sqrt <= 16)
    {
        return [$sqrt, $sqrt];
    }
    if ($len > 7 && $len % 7 === 0)
    {
        return [7, intdiv($len, 7)];
    }
    if ($len <= 7)
    {
        return [$len, 1];
    }
    return [7, (int) ceil($len / 7)];
}

/**
 * Normalize named pixel patterns and optional column overrides.
 * Skip invalid entries and normalize values to 0 or 1.
 *
 * @param mixed $raw - Configured pixel patterns.
 * @return array<string, array{pattern:int[], cols:int, rows:int}>
 */
function normalizePixelPatterns($raw): array
{
    if (!is_array($raw)) return [];

    $normalizedPatterns = [];
    foreach ($raw as $name => $entry)
    {
        if (!is_string($name) || !preg_match('/^[a-z0-9_-]+$/i', $name)) continue;

        $pattern = null;
        $override = 0;
        if (is_array($entry) && array_key_exists('pattern', $entry))
        {
            if (!is_array($entry['pattern'])) continue;
            $pattern = $entry['pattern'];
            $override = isset($entry['cols']) ? (int) $entry['cols'] : 0;
        }
        elseif (is_array($entry))
        {
            $pattern = $entry;
        }
        if (!is_array($pattern) || count($pattern) === 0) continue;

        $normalizedPattern = array_values(array_map(fn($v) => $v ? 1 : 0, $pattern));
        [$patternCols, $patternRows] = computePixelLayout(count($normalizedPattern), $override);
        $normalizedPatterns[$name] = [
            'pattern' => $normalizedPattern,
            'cols' => $patternCols,
            'rows' => $patternRows
        ];
    }
    return $normalizedPatterns;
}


/* CORE METADATA */

$coreConfigPath = __DIR__ . '/js/core/config.js';
$coreVersion = '0.0.0';
$coreBuildDate = '';

if (is_readable($coreConfigPath))
{
    $raw = @file_get_contents($coreConfigPath);

    if ($raw !== false)
    {
        if (preg_match('/CORE_VERSION\s*=\s*[\'"]([^\'"]+)[\'"]/', $raw, $matches))
        {
            $coreVersion = $matches[1];
        }

        if (preg_match('/CORE_BUILD_DATE\s*=\s*[\'"](\d{8})[\'"]/', $raw, $matches))
        {
            $buildDate = $matches[1];

            if (checkdate((int) substr($buildDate, 4, 2), (int) substr($buildDate, 6, 2), (int) substr($buildDate, 0, 4)))
            {
                $coreBuildDate = $buildDate;
            }
        }
    }
}

/* PLACEHOLDERS */

$pixelianName = 'Pixelian';
$nextYearTimestamp = strtotime('+1 year');

$corePlaceholders = [
    '{pixelianName}' => $pixelianName,
    '{pixelianNameLower}' => strtolower($pixelianName),
    '{pixelianVersion}' => $coreVersion,
    '{pixelianBuildDate}' => $coreBuildDate,
    '{year}' => date('Y'),
    '{nextYearDate}' => date('Ymd', $nextYearTimestamp),
    '{nextYearDateTime}' => date('YmdHis', $nextYearTimestamp)
];

$globalPlaceholders = [];
$placeholdersPath = __DIR__ . '/data/placeholders.json';

if (is_readable($placeholdersPath))
{
    $placeholderRaw = @file_get_contents($placeholdersPath);
    $placeholderData = $placeholderRaw !== false
        ? json_decode($placeholderRaw, true)
        : null;

    if (is_array($placeholderData))
    {
        foreach ($placeholderData as $token => $value)
        {
            if (is_string($token) && is_string($value))
            {
                $globalPlaceholders[$token] = $value;
            }
        }
    }
}

// Built-in placeholders take precedence over configured values.
$basePlaceholders = $corePlaceholders + $globalPlaceholders;

/* SITE DATA */

$siteDataPath = __DIR__ . '/data/site.json';
$siteData = [];

if (is_readable($siteDataPath))
{
    $raw = @file_get_contents($siteDataPath);
    $parsed = $raw !== false ? json_decode($raw, true) : null;

    if (is_array($parsed))
    {
        $siteData = $parsed;
    }
}

// Resolve copyright independently of JavaScript initialization.
$fallbackCopyright = $siteData['copyright'] ?? '&copy; {year} YourCopyright';

if (!is_string($fallbackCopyright))
{
    $fallbackCopyright = '&copy; {year} YourCopyright';
}

$fallbackCopyright = trim(html_entity_decode(
    strip_tags(strtr($fallbackCopyright, $basePlaceholders)),
    ENT_QUOTES | ENT_HTML5,
    'UTF-8'
));

/* STORAGE */

$fallbackAttribution = $siteData['attribution'] ?? '';

if (($siteData['showAttribution'] ?? true) === false || !is_string($fallbackAttribution))
{
    $fallbackAttribution = '';
}

$fallbackAttribution = trim(strtr($fallbackAttribution, $basePlaceholders));

/* STORAGE */

$storageId = $siteData['storageId'] ?? null;

if (is_string($storageId) && preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $storageId))
{
    $storagePrefix = 'pixelian:' . $storageId . ':';
}
else
{
    // Legacy installation ID fallback.
    $entryPath = $_SERVER['SCRIPT_NAME'] ?? '/index.php';
    $storagePrefix = 'pixelian:path:' . rawurlencode(dirname($entryPath)) . ':';
}

/* MAINTENANCE */

$maintenanceConfig = $siteData['maintenance'] ?? [];
if (!is_array($maintenanceConfig))
{
    $maintenanceConfig = [];
}

$maintenance = [
    'enabled' => ($maintenanceConfig['enabled'] ?? false) === true,
    'setAt' => $maintenanceConfig['setAt'] ?? null,
    'modifiedAt' => $maintenanceConfig['modifiedAt'] ?? null,
    'message' => $maintenanceConfig['message'] ?? '',
    'refresh' => $maintenanceConfig['refresh'] ?? null
];

$maintenanceEnabled = $maintenance['enabled'];
$siteSchemaValid = ($siteData['schemaVersion'] ?? null) === 3;

if (($_GET['maintenanceStatus'] ?? null) === '1')
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');

    if (!$siteSchemaValid)
    {
        http_response_code(503);
        echo '{}';
        exit;
    }

    echo json_encode(
        $maintenance,
        JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR
    );
    exit;
}

if ($maintenanceEnabled)
{
    http_response_code(503);
    header('Cache-Control: no-store');
}

$pixelPatterns = normalizePixelPatterns(
    $siteData['pixelPatterns'] ?? null
);

if (!isset($pixelPatterns['default']))
{
    $pixelPatterns['default'] = [
        'pattern' => [1,1,1,1,1,1,1],
        'cols' => 7,
        'rows' => 1
    ];
}

$pixelPattern = $pixelPatterns['default']['pattern'];
$pixelCols = $pixelPatterns['default']['cols'];
$pixelRows = $pixelPatterns['default']['rows'];

/* MODULE CONFIG */

$modulesPath = __DIR__ . '/data/modules.json';
$rawModules = ['card'];
$modulePlaceholders = [];

$raw = @file_get_contents($modulesPath);

if ($raw !== false)
{
    $parsed = json_decode($raw, true);

    if (is_array($parsed['modules'] ?? null))
    {
        $rawModules = $parsed['modules'];
    }
}

/* ACTIVE MODULES */

$activeModules = [];

foreach ($rawModules as $entry)
{
    $name = is_array($entry) ? ($entry['name'] ?? null) : $entry;

    if (!is_string($name) || !preg_match('/^[a-z0-9_-]+$/i', $name))
    {
        continue;
    }

    if (in_array($name, ['site', 'modules', 'placeholders'], true))
    {
        continue;
    }

    if (in_array($name, $activeModules, true))
    {
        continue;
    }

    $activeModules[] = $name;

    $rawPlaceholders = is_array($entry)
        ? ($entry['placeholders'] ?? null)
        : null;

    if (!is_array($rawPlaceholders)) continue;

    $filtered = [];

    foreach ($rawPlaceholders as $token => $value)
    {
        if (!is_string($token)) continue;

        if (is_string($value) || is_numeric($value))
        {
            $filtered[$token] = strval($value);
        }
    }

    if ($filtered)
    {
        $modulePlaceholders[$name] = $filtered;
    }
}

/* UPDATES */

$updatesConfig = $siteData['updates'] ?? [];
if (!is_array($updatesConfig)) $updatesConfig = [];

$updates =
[
    'enabled' => ($updatesConfig['enabled'] ?? true) !== false,
    'autoRefresh' => ($updatesConfig['autoRefresh'] ?? true) !== false
];

$assetPrefix = '';
$deploymentFingerprint = null;

if (($_SERVER['PIXELIAN_RELEASE_ASSETS'] ?? '') === '1' && is_file(__DIR__ . '/.build.json'))
{
    $release = basename(__DIR__);

    if (preg_match('/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/D', $release))
    {
        $assetPrefix = '/_release/' . $release;
        $deploymentFingerprint = hash('sha256', 'release:' . $release);
    }
}
elseif ($coreVersion !== '0.0.0')
{
    $deploymentFingerprint = hash('sha256', 'core:' . $coreVersion);
}

if ($maintenanceEnabled || !$siteSchemaValid)
{
    $deploymentFingerprint = null;
}

if (($_GET['versionStatus'] ?? null) === '1')
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');

    if ($deploymentFingerprint === null)
    {
        http_response_code(503);
        echo '{}';
        exit;
    }

    echo json_encode($updates + ['fingerprint' => $deploymentFingerprint], JSON_THROW_ON_ERROR);
    exit;
}

if ($maintenanceEnabled)
{
    $activeModules = [];
}
?>
<!DOCTYPE html>
<html lang="en" data-storage-prefix="<?= htmlspecialchars($storagePrefix, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>" data-asset-prefix="<?= htmlspecialchars($assetPrefix, ENT_QUOTES, 'UTF-8') ?>" data-deployment-fingerprint="<?= htmlspecialchars($deploymentFingerprint ?? '', ENT_QUOTES, 'UTF-8') ?>">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>YourProject - YourTagline</title>
    <meta name="description" content="YourDescription" />
    <meta name="keywords" content="YourKeywords" />
    <meta name="author" content="YourAuthor" />
    <meta name="robots" content="index, follow" />
    <meta name="generator" content="Pixelian <?php echo htmlspecialchars($coreVersion, ENT_QUOTES); ?>" />
    <link rel="canonical" href="https://YourDomain" />

    <!-- OPEN GRAPH -->
    <meta property="og:title" content="YourProject - YourTagline" />
    <meta property="og:description" content="YourDescription" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://YourDomain" />
    <meta property="og:site_name" content="YourProject" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:image" content="https://YourDomain/media/images/og.png" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="YourProject - YourTagline" />

    <!-- TWITTER CARD -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="YourProject - YourTagline" />
    <meta name="twitter:description" content="YourDescription" />
    <meta name="twitter:image" content="https://YourDomain/media/images/og.png" />
    <meta name="twitter:image:alt" content="YourProject - YourTagline" />

    <meta name="theme-color" content="#000000" />

    <!-- Read by js/core/api.js. -->
    <meta name="csrf-token" content="" />

    <!-- ICONS -->
    <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16x16.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="shortcut icon" href="/icons/favicon.ico" />

<?php
foreach ($activeModules as $name)
{
    foreach (['manifest.js', 'main.js'] as $file)
    {
        $path = '/js/modules/' . $name . '/' . $file;

        if (!is_readable(__DIR__ . $path))
        {
            continue;
        }

        echo '    <link rel="modulepreload" href="' . htmlspecialchars($assetPrefix . $path, ENT_QUOTES) . '" />' . "\n";
    }
}

/* STYLESHEETS */

foreach (['site', 'theme', 'panel', 'privacy', 'taskbar', 'updates'] as $stylesheet)
{
    echo '    <link rel="stylesheet" href="' . $assetPrefix . '/css/' . $stylesheet . '.css" />' . "\n";
}

foreach ($activeModules as $name)
{
    $path = '/css/' . $name . '.css';

    if (!is_readable(__DIR__ . $path))
    {
        continue;
    }

    echo '    <link rel="stylesheet" href="' . htmlspecialchars($assetPrefix . $path, ENT_QUOTES) . '" />' . "\n";
}
?>

    <!-- Applied on demand by js/core/error.js. -->
    <link rel="preload" href="<?= htmlspecialchars($assetPrefix, ENT_QUOTES, 'UTF-8') ?>/css/error.css" as="style" />

    <style>
        /* DESIGN TOKENS */

        :root
        {
            /* BASE */
            --site-font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            --site-font-size-base: 1rem;

            --fs-ui-lg: 0.875rem;
            --fs-ui-md: 0.8125rem;
            --fs-ui-sm: 0.75rem;
            --fs-ui-xs: 0.6875rem;

            --site-control-size-sm: 1.75rem;
            --site-control-size-md: 2.125rem;
            --site-control-size-lg: 2.5rem;
            --site-control-icon-size: 1rem;
            --site-control-gap: 0.375rem;

            --site-bg-dark: #000000;
            --site-text-dark: #ffffff;
            --site-accent-dark: #4cffb0;
            --site-bg-light: #f5f5f7;
            --site-text-light: #000000;
            --site-accent-light: #0066cc;
            --site-text-shadow: #aaaaaa;
            --site-pixel-size: 2.4rem;

            --site-underline-dashes: <?php echo (int) $pixelCols; ?>;
            --site-underline-dash: calc(2em / 7);
            --site-underline-gap: calc(1em / 7);

            --site-gap: 1rem;
            --site-radius-sm: 0.25rem;
            --site-radius-md: 0.375rem;
            --site-radius-lg: 0.5rem;
            --site-shadow-sm: 0 1px 8px rgba(0,0,0,0.3);
            --site-shadow-md: 0 8px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05);
            --site-transition-fast: 0.15s ease;
            --site-transition-base: 0.2s ease;
            --site-transition-slow: 0.5s ease;

            --site-main-border-width: 1px;
            --site-main-inner-inset: 0.375rem;

            /* WARNING */
            --site-warning-bg: #ffd966;
            --site-warning-border: #e67e22;
            --site-warning-text: #2c3e50;

            /* LOADER */
            --site-loader-pixel-size: var(--site-pixel-size);
            --site-loader-pixel-border-width: 1px;
            --site-loader-pixel-gap: 0;
            --site-loader-pixel-opacity-min: 0.15;
            --site-loader-pixel-scale-min: 0.7;
            --site-loader-pixel-appear-delay: 100ms;
            --site-loader-pixel-disappear-delay: 120ms;
            --site-loader-pixel-wave-duration: 0.8s;
            --site-loader-pixel-wave-stagger: 0.08s;
            --site-loader-pixel-settle-duration: 0.35s;
            --site-loader-pixel-fade-duration: 0.35s;
            --site-loader-end-delay: 500ms;
        }

        @media (max-width: 540px)
        {
            :root
            {
                --site-main-inner-inset: 0.25rem;
            }
        }

        @media (max-height: 450px)
        {
            :root
            {
                --site-gap: 0.7rem;
            }
        }

        /* THEMES */

        .site-dark
        {
            --site-bg: var(--site-bg-dark);
            --site-fg: var(--site-bg-light);
            --site-text: var(--site-text-dark);
            --site-accent: var(--site-accent-dark);
            --site-copyright: rgba(255,255,255,0.7);
            --site-loader-pixel-border-color: var(--site-bg);
            --site-error-bg: #1a1a1a;
            --site-text-rgb: 255, 255, 255;

            --site-button-bg: rgba(255, 255, 255, 0.1);
            --site-button-hover: rgba(255, 255, 255, 0.2);
            --site-button-active: rgba(255, 255, 255, 0.3);
            --site-button-border: rgba(255, 255, 255, 0.3);
            --site-button-focus: #4cffb0;
        }

        .site-light
        {
            --site-bg: var(--site-bg-light);
            --site-fg: var(--site-bg-dark);
            --site-text: var(--site-text-light);
            --site-accent: var(--site-accent-light);
            --site-copyright: rgba(0,0,0,0.7);
            --site-loader-pixel-border-color: var(--site-bg);
            --site-error-bg: #ffffff;
            --site-text-rgb: 0, 0, 0;

            --site-button-bg: rgba(0, 0, 0, 0.08);
            --site-button-hover: rgba(0, 0, 0, 0.15);
            --site-button-active: rgba(0, 0, 0, 0.2);
            --site-button-border: rgba(0, 0, 0, 0.2);
            --site-button-focus: #0066cc;
        }

        /* RESET */

        *
        {
            margin: 0; padding: 0; box-sizing: border-box;
        }

        .align-left
        {
            display: inline-block;
        }
        .align-center
        {
            display: block; width: fit-content; margin: 0 auto;
        }
        .align-right
        {
            display: block; width: fit-content; margin-left: auto;
        }

        /* Screen-reader-only content */
        .sr-only
        {
            position: absolute !important;
            width: 1px !important;
            height: 1px !important;
            padding: 0 !important;
            margin: -1px !important;
            overflow: hidden !important;
            clip: rect(0, 0, 0, 0) !important;
            white-space: nowrap !important;
            border: 0 !important;
        }

        /* Prefer clipping without creating a scroll container. */
        html, body
        {
            overflow-x: hidden;
        }
        @supports (overflow-x: clip)
        {
            html, body
            {
                overflow-x: clip;
            }
        }

        body
        {
            display: grid;
            /* Viewport width constraint */
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: auto 1fr auto;
            min-height: 100vh;
            min-height: 100dvh;
            background: var(--site-bg);
            color: var(--site-text);
            font-family: var(--site-font-family);
            font-size: var(--site-font-size-base);
            padding:
                max(var(--site-gap), env(safe-area-inset-top, 0px))
                max(var(--site-gap), env(safe-area-inset-right, 0px))
                max(var(--site-gap), env(safe-area-inset-bottom, 0px))
                max(var(--site-gap), env(safe-area-inset-left, 0px));
            transition: background-color var(--site-transition-base);
        }

        :focus-visible
        {
            outline: 2px dashed var(--site-button-focus);
            outline-offset: 0.125rem;
        }

        /* HEADER */

        header
        {
            grid-row: 1;
            position: sticky;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            gap: var(--site-gap);
            top: 0;
            padding: calc(var(--site-gap) * 0.5) var(--site-gap);
            text-align: center;
            -webkit-user-select: none;
            -moz-user-select: none;
            -ms-user-select: none;
            user-select: none;
            width: 100%;
            max-width: 90vw;
            margin: 0 auto;
            z-index: 100;
        }

        header .brand h1
        {
            font-size: clamp(1.25rem, 6vw, 1.8rem);
            font-weight: 700;
            text-transform: uppercase;
            color: var(--site-text);
            letter-spacing: 0.1em;
            line-height: 1.2;
            margin: 0 0 0.375rem;
            display: inline-block;
            padding-bottom: 0.3em;
            position: relative;
            border-bottom: none;
            overflow-wrap: anywhere;
        }

        header .brand h1::after
        {
            content: '';
            position: absolute;
            left: 50%;
            transform: translateX(-50%);
            bottom: 0;
            width: calc(
                var(--site-underline-dashes) * var(--site-underline-dash)
                + (var(--site-underline-dashes) - 1) * var(--site-underline-gap)
            );
            height: 2px;
            background: repeating-linear-gradient(
                to right,
                var(--site-accent) 0 var(--site-underline-dash),
                transparent var(--site-underline-dash) calc(var(--site-underline-dash) + var(--site-underline-gap))
            );
        }

        header .brand p
        {
            font-size: 0.9rem;
            opacity: 0.55;
            color: var(--site-text);
        }

        /* MAIN */

        main
        {
            grid-row: 2;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            width: 100%;
            min-width: 0;
            min-height: 0;
            gap: var(--site-gap);
        }

        /* MODULE */

        #module
        {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            align-items: center;
            position: relative;
            background: var(--site-bg);
            overflow: visible;
            border-radius: var(--site-radius-sm);
            max-width: min(100%, 62.5rem);
            min-width: min(100%, 17.5rem);
            gap: var(--site-gap);
        }
        #module::before
        {
            content: "";
            position: absolute;
            pointer-events: none;
            z-index: 25;
        }

        @media (max-height: 450px)
        {
            #module
            {
                width: 100%;
                gap: 0.5rem;
            }
        }

        /* LOADER */

        #siteLoader
        {
            position: fixed;
            inset: 0;
            background: var(--site-bg);
            z-index: 9000;
            display: flex;
            justify-content: center;
            align-items: center;
            transition: opacity var(--site-transition-slow), visibility var(--site-transition-slow);
        }
        #siteLoader.is-hidden
        {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
        }
        .site-loader-pixels
        {
            display: flex;
            gap: var(--site-loader-pixel-gap);
            align-items: center;
        }
        .site-loader-pixel
        {
            width: var(--site-loader-pixel-size);
            height: var(--site-loader-pixel-size);
            background: var(--site-fg);
            border: var(--site-loader-pixel-border-width) solid var(--site-loader-pixel-border-color);
            image-rendering: pixelated;
            opacity: 0;
            transform: scale(0.7);
            transition: opacity var(--site-loader-pixel-fade-duration) ease,
                        transform var(--site-loader-pixel-settle-duration) cubic-bezier(0.4, 0, 0.2, 1);
        }
        #siteLoader.site-loader-wave .site-loader-pixel
        {
            animation: pixel-wave var(--site-loader-pixel-wave-duration) ease-in-out infinite alternate;
        }
        @keyframes pixel-wave
        {
            0%
            {
                opacity: 1; transform: scale(1);
            }
            100%
            {
                opacity: var(--site-loader-pixel-opacity-min); transform: scale(var(--site-loader-pixel-scale-min));
            }
        }

        /* SHARED LABEL */
        .site-dashed-label
        {
            display: inline-flex;
            align-items: center;
            gap: 0.75rem;
            font-size: 0.9rem;
            font-weight: 600;
            text-transform: uppercase;
            color: var(--site-text);
            white-space: nowrap;
            line-height: 1;
        }

        .site-dashed-label::before, .site-dashed-label::after
        {
            content: "";
            width: 2rem;
            height: 1px;
            background-image: linear-gradient(
                to right,
                rgba(var(--site-text-rgb), 0.25) 0 0.5rem,
                transparent 0.5rem 0.75rem,
                rgba(var(--site-text-rgb), 0.25) 0.75rem 1.25rem,
                transparent 1.25rem 1.5rem,
                rgba(var(--site-text-rgb), 0.25) 1.5rem 2rem
            );
        }

        .site-dashed-divider
        {
            width: 5rem;
            height: 1px;
            background-image: repeating-linear-gradient(
                to right,
                rgba(var(--site-text-rgb), 0.25) 0 0.5rem,
                transparent 0.5rem 0.75rem
            );
            background-size: 0.75rem 1px;
            background-position: bottom left;
            background-repeat: repeat-x;
            flex-shrink: 0;
        }

        /* CRT OVERLAY */

        .site-crt
        {
            position: absolute;
            inset: 0;
            pointer-events: none;
            z-index: 3;
            background:
                repeating-linear-gradient(
                    to bottom,
                    transparent 0,
                    transparent 2px,
                    rgba(var(--panel-bg-rgb), 0.12) 2px,
                    rgba(var(--panel-bg-rgb), 0.12) 3px
                ),
                radial-gradient(
                    ellipse at center,
                    transparent 55%,
                    rgba(var(--panel-bg-rgb), 0.2) 100%
                );
        }

        .site-crt-reveal
        {
            opacity: 0;
            transition: opacity 0.5s ease;
        }
        .site-crt-reveal.site-crt-on
        {
            opacity: 1;
        }

        .site-crt
        {
            animation: crt-scan-drift 6s linear infinite;
        }

        .site-crt::before
        {
            content: "";
            position: absolute;
            inset: 0;
            pointer-events: none;

            -webkit-backdrop-filter: brightness(1);
            backdrop-filter: brightness(1);

            animation: crt-flicker 13s steps(1, end) infinite;
        }

        @keyframes crt-scan-drift
        {
            from
            {
                background-position: 0 0, center;
            }

            to
            {
                background-position: 0 72px, center;
            }
        }

        @keyframes crt-flicker
        {
            0%, 11.9%
            {
                -webkit-backdrop-filter: brightness(1);
                backdrop-filter: brightness(1);
            }

            12%
            {
                -webkit-backdrop-filter: brightness(0.92);
                backdrop-filter: brightness(0.92);
            }

            12.2%
            {
                -webkit-backdrop-filter: brightness(1.08);
                backdrop-filter: brightness(1.08);
            }

            12.4%
            {
                -webkit-backdrop-filter: brightness(0.96);
                backdrop-filter: brightness(0.96);
            }

            12.7%, 36.9%
            {
                -webkit-backdrop-filter: brightness(1);
                backdrop-filter: brightness(1);
            }

            37%
            {
                -webkit-backdrop-filter: brightness(0.94);
                backdrop-filter: brightness(0.94);
            }

            37.3%
            {
                -webkit-backdrop-filter: brightness(1.06);
                backdrop-filter: brightness(1.06);
            }

            37.6%, 70.9%
            {
                -webkit-backdrop-filter: brightness(1);
                backdrop-filter: brightness(1);
            }

            71%
            {
                -webkit-backdrop-filter: brightness(0.91);
                backdrop-filter: brightness(0.91);
            }

            71.2%
            {
                -webkit-backdrop-filter: brightness(1.10);
                backdrop-filter: brightness(1.10);
            }

            71.35%
            {
                -webkit-backdrop-filter: brightness(0.97);
                backdrop-filter: brightness(0.97);
            }

            71.6%, 100%
            {
                -webkit-backdrop-filter: brightness(1);
                backdrop-filter: brightness(1);
            }
        }

        /* MAINTENANCE */

        .core-maintenance
        {
            display: flex;
            justify-content: center;
            width: 100%;
            padding: var(--site-gap);
            box-sizing: border-box;
        }

        .core-maintenance-card h1, .core-maintenance-card p
        {
            margin: 0;
        }

        .core-maintenance-card .site-dashed-label
        {
            max-width: 100%;
            white-space: normal;
            text-align: center;
        }

        .core-maintenance-details
        {
            display: grid;
            width: 100%;
            max-width: 20rem;
            text-align: center;
        }

        .core-maintenance-details p
        {
            margin: 0;
            font-size: 0.9rem;
            line-height: 1.55;
            color: var(--panel-text);
            opacity: 0.72;
            overflow-wrap: anywhere;
        }

        #maintenanceStatus
        {
            margin: 0 0 0.5rem;
            font-size: 1.2rem;
            font-weight: 400;
            letter-spacing: 0.04em;
            line-height: 1.35;
            color: var(--panel-text);
            opacity: 1;
        }

        .core-maintenance-highlight
        {
            color: var(--panel-accent);
            font-weight: 600;
        }

        #maintenanceMessage, #maintenanceEstimate, #maintenanceOriginal
        {
            white-space: pre-line;
        }

        #maintenanceEstimate, #maintenanceOriginal
        {
            margin-top: 1.55em;
        }

        .core-maintenance-details .core-maintenance-countdown, .core-maintenance-seconds
        {
            color: var(--panel-accent);
            font-weight: 600;
            font-variant-numeric: tabular-nums;
            font-feature-settings: "tnum";
            white-space: nowrap;
            text-shadow: 0 0 8px rgba(76, 255, 176, 0.2);
        }

        .core-maintenance-details .core-maintenance-countdown
        {
            opacity: 1;
        }

        .site-light .core-maintenance-countdown, .site-light .core-maintenance-seconds
        {
            text-shadow: 0 0 8px rgba(0, 102, 204, 0.15);
        }

        .core-maintenance-details .core-maintenance-refresh-message
        {
            font-size: 0.8125rem;
            font-weight: 400;
            line-height: 1.55;
            color: rgba(var(--panel-text-rgb), 0.72);
            opacity: 1;
            white-space: normal;
            text-shadow: none;
        }

        #maintenanceActions
        {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 0.75rem;
        }

        .core-maintenance-card [hidden], #maintenanceActions[hidden]
        {
            display: none;
        }

        /* ERROR OVERLAY */

        .site-error, .no-js-backdrop
        {
            position: fixed;
            inset: 0;
            grid-template-columns: minmax(0, 1fr);
            grid-template-rows: minmax(min-content, 1fr) auto;
            align-items: center;
            justify-items: center;
            row-gap: var(--site-gap);
            padding:
                max(var(--site-gap), env(safe-area-inset-top, 0px))
                max(var(--site-gap), env(safe-area-inset-right, 0px))
                max(var(--site-gap), env(safe-area-inset-bottom, 0px))
                max(var(--site-gap), env(safe-area-inset-left, 0px));

            background: var(--site-bg);
            font-family: var(--site-font-family);
            overflow-y: auto;
            z-index: 9999;
        }

        .site-error
        {
            display: grid;
        }

        /* SHARED CARDS */

        .site-error-card, .core-maintenance-card
        {
            background: var(--panel-bg);
            width: 100%;
            max-width: 22rem;
            text-align: center;
            color: var(--panel-text);
        }

        :is(.site-error, .core-maintenance) .core-panel-content
        {
            padding: 1.5rem 1rem;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 1.25rem;
        }

        :is(.site-error, .core-maintenance) .core-panel-content .site-dashed-label
        {
            color: var(--panel-text);
        }

        :is(.site-error, .core-maintenance) .core-panel-content .site-dashed-label::before, :is(.site-error, .core-maintenance) .core-panel-content .site-dashed-label::after
        {
            background-image: linear-gradient(
                to right,
                rgba(var(--panel-text-rgb, var(--site-text-rgb)), 0.25) 0 0.5rem,
                transparent 0.5rem 0.75rem,
                rgba(var(--panel-text-rgb, var(--site-text-rgb)), 0.25) 0.75rem 1.25rem,
                transparent 1.25rem 1.5rem,
                rgba(var(--panel-text-rgb, var(--site-text-rgb)), 0.25) 1.5rem 2rem
            );
        }

        :is(.site-error, .core-maintenance) .core-panel-content .site-dashed-divider
        {
            background-image: repeating-linear-gradient(
                to right,
                rgba(var(--panel-text-rgb, var(--site-text-rgb)), 0.25) 0 0.5rem,
                transparent 0.5rem 0.75rem
            );
        }

        /* PIXEL CANVAS */

        .core-pixels-canvas
        {
            position: relative;
            width: 10rem;
            height: 10rem;
            box-sizing: border-box;
            border: 1px solid rgba(var(--panel-text-rgb), 0.15);
            border-radius: 0.125rem;
            background: rgba(var(--panel-bg-rgb), 0.92);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            overflow: hidden;
        }

        .core-pixels-grid
        {
            display: grid;
        }

        .core-pixels-cell
        {
            width: 1rem;
            height: 1rem;
            background: var(--panel-text);
            opacity: 0;
            transition: opacity 0.3s;
            image-rendering: pixelated;
        }

        .core-pixels-cell.is-on
        {
            opacity: 1;
            animation: pixel-pulse 1.8s ease-in-out infinite alternate;
        }

        @keyframes pixel-pulse
        {
            0%
            {
                opacity: 0.4;
            }
            100%
            {
                opacity: 1;
            }
        }

        .site-error-message
        {
            font-size: 0.875rem;
            color: var(--panel-text);
            opacity: 0.72;
            line-height: 1.5;
            text-align: center;
            max-width: 20rem;
            word-break: break-word;
        }

        /* FOOTER */

        footer
        {
            grid-row: 3;
            min-width: 0;
            position: relative;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            gap: var(--site-gap);
            padding: var(--site-gap) 1rem;
            background: var(--site-bg);
            pointer-events: none;
        }

        footer .legal, .site-fallback-legal
        {
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            row-gap: 0.375rem;

            color: var(--site-copyright);
            font-family: var(--site-font-family);
            font-size: calc(var(--site-font-size-base) * 0.8125);
            letter-spacing: 0.05em;
            line-height: 1.4;
            text-align: center;
        }

        .site-fallback-legal
        {
            grid-row: 2;
            width: 100%;
            padding: var(--site-gap) 1rem;
            overflow-wrap: anywhere;
        }

        footer .legal .legal-attribution a, .site-fallback-attribution a
        {
            color: inherit;
            text-decoration: none;
            padding-bottom: 0.125rem;
            transition: color 0.15s ease, text-shadow 0.15s ease;
            pointer-events: auto;
        }

        footer .legal .legal-attribution a:hover, .site-fallback-attribution a:hover
        {
            color: var(--site-accent);
            text-shadow: 0 0 6px var(--site-accent);
            background-image: repeating-linear-gradient(
                to right,
                var(--site-accent) 0 0.3em,
                transparent 0.3em 0.45em
            );
            background-size: 0.45em 1px;
            background-position: bottom left;
            background-repeat: repeat-x;
        }

        /* MOBILE */

        @media (max-width: 768px), (max-height: 450px), (hover: none) and (pointer: coarse)
        {
            html
            {
                -webkit-text-size-adjust: 100%;
                text-size-adjust: 100%;
            }

            body
            {
                --site-gap: 0.625rem;

                height: 100vh;
                height: 100dvh;
                grid-template-rows: auto minmax(5rem, 1fr) auto;
            }

            body > header
            {
                position: relative;
                top: auto;
                min-width: 0;
                max-width: 100%;
                padding: 0.375rem;
                gap: 0.375rem;
            }

            header .brand
            {
                min-width: 0;
                max-width: 100%;
            }

            header .brand h1
            {
                max-width: 100%;
            }

            header .brand h1::after
            {
                max-width: 100%;
            }

            header .brand p
            {
                font-size: clamp(0.7rem, 2.8vw, 0.85rem);
                line-height: 1.4;
                overflow-wrap: anywhere;
            }

            main
            {
                justify-content: safe center;
                overflow: auto;
            }

            body > footer
            {
                gap: 0.375rem;
                padding: 0.375rem 0;
            }

            footer .legal, .site-fallback-legal
            {
                max-width: 100%;
                font-size: 0.7rem;
                letter-spacing: 0.025em;
                line-height: 1.35;
                row-gap: 0.25rem;
                overflow-wrap: anywhere;
            }

            .site-fallback-legal
            {
                padding: 0.375rem 0;
            }
        }

        /* SHORT VIEWPORTS */

        @media (max-height: 450px)
        {
            body
            {
                --site-gap: 0.375rem;
            }

            body > header
            {
                padding: 0.25rem;
                gap: 0.25rem;
            }

            header .brand h1
            {
                font-size: clamp(1.25rem, 5vh, 1.5rem);
                margin-bottom: 0.25rem;
            }

            header .brand p
            {
                font-size: 0.7rem;
            }

            body > footer
            {
                gap: 0.25rem;
                padding: 0.25rem 0;
            }

            footer .legal, .site-fallback-legal
            {
                row-gap: 0.125rem;
            }

            .site-fallback-legal
            {
                padding: 0.25rem 0;
            }
        }

        /* NO-JS */

        .no-js-backdrop
        {
            display: none;
        }

        /* REDUCED MOTION */

        @media (prefers-reduced-motion: reduce)
        {
            #siteLoader.site-loader-wave .site-loader-pixel, .core-pixels-cell.is-on
            {
                animation: none;
            }

            #siteLoader, .site-loader-pixel, .core-pixels-cell
            {
                transition-duration: 0.01ms !important;
            }

            .site-crt-reveal
            {
                transition: none;
            }

            .site-crt, .site-crt::before
            {
                animation: none;
            }

            footer .legal .legal-attribution a, .site-fallback-attribution a
            {
                transition: none;
            }
        }
    </style>

    <!-- Server-rendered fallback artwork. -->
    <noscript>
        <style>
            body > header, body > main, body > footer
            {
                display: none !important;
            }

            /* BACKDROP */

            .no-js-backdrop
            {
                display: grid;
            }

            /* CARD */

            .no-js-card
            {
                width: 100%;
                max-width: 22rem;
            }

            .no-js-card .core-panel-content
            {
                padding: 1.5rem 1rem;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 1.25rem;
            }

            /* CANVAS */

            .no-js-canvas
            {
                position: relative;
                width: 10rem;
                height: 10rem;
                border: 1px solid var(--panel-border);
                border-radius: 0.125rem;
                background: rgba(var(--panel-bg-rgb), 0.92);
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
            }

            .no-js-pixel-grid
            {
                display: grid;
                grid-template-columns: repeat(<?php echo (int) $pixelCols; ?>, 1rem);
                grid-template-rows: repeat(<?php echo (int) $pixelRows; ?>, 1rem);
                gap: 0;
            }

            .no-js-pixel-cell
            {
                width: 1rem;
                height: 1rem;
                background: transparent;
            }

            .no-js-pixel-cell[data-filled]
            {
                background: var(--site-fg);
            }

            /* MESSAGE */

            .no-js-message
            {
                text-align: center;
                max-width: 20rem;
                color: var(--panel-text);
            }

            .no-js-headline
            {
                font-size: 1.2rem;
                font-weight: 400;
                letter-spacing: 0.04em;
                line-height: 1.35;
                margin: 0 0 0.5rem 0;
                color: var(--panel-text);
            }

            .no-js-accent
            {
                color: var(--panel-accent);
                font-weight: 600;
            }

            .no-js-body
            {
                font-size: 0.9rem;
                opacity: 0.72;
                line-height: 1.55;
                color: var(--panel-text);
                margin: 0;
            }

            .no-js-body + .no-js-body
            {
                margin-top: 0.5rem;
            }

            .no-js-body a
            {
                color: var(--panel-accent);
                text-decoration: none;
                padding-bottom: 0.125rem;
                background-image: repeating-linear-gradient(
                    to right,
                    currentColor 0 0.3em,
                    transparent 0.3em 0.45em
                );
                background-size: 0.45em 1px;
                background-position: bottom left;
                background-repeat: repeat-x;
            }

            .no-js-body a:hover
            {
                text-shadow: 0 0 6px var(--panel-accent);
            }
        </style>
    </noscript>
</head>
<body class="site-dark">
    <div class="no-js-backdrop">
        <div class="core-panel panel-dark no-js-card">
            <div class="core-panel-content">

                <!-- TITLE -->
                <div class="site-dashed-label" aria-hidden="true">Notice</div>
                <div class="no-js-canvas" aria-hidden="true">
                    <div class="no-js-pixel-grid">
<?php foreach ($pixelPattern as $bit): ?>
                        <div class="no-js-pixel-cell"<?php echo $bit ? ' data-filled' : ''; ?>></div>
<?php endforeach; ?>
                    </div>
                    <div class="site-crt" aria-hidden="true"></div>
                </div>

                <!-- DIVIDER -->
                <div class="site-dashed-divider" aria-hidden="true"></div>

                <!-- MESSAGE -->
                <div class="no-js-message">
                    <p class="no-js-headline">
                        This site requires <span class="no-js-accent">JavaScript</span>.
                    </p>
                    <p class="no-js-body">
                        Enable it to view the site content.
                    </p>
                    <p class="no-js-body">
                        Or reach out at
                        <a href="mailto:YourEmail">YourEmail</a>.
                    </p>
                </div>

                <a class="core-button" href="/">Return to homepage</a>
            </div>
        </div>

        <?php if ($fallbackCopyright !== '' || $fallbackAttribution !== ''): ?>
            <div class="site-fallback-legal">
                <?php if ($fallbackCopyright !== ''): ?>
                    <div class="site-fallback-copyright">
                        <?= htmlspecialchars($fallbackCopyright, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>
                    </div>
                <?php endif; ?>

                <?php if ($fallbackAttribution !== ''): ?>
                    <div class="site-fallback-attribution">
                        <?= $fallbackAttribution ?>
                    </div>
                <?php endif; ?>
            </div>
        <?php endif; ?>
    </div>

<?php
/* INLINE DATA */

/**
 * Inline validated JSON with single-pass placeholder replacement.
 * Placeholder values must be JSON-safe in the source context.
 * Unreadable or invalid data is omitted.
 *
 * @param string $path - JSON file path.
 * @param string $id - Inline script identifier.
 * @param array<string, string> $placeholders - Token map.
 */
function inlineJSON(string $path, string $id, array $placeholders): void
{
    $raw = @file_get_contents($path);

    if ($raw === false)
    {
        return;
    }

    if ($placeholders)
    {
        $raw = strtr($raw, $placeholders);
    }

    try
    {
        $data = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);

        // Escape HTML-sensitive characters in inline JSON.
        $json = json_encode(
            $data,
            JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS |
            JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES |
            JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
        );
    }
    catch (\JsonException)
    {
        error_log('[pixelian] Invalid JSON: ' . $path);
        return;
    }

    echo '<script type="application/json" id="data-'
        . htmlspecialchars(
            $id,
            ENT_QUOTES | ENT_SUBSTITUTE,
            'UTF-8'
        )
        . '">' . $json . '</script>' . "\n";
}


/**
 * Inline module placeholders for client-side replacement.
 * Invalid placeholder data is logged and omitted.
 *
 * @param string $name - Module name.
 * @param array<string, string> $placeholders - Token map.
 */
function inlinePlaceholderMap(string $name, array $placeholders): void
{
    try
    {
        $json = json_encode(
            $placeholders,
            JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS |
            JSON_HEX_QUOT | JSON_UNESCAPED_SLASHES |
            JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
        );
    }
    catch (\JsonException)
    {
        error_log('[pixelian] Invalid placeholders: ' . $name);
        return;
    }

    echo '<script type="application/json" id="data-'
        . htmlspecialchars(
            $name . '-placeholders',
            ENT_QUOTES | ENT_SUBSTITUTE,
            'UTF-8'
        )
        . '">' . $json . '</script>' . "\n";
}

/* CORE DATA */

// Site settings shared by both screens.
inlineJSON(__DIR__ . '/data/site.json', 'site', $basePlaceholders);

// Module configuration for normal startup only.
if (!$maintenanceEnabled)
{
    inlineJSON(__DIR__ . '/data/modules.json', 'modules', $basePlaceholders);
}

/* MODULE DATA */

foreach ($activeModules as $name)
{
    // Core and global values take precedence over module values.
    $placeholders = $basePlaceholders
        + ($modulePlaceholders[$name] ?? []);

    inlinePlaceholderMap($name, $placeholders);

    inlineJSON(

        __DIR__ . '/data/' . $name . '.json',
        $name,
        $placeholders
    );

    $subdir = __DIR__ . '/data/' . $name;

    if (is_dir($subdir))
    {
        foreach (glob($subdir . '/*.json') ?: [] as $file)
        {
            $basename = basename($file, '.json');
            inlineJSON(
                $file,
                $name . '-' . $basename,
                $placeholders
            );
        }
    }
}
?>
    <header>
        <div class="brand">
            <h1 style="display:none">YourProject</h1>
            <p style="display:none">YourTagline</p>
        </div>
    </header>

    <main>
        <?php if ($maintenanceEnabled): ?>
            <section id="maintenance" class="core-maintenance panel-dark" aria-labelledby="maintenanceTitle">
                <div class="core-panel core-maintenance-card">
                    <div class="core-panel-content">
                        <h1 id="maintenanceTitle" class="site-dashed-label">Maintenance</h1>

                        <div id="maintenanceArtwork"></div>

                        <div class="site-dashed-divider" aria-hidden="true"></div>

                        <div class="core-maintenance-details">
                            <p id="maintenanceStatus" role="status"></p>
                            <p id="maintenanceCountdown" role="timer" aria-live="off" hidden></p>
                            <p id="maintenanceMessage" hidden></p>
                            <p id="maintenanceEstimate"></p>
                            <p id="maintenanceOriginal" hidden></p>
                        </div>

                        <div id="maintenanceActions" hidden>
                            <button type="button" id="maintenanceRefresh" class="core-button">
                                Refresh now
                            </button>
                            <button type="button" id="maintenanceCancel" class="core-button" aria-label="Cancel automatic refresh" hidden>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            <script type="application/json" id="data-maintenance"><?=
                json_encode(
                    $maintenance,
                    JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS
                        | JSON_HEX_QUOT | JSON_INVALID_UTF8_SUBSTITUTE
                        | JSON_THROW_ON_ERROR
                )
            ?></script>

        <?php else: ?>
            <div id="module" class="panel-dark"></div>

            <div id="siteLoader" role="status" aria-label="Loading">
                <div class="site-loader-pixels" id="siteLoaderPixels" aria-hidden="true"></div>
            </div>
        <?php endif; ?>
    </main>

    <?php foreach ($pixelPatterns as $name => $entry): ?>
        <template id="core-pixels-template-<?= htmlspecialchars((string) $name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>">
            <div class="core-pixels-canvas" aria-hidden="true">
                <div class="core-pixels-grid" style="grid-template-columns: repeat(<?= $entry['cols'] ?>, 1rem); grid-template-rows: repeat(<?= $entry['rows'] ?>, 1rem);">
                    <?php foreach ($entry['pattern'] as $pixel): ?>
                        <?php if ($pixel): ?>
                            <span class="core-pixels-cell is-on" style="animation-delay: <?= mt_rand(0, 800) ?>ms"></span>
                        <?php else: ?>
                            <span class="core-pixels-cell"></span>
                        <?php endif; ?>
                    <?php endforeach; ?>
                </div>
                <div class="site-crt" aria-hidden="true"></div>
            </div>
        </template>
    <?php endforeach; ?>

    <!-- FOOTER -->
    <footer>
        <div class="taskbar"></div>

        <div class="legal">
            <button id="privacySettings" class="core-privacy-link" type="button" aria-haspopup="dialog" hidden>
                <span class="core-privacy-label">Privacy</span>
            </button>

            <div class="copyright" style="display:none">
                &copy; <?php echo date('Y'); ?> YourCopyright
            </div>

            <div class="legal-attribution" style="display:none">
                Powered by
                <a href="https://pixelian.dev" target="_blank" rel="noopener noreferrer">Pixelian.dev</a>
            </div>
        </div>
    </footer>

    <script type="module" src="<?= htmlspecialchars($assetPrefix, ENT_QUOTES, 'UTF-8') ?>/js/core/privacy.js"></script>

    <script>
        /**
         * Client startup before module initialization.
         * Fallback errors require no module dependencies.
         */
        (function()
        {
            'use strict';

            /* SITE CONFIG */

            const SITE_CONFIG =
            {
                brandLogo: 'YourProject',
                brandName: 'YourProject',
                tagline: 'YourTagline',
                enableSiteLoader: true,
                pixelPatterns: <?php echo json_encode((object) $pixelPatterns); ?>,
                errorMessages:
                {
                    '400': 'Bad request. Please check the URL and try again.',
                    '401': 'Unauthorized. You need to log in to access this page.',
                    '403': 'Forbidden. You don\u2019t have permission to view this resource.',
                    '404': 'Page not found. The page you\u2019re looking for doesn\u2019t exist.',
                    '405': 'Method not allowed. This request method is not supported.',
                    '408': 'Request timed out. Please try again.',
                    '413': 'Upload too large. Try a smaller file.',
                    '414': 'URL too long. Try a shorter URL.',
                    '429': 'Too many requests. Wait a moment and try again.',
                    '500': 'Internal server error. Something went wrong on our end.'
                },
                errorContainer: 'main',
                loaderPixelCount: <?php echo max(3, (int) $pixelCols); ?>
            };

            window._siteErrorMessages = SITE_CONFIG.errorMessages;
            window._siteLoaderEnabled = SITE_CONFIG.enableSiteLoader;

            window._hasUrlError = false;
            window._urlErrorCode = null;

            /**
             * Display the URL error or default to error 500.
             */
            window._onAppLoadError = function ()
            {
                siteShowErrorByCode(window._urlErrorCode || '500');
            };

            /* LOADER STATE */

            const siteLoader = document.getElementById('siteLoader');
            const siteLoaderPixelsContainer = document.getElementById('siteLoaderPixels');
            const siteLoaderPixels =
            [
            ];

            if (SITE_CONFIG.enableSiteLoader && siteLoaderPixelsContainer)
            {
                const fragment = document.createDocumentFragment();
                for (let i = 0; i < SITE_CONFIG.loaderPixelCount; i++)
                {
                    const pixel = document.createElement('div');
                    pixel.className = 'site-loader-pixel';
                    pixel.dataset.index = i;
                    fragment.appendChild(pixel);
                    siteLoaderPixels.push(pixel);
                }
                siteLoaderPixelsContainer.appendChild(fragment);
            }

            /* ERROR OVERLAY */

            /**
             * Fallback error card independent of module loading.
             * Replace the existing overlay and hide the loader.
             *
             * @param {HTMLElement|null} container - Target.
             * @param {string|number} code - Error code.
             * @param {string} message - Error message.
             */
            function siteShowError(container, code, message)
            {
                if (!container) return;
                const existing = container.querySelector('.site-error');
                if (existing) existing.remove();

                for (const child of container.children)
                {
                    if (!child.classList.contains('site-error')) child.style.display = 'none';
                }

                const themeWidget = document.getElementById('themeSelector');
                if (themeWidget) themeWidget.remove();
                const taskbar = document.getElementById('taskbar');
                if (taskbar) taskbar.remove();

                const overlay = document.createElement('div');
                overlay.className = 'site-error';
                overlay.setAttribute('role', 'alert');

                const card = document.createElement('div');
                card.className = 'core-panel panel-dark site-error-card';

                const content = document.createElement('div');
                content.className = 'core-panel-content';

                const badgeEl = document.createElement('span');
                badgeEl.className = 'site-dashed-label';
                badgeEl.textContent = 'Error ' + String(code);
                content.appendChild(badgeEl);

                const template = document.getElementById('core-pixels-template-error')
                    ?? document.getElementById('core-pixels-template-default');

                if (template?.content.firstElementChild)
                {
                    content.appendChild(template.content.firstElementChild.cloneNode(true));
                }

                const dividerEl = document.createElement('span');
                dividerEl.className = 'site-dashed-divider';
                content.appendChild(dividerEl);

                const msgEl = document.createElement('div');
                msgEl.className = 'site-error-message';
                msgEl.textContent = message;
                content.appendChild(msgEl);

                const homeLink = document.createElement('a');
                homeLink.className = 'core-button';
                homeLink.href = '/';
                homeLink.textContent = 'Return to homepage';
                content.appendChild(homeLink);

                card.appendChild(content);
                overlay.appendChild(card);

                const legal = document.querySelector('.no-js-backdrop .site-fallback-legal');

                if (legal)
                {
                    overlay.appendChild(legal.cloneNode(true));
                }

                container.appendChild(overlay);

                siteSetLinkTargets(overlay);

                // Prevent interaction with content behind the fallback overlay.
                for (let element = overlay; element.parentElement && element !== document.body; element = element.parentElement)
                {
                    for (const sibling of element.parentElement.children)
                    {
                        if (sibling !== element && sibling instanceof HTMLElement)
                        {
                            sibling.inert = true;
                        }
                    }
                }

                if (siteLoader) siteLoader.classList.add('is-hidden');

                homeLink.focus({ preventScroll: true });
            }

            /**
             * Resolve the error message with a generic fallback.
             *
             * @param {string|number} code - Error code.
             */
            function siteShowErrorByCode(code)
            {
                const container = document.querySelector(SITE_CONFIG.errorContainer);
                const message = SITE_CONFIG.errorMessages[code] || 'An unexpected error occurred.';
                siteShowError(container, code, message);
            }

            window.siteShowError = siteShowErrorByCode;
            window.siteShowErrorRaw = siteShowError;

            /* NAVIGATION */

            /**
             * Apply link targets independently of module loading.
             *
             * @param {Document|HTMLElement} root - Link container.
             */
            function siteSetLinkTargets(root = document)
            {
                for (const link of root.querySelectorAll('a[href]'))
                {
                    link.removeAttribute('target');

                    if ((link.protocol === 'http:' || link.protocol === 'https:') && link.origin !== window.location.origin)
                    {
                        link.target = '_blank';
                        link.relList.remove('opener');
                        link.relList.add('noopener', 'noreferrer');
                    }
                }
            }

            siteSetLinkTargets();

            /* THEME */

            /**
             * Restore the saved site theme when permitted.
             * Fall back to dark when storage is unavailable.
             */
            (function siteApplyInitialTheme()
            {
                let theme = 'dark';

                try
                {
                    const prefix = document.documentElement.dataset.storagePrefix;

                    if (prefix && localStorage.getItem(`${prefix}appearance`) === '1')
                    {
                        theme = localStorage.getItem(`${prefix}siteTheme`) || 'dark';
                    }
                }
                catch {}

                document.body.classList.remove('site-dark', 'site-light');
                document.body.classList.add(theme === 'light' ? 'site-light' : 'site-dark');
            })();

            /**
             * Synchronize browser theme color with site appearance
             * independently of the system theme preference.
             */
            (function siteUpdateThemeColor()
            {
                const meta = document.querySelector('meta[name="theme-color"]');
                if (!meta) return;

                /**
                 * Read the active background for browser chrome.
                 */
                const applyThemeColor = () =>
                {
                    const bg = getComputedStyle(document.body)
                        .getPropertyValue('--site-bg')
                        .trim();
                    if (bg) meta.setAttribute('content', bg);
                };

                applyThemeColor();

                new MutationObserver(applyThemeColor).observe(document.body, {
                    attributes: true,
                    attributeFilter:
                    [
                        'class'
                    ],
                });
            })();

            /* URL ERRORS */

            /**
             * URL error boot flag. app.js reads it after boot and opens the ErrorDialog panel.
             *
             * @returns {boolean} True when a code was found.
             */
            function siteCheckErrorFromURL()
            {
                const params = new URLSearchParams(window.location.search);
                const code = params.get('error');
                if (code && SITE_CONFIG.errorMessages[code])
                {
                    window._urlErrorCode = code;
                    window._hasUrlError = true;
                    if (siteLoader) siteLoader.classList.add('is-hidden');
                    return true;
                }
                return false;
            }

            if (document.getElementById('maintenance'))
            {
                const siteElement = document.getElementById('data-site');
                const site = siteElement ? JSON.parse(siteElement.textContent) : {};
                const attribution = document.querySelector('.legal-attribution');

                if (attribution && site.showAttribution !== false)
                {
                    if (typeof site.attribution === 'string')
                    {
                        attribution.innerHTML = site.attribution;

                        siteSetLinkTargets(attribution);
                    }

                    attribution.style.display = '';
                }

                return;
            }

            if (siteCheckErrorFromURL()) return;

            /* LOADER PHASES */

            /**
             * Convert CSS time values to milliseconds.
             *
             * @param {string} value - CSS time value.
             * @returns {number} Delay in milliseconds.
             */
            function siteLoaderParseDelay(value)
            {
                if (!value) return 0;
                value = value.trim();
                if (value.endsWith('ms')) return parseFloat(value);
                if (value.endsWith('s')) return parseFloat(value) * 1000;
                return parseFloat(value) || 0;
            }

            /**
             * Apply staggered pixel updates in randomized order.
             * Invoke the callback after the final scheduled step.
             *
             * @param {Function} styleFn - Pixel update callback.
             * @param {string} delayProp - CSS delay property.
             * @param {Function} [callback] - Completion callback.
             */
            function siteLoaderRunPixelSequence(styleFn, delayProp, callback)
            {
                const order = Array.from({ length: SITE_CONFIG.loaderPixelCount }, (_, i) => i);
                for (let i = order.length - 1; i > 0; i--)
                {
                    const j = Math.floor(Math.random() * (i + 1));
                    [order[i], order[j]] = [order[j], order[i]];
                }
                const delay = siteLoaderParseDelay(
                    getComputedStyle(document.documentElement).getPropertyValue(delayProp)
                );
                order.forEach((idx, step) =>
                {
                    setTimeout(() => styleFn(siteLoaderPixels[idx]), step * delay);
                });
                if (callback) setTimeout(callback, order.length * delay);
            }

            /**
             * Randomized pixel reveal before the wave phase.
             */
            function siteLoaderPhaseAppear()
            {
                siteLoaderRunPixelSequence(
                    (pixel) =>
                    {
                        pixel.style.opacity = '1'; pixel.style.transform = 'scale(1)';
                    },
                    '--site-loader-pixel-appear-delay',
                    () => siteLoaderPhaseWave()
                );
            }

            /**
             * Staggered pixel wave while startup completes.
             */
            function siteLoaderPhaseWave()
            {
                const waveStagger = parseFloat(getComputedStyle(document.documentElement)
                    .getPropertyValue('--site-loader-pixel-wave-stagger')) || 0.08;
                for (let i = 0; i < siteLoaderPixels.length; i++)
                {
                    siteLoaderPixels[i].style.animationDelay = (i * waveStagger) + 's';
                }
                siteLoader.classList.add('site-loader-wave');
                window._siteLoaderWaveStarted = true;
            }

            /**
             * Settle and hide loader pixels.
             * Dispatch loaderAnimationDone after the sequence.
             */
            function siteLoaderPhaseSettleDisappear()
            {
                siteLoader.classList.remove('site-loader-wave');
                for (const pixel of siteLoaderPixels)
                {
                    pixel.style.animationDelay = '0s';
                    pixel.style.transform = 'scale(1)';
                    pixel.style.opacity = '1';
                }
                const endDelayStr = getComputedStyle(document.documentElement)
                    .getPropertyValue('--site-loader-end-delay').trim();
                const endDelay = siteLoaderParseDelay(endDelayStr);
                setTimeout(() =>
                {
                    siteLoaderRunPixelSequence(
                        (pixel) =>
                        {
                            pixel.style.opacity = '0'; pixel.style.transform = 'scale(0.7)';
                        },
                        '--site-loader-pixel-disappear-delay',
                        () => window.dispatchEvent(new CustomEvent('loaderAnimationDone'))
                    );
                }, endDelay);
            }

            /* BOOT */

            if (SITE_CONFIG.enableSiteLoader)
            {
                siteLoaderPhaseAppear();
                Promise.all([
                    document.fonts.ready,
                    new Promise(resolve => window.addEventListener('load', resolve))
                ]).then(() =>
                {
                    /**
                     * Allow the wave to run before settling.
                     */
                    function siteLoaderCheckWaveAndProceed()
                    {
                        if (window._siteLoaderWaveStarted)
                        {
                            const minWaveTime = 600;
                            setTimeout(siteLoaderPhaseSettleDisappear, minWaveTime);
                        }
                        else
                        {
                            setTimeout(siteLoaderCheckWaveAndProceed, 50);
                        }
                    }
                    siteLoaderCheckWaveAndProceed();
                });
            }
            else
            {
                if (siteLoader)
                {
                    siteLoader.style.transition = 'none';
                    siteLoader.classList.add('is-hidden');
                }
            }
        })();
    </script>

<?php if ($maintenanceEnabled): ?>
    <script type="module" src="<?= htmlspecialchars($assetPrefix, ENT_QUOTES, 'UTF-8') ?>/js/core/maintenance.js" onerror="window._onAppLoadError?.()"></script>
<?php else: ?>

    <!-- PROFILE FRAGMENT ROUTING
    <script>
        if (window.location.pathname === '/' && window.location.hash === '#person')
        {
            history.replaceState(history.state, '', '/about' + window.location.search);
        }
    </script>
    -->

    <script type="module" src="<?= htmlspecialchars($assetPrefix, ENT_QUOTES, 'UTF-8') ?>/js/app.js" onerror="window._onAppLoadError?.()"></script>
<?php endif; ?>
</body>
</html>