#!/bin/bash
# Pixelian Installer - project installation and configuration.
#
# @copyright Copyright (c) 2026 Antranik Agopian
# @license Pixelian License (see LICENSE)
# @author Antranik Agopian <hello@antranik.dev>

set -euo pipefail

# CONFIG

VERSION="1.0.0"
SOURCE_ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)

# RUNTIME STATE

DESTINATION=""
WORK=""
INSTALL_CORE=0
MODULES=()
PAGES=()

# HELPERS

# Report a fatal installation error and terminate.
die()
{
    printf 'Pixelian Installer: %s\n' "$*" >&2
    exit 1
}

# Print installation progress.
step()
{
    printf '%s\n' "$*"
}

# Report a non-fatal installation warning.
warn()
{
    printf 'Pixelian Installer: warning: %s\n' "$*" >&2
}

# Print supported components, options and examples.
usage()
{
    cat <<'USAGE'
Pixelian Installer

Usage: ./install.sh [<components>...] --destination=<path>

Components:
  core                      Pixelian Core, including Card.
  <name>                    Include a local module with Core.
  redirect                  Standalone domain forwarding page.
  error                     Standalone HTTP error page.

  Core is included by default when no components are specified.
  Selecting only standalone pages does not include Core.
  Configure examples/nginx.example.conf separately for production.

Options:
  --destination=<path>      New project directory (required).
  --version                 Display the script version.
  -h, --help                Display this help.

Examples:
  ./install.sh --destination=../my-project
  ./install.sh core quote scene --destination=../my-project
  ./install.sh core error --destination=../my-project
  ./install.sh redirect --destination=../forwarding
  ./install.sh error --destination=../error-pages

Requires Bash, PHP 8.4.27+ and standard GNU utilities.
Uses local sources. Existing directories are not changed.
Installs runtime files and required license notices only.
Identical component licenses share the root LICENSE.
Run as the project user, not root.
USAGE
}

# Normalize component names and reject reserved identifiers.
normalize_name()
{
    local name="$1"

    case "$name" in
        base|pixelian)
            name="core"
            ;;
        pixelian-base|pixelian-pixelian)
            die "reserved source name: $name"
            ;;
        pixelian-*)
            name="${name#pixelian-}"
            ;;
    esac

    [[ "$name" =~ ^[a-z0-9_-]+$ && "$name" != pixelian-* ]] || die "invalid source name: $1"

    case "$name" in
        site|modules|placeholders|nginx|install|setup|reset|cleanup|list)
            die "reserved source name: $name"
            ;;
    esac

    printf '%s\n' "$name"
}

# Parse selected components and the destination directory.
parse_args()
{
    if [ "$#" -eq 0 ]
    then
        usage
        exit 0
    fi

    local name item duplicate

    while [ "$#" -gt 0 ]
    do
        case "$1" in
            --destination=*)
                [ -z "$DESTINATION" ] || die "duplicate --destination"
                DESTINATION="${1#*=}"
                [ -n "$DESTINATION" ] || die "--destination requires a path"
                ;;
            -h|--help|help)
                usage
                exit 0
                ;;
            --version)
                step "Pixelian Installer v$VERSION"
                exit 0
                ;;
            -*)
                die "unknown option: $1 (try --help)"
                ;;
            *)
                name=$(normalize_name "$1") || exit 1

                case "$name" in
                    core|card)
                        INSTALL_CORE=1
                        ;;
                    redirect|error)
                        duplicate=0
                        for item in "${PAGES[@]}"
                        do
                            [ "$item" != "$name" ] || duplicate=1
                        done
                        [ "$duplicate" -eq 1 ] || PAGES+=("$name")
                        ;;
                    *)
                        INSTALL_CORE=1
                        duplicate=0
                        for item in "${MODULES[@]}"
                        do
                            [ "$item" != "$name" ] || duplicate=1
                        done
                        [ "$duplicate" -eq 1 ] || MODULES+=("$name")
                        ;;
                esac
                ;;
        esac
        shift
    done

    [ -n "$DESTINATION" ] || die "--destination is required"

    if [ "${#PAGES[@]}" -eq 0 ]
    then
        INSTALL_CORE=1
    fi
}

# Verify PHP before preparing any files.
require_tools()
{
    local tool

    for tool in php realpath find mktemp cp mv rm mkdir chmod cmp
    do
        command -v "$tool" >/dev/null 2>&1 || die "$tool required"
    done

    if ! php -r 'exit(version_compare(PHP_VERSION, "8.4.27", ">=") ? 0 : 1);'
    then
        die "PHP 8.4.27+ required (found $(php -r 'echo PHP_VERSION;'))"
    fi
}

# Warn about an older nginx without requiring it for development.
check_nginx()
{
    local version

    if command -v nginx >/dev/null 2>&1
    then
        if ! version=$(nginx -v 2>&1)
        then
            warn "cannot determine nginx version"
            return
        fi
        if [[ "$version" =~ nginx/([0-9]+\.[0-9]+\.[0-9]+) ]]
        then
            version="${BASH_REMATCH[1]}"
            if ! php -r 'exit(version_compare($argv[1], "1.26.3", ">=") ? 0 : 1);' -- "$version"
            then
                warn "nginx $version detected; 1.26.3+ expected for production"
            fi
        else
            warn "cannot determine nginx version"
        fi
    else
        step "nginx not detected (not required for local development)."
    fi
}

# Require a new directory outside source and Git checkout paths.
resolve_destination()
{
    local parent name path

    parent=$(realpath -e -- "$(dirname -- "$DESTINATION")") || die "project parent must exist"
    name=$(basename -- "$DESTINATION")
    [[ "$name" != "." && "$name" != ".." && "$name" != "/" ]] || die "invalid project directory"
    DESTINATION="${parent%/}/$name"

    [ ! -e "$DESTINATION" ] && [ ! -L "$DESTINATION" ] || die "project already exists: $DESTINATION"
    [ -d "$parent" ] && [ -w "$parent" ] || die "project parent is not writable: $parent"

    case "$DESTINATION/" in
        "$SOURCE_ROOT/"*)
            die "project must be outside the source repository"
            ;;
    esac

    path="$parent"
    while :
    do
        [ ! -e "$path/.git" ] && [ ! -L "$path/.git" ] || die "project must be outside an existing Git checkout"
        [ "$path" != "/" ] || break
        path=$(dirname -- "$path")
    done
}

# Reject links, special files and nested Git metadata.
validate_tree()
{
    local path="$1" invalid

    [ -d "$path" ] || [ -f "$path" ] || die "missing source: $path"
    [ ! -L "$path" ] || die "symbolic link is not supported: $path"
    invalid=$(find "$path" \( -name .git -o -name .env -o -name '.env.*' -o \( ! -type d ! -type f \) \) -print -quit) || die "cannot inspect $path"
    [ -z "$invalid" ] || die "unsupported source entry: $invalid"
}

# Copy applicable distribution notices without replacing files.
copy_notices()
{
    local source="$1" target="$2" path

    for path in NOTICE NOTICE.md NOTICE.txt THIRD-PARTY-LICENSES THIRD-PARTY-LICENSES.md THIRD-PARTY-LICENSES.txt licenses
    do
        if [ -e "$source/$path" ] || [ -L "$source/$path" ]
        then
            validate_tree "$source/$path"
            [ ! -e "$target/$path" ] && [ ! -L "$target/$path" ] || die "distribution notice conflict: $path"
            mkdir -p -- "$target"
            cp -a -- "$source/$path" "$target/"
        fi
    done
}

# Preserve different component licenses and required notices.
copy_module_license()
{
    local name="$1" source="$2" target="$3" status
    local notices="$target/licenses/$name"

    validate_tree "$source/LICENSE"
    [ -f "$source/LICENSE" ] && [ -f "$target/LICENSE" ] || die "missing component license: $name"

    if cmp -s -- "$source/LICENSE" "$target/LICENSE"
    then
        copy_notices "$source" "$notices"
        return 0
    else
        status=$?
        [ "$status" -eq 1 ] || die "cannot compare component licenses: $name"
        [ ! -e "$notices/LICENSE" ] && [ ! -L "$notices/LICENSE" ] || die "component license conflict: $name"
        mkdir -p -- "$notices"
        cp -a -- "$source/LICENSE" "$notices/"
    fi

    copy_notices "$source" "$notices"
}

# Copy only named Core files and directories.
copy_core()
{
    local target="$1" source="$SOURCE_ROOT/core" path

    [ -d "$source" ] && [ ! -L "$source" ] || die "Core sources not found"

    for path in index.php LICENSE data/site.json data/modules.json js/core/config.js js/modules/card/manifest.js
    do
        [ -f "$source/$path" ] || die "missing Core file: $path"
    done

    step "Preparing Core"
    for path in index.php LICENSE robots.txt sitemap.xml site.webmanifest css data icons js media
    do
        if [ -e "$source/$path" ] || [ -L "$source/$path" ]
        then
            validate_tree "$source/$path"
            cp -a -- "$source/$path" "$target/"
        fi
    done
    copy_notices "$source" "$target"
}

# Merge module runtime files without replacing any existing files.
copy_module()
{
    local name="$1" target="$2" source="$SOURCE_ROOT/modules/$1"
    local directory file relative dest

    [ -d "$SOURCE_ROOT/modules" ] && [ ! -L "$SOURCE_ROOT/modules" ] || die "local modules not found"
    [ -d "$source" ] && [ ! -L "$source" ] || die "unknown local module: $name"
    [ -f "$source/LICENSE" ] && [ -f "$source/js/modules/$name/config.js" ] && [ -f "$source/js/modules/$name/manifest.js" ] || die "incomplete module: $name"

    step "Preparing module: $name"
    for directory in css data js media icons
    do
        [ -e "$source/$directory" ] || [ -L "$source/$directory" ] || continue
        [ -d "$source/$directory" ] || die "invalid module directory: $name/$directory"
        validate_tree "$source/$directory"
        find "$source/$directory" -print0 > "$WORK/files"

        while IFS= read -r -d '' file
        do
            relative="${file#"$source/"}"
            dest="$target/$relative"
            if [ -e "$dest" ] || [ -L "$dest" ]
            then
                [ -d "$file" ] && [ -d "$dest" ] && [ ! -L "$dest" ] || die "component file conflict: $relative"
            fi
        done < "$WORK/files"

        mkdir -p -- "$target/$directory"
        cp -a -- "$source/$directory/." "$target/$directory/"
    done

    copy_module_license "$name" "$source" "$target"
}

# Remove non-runtime files from the temporary runtime tree.
exclude_development_files()
{
    local target="$1" directory

    for directory in css data icons js media
    do
        [ -d "$target/$directory" ] || continue
        find "$target/$directory" \( -type d -iname licenses -prune \) -o \( -type f \( -name .editorconfig -o -name .gitattributes -o -name .gitignore -o -name .gitkeep -o -name setup.sh -o -name install.sh \) -exec rm -- {} + \)
        find "$target/$directory" \( -type d -iname licenses -prune \) -o \( -type f -iname '*.md' ! -iname 'LICENSE*' ! -iname 'LICENCE*' ! -iname 'NOTICE*' ! -iname 'COPYING*' ! -iname 'COPYRIGHT*' ! -iname 'ATTRIBUTION*' ! -iname 'THIRD-PARTY*' ! -iname 'AUTHORS*' -exec rm -- {} + \)
    done
}

# Copy selected standalone pages and retain their license.
copy_pages()
{
    local target="$1" name path

    [ "${#PAGES[@]}" -gt 0 ] || return 0
    [ -d "$SOURCE_ROOT/examples" ] && [ ! -L "$SOURCE_ROOT/examples" ] || die "standalone examples not found"
    validate_tree "$SOURCE_ROOT/LICENSE"

    if [ -f "$target/LICENSE" ]
    then
        cmp -s -- "$SOURCE_ROOT/LICENSE" "$target/LICENSE" || die "Core and examples have different licenses"
    else
        cp -a -- "$SOURCE_ROOT/LICENSE" "$target/LICENSE"
    fi

    for name in "${PAGES[@]}"
    do
        path="$SOURCE_ROOT/examples/$name.html"
        validate_tree "$path"
        [ -f "$path" ] || die "invalid standalone page: $name"
        [ ! -e "$target/$name.html" ] || die "page conflict: $name.html"
        cp -a -- "$path" "$target/"
        step "Preparing standalone page: $name.html"
    done
}

# Remove only the temporary installation directory.
cleanup_work()
{
    if [ -n "$WORK" ] && [ -d "$WORK" ]
    then
        rm -rf -- "$WORK"
    fi
}

# Configure JSON, PHP, HTML and XML in the temporary project.
configure_project()
{
    cat > "$WORK/configure.php" <<'PHP'
<?php

/**
 * Read exactly one JSON document or throw on invalid input.
 */
function readJson(string $path): mixed
{
    $source = file_get_contents($path);
    if ($source === false)
    {
        throw new RuntimeException("Cannot read $path");
    }
    try
    {
        return json_decode($source, false, 512, JSON_THROW_ON_ERROR);
    }
    catch (JsonException $error)
    {
        throw new RuntimeException("Invalid JSON in $path: " . $error->getMessage(), 0, $error);
    }
}

/**
 * Format JSON according to the Pixelian indentation conventions.
 */
function formatJson(mixed $value): string
{
    $json = json_encode($value, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
    return preg_replace('~^([ ]*)(".*":) (\{|\[|\{\},?|\[\],?)$~m', '$1$2' . "\n" . '$1$3', $json) . "\n";
}

/**
 * Write a complete file or terminate the prepared installation.
 */
function writeFile(string $path, string $contents): void
{
    if (file_put_contents($path, $contents) !== strlen($contents))
    {
        throw new RuntimeException("Cannot write $path");
    }
}

/**
 * Read a declared stable component version without executing JS.
 */
function readVersion(string $path, string $name): string
{
    $source = file_get_contents($path);
    $pattern = "~^export const " . preg_quote($name, '~') . " = '([0-9]+\.[0-9]+\.[0-9]+)';$~m";
    if ($source === false || preg_match_all($pattern, $source, $matches) !== 1)
    {
        throw new RuntimeException("Invalid $name in $path");
    }
    return $matches[1][0];
}

/**
 * Validate Core and register selected compatible public modules.
 */
function registerModules(string $root, array $modules): array
{
    $config = "$root/js/core/config.js";
    $source = file_get_contents($config);
    $site = readJson("$root/data/site.json");
    $registryPath = "$root/data/modules.json";
    $registry = readJson($registryPath);

    if ($source === false || preg_match_all('~^export const CORE_SITE_DATA_SCHEMA = ([0-9]+);$~m', $source, $schema) !== 1 || !$site instanceof stdClass || ($site->schemaVersion ?? null) !== (int) $schema[1][0])
    {
        throw new RuntimeException('Site schema does not match Core');
    }
    if (!$registry instanceof stdClass || !is_array($registry->modules ?? null))
    {
        throw new RuntimeException('Invalid module registrations');
    }

    $coreVersion = readVersion($config, 'CORE_VERSION');
    $names = [];
    foreach ($registry->modules as $entry)
    {
        $name = is_string($entry) ? $entry : ($entry->name ?? null);
        if (!is_string($name) || !preg_match('/^[a-z0-9_-]+$/D', $name) || in_array($name, ['site', 'modules', 'placeholders'], true) || in_array($name, $names, true))
        {
            throw new RuntimeException('Invalid or duplicate module name');
        }
        $names[] = $name;
    }

    foreach ($modules as $name)
    {
        if (!in_array($name, $names, true))
        {
            $entry = (object) ['name' => $name, 'target' => '#module'];
            if ($name === 'quote')
            {
                $entry->position = 'last';
            }
            $registry->modules[] = $entry;
            $names[] = $name;
        }
    }

    foreach ($names as $name)
    {
        $directory = "$root/js/modules/$name";
        if (!is_file("$directory/manifest.js"))
        {
            throw new RuntimeException("Missing module manifest: $name");
        }
        $config = "$directory/config.js";
        $required = readVersion($config, 'REQUIRES_CORE');
        $version = readVersion($config, 'VERSION');
        if (version_compare($coreVersion, $required, '<'))
        {
            throw new RuntimeException("$name requires Core $required or newer");
        }
        $source = file_get_contents($config);
        if ($source === false || !preg_match('~^export const DEPENDENCIES = \{\};$~m', $source))
        {
            throw new RuntimeException("$name requires peer dependency review");
        }
        echo "  $name v$version\n";
    }

    if ($modules)
    {
        writeFile($registryPath, formatJson($registry));
    }
    return $names;
}

/**
 * Collect project templates and registered module JSON data.
 */
function configurationFiles(string $root, array $modules): array
{
    $files = ['index.php', 'redirect.html', 'error.html', 'data/site.json', 'data/card.json', 'robots.txt', 'sitemap.xml', 'site.webmanifest'];
    foreach ($modules as $name)
    {
        $files[] = "data/$name.json";
        if (is_dir("$root/data/$name"))
        {
            $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator("$root/data/$name", FilesystemIterator::SKIP_DOTS));
            foreach ($iterator as $file)
            {
                if ($file->isFile() && $file->getExtension() === 'json')
                {
                    $files[] = substr($file->getPathname(), strlen($root) + 1);
                }
            }
        }
    }
    return array_values(array_unique(array_filter($files, static fn(string $file): bool => is_file("$root/$file"))));
}

/**
 * Read a project value and reject invalid required input.
 */
function readValue(string $label, bool $required = false): string
{
    echo str_pad($label . ':', 25);
    $line = fgets(STDIN);
    if ($line === false)
    {
        throw new RuntimeException('Input cancelled');
    }
    $value = trim($line);
    if ($required && $value === '')
    {
        throw new RuntimeException("$label is required");
    }
    if (preg_match('/[\x00-\x1f\x7f]/', $value) || preg_match('//u', $value) !== 1)
    {
        throw new RuntimeException("Invalid characters in $label");
    }
    return $value;
}

/**
 * Replace string values without changing JSON keys or data types.
 */
function replaceValues(mixed $value, array $map): mixed
{
    if (is_string($value))
    {
        return strtr($value, $map);
    }
    if ($value instanceof stdClass)
    {
        foreach ($value as $key => $item)
        {
            $value->{$key} = replaceValues($item, $map);
        }
    }
    elseif (is_array($value))
    {
        foreach ($value as $key => $item)
        {
            $value[$key] = replaceValues($item, $map);
        }
    }
    return $value;
}

/**
 * Encode text for known HTML template contexts.
 */
function encodeHtml(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

/**
 * Replace HTML tokens and the known inline JS branding strings.
 */
function replaceHtml(string $source, array $map): string
{
    if (!$map)
    {
        return $source;
    }
    $html = array_map('encodeHtml', $map);
    if (isset($html['YourEmail']))
    {
        $html['YourEmail'] = str_replace(['@', '.'], ['&#64;', '&#46;'], $html['YourEmail']);
    }
    $tokens = array_map(static fn(string $token): string => preg_quote($token, '~'), array_keys($map));
    $pattern = "~(?<prefix>\\b(?:brandLogo|brandName|tagline)\\s*:\\s*)'(?<jsToken>YourProject|YourTagline)'|(?<htmlToken>" . implode('|', $tokens) . ')~';

    return preg_replace_callback($pattern, static function (array $match) use ($map, $html): string
    {
        if (!empty($match['jsToken']))
        {
            $token = $match['jsToken'];
            if (!array_key_exists($token, $map))
            {
                return $match[0];
            }
            return $match['prefix'] . json_encode($map[$token], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR);
        }
        return $html[$match['htmlToken']];
    }, $source);
}

/**
 * Configure templates using their known output contexts.
 */
function configureFile(string $file, string $source, array $map): string
{
    if (str_ends_with($file, '.json') || $file === 'site.webmanifest')
    {
        $data = json_decode($source, false, 512, JSON_THROW_ON_ERROR);
        $before = serialize($data);
        if ($file === 'data/site.json')
        {
            if (!$data instanceof stdClass)
            {
                throw new RuntimeException('Invalid site configuration');
            }
            foreach ($data as $key => $value)
            {
                $values = in_array($key, ['copyright', 'attribution'], true) ? array_map('encodeHtml', $map) : $map;
                $data->{$key} = replaceValues($value, $values);
            }
            if (isset($data->storageId) && $data->storageId !== '')
            {
                if (!is_string($data->storageId) || !preg_match('/^[a-z0-9]+(?:-[a-z0-9]+)*$/D', $data->storageId))
                {
                    throw new RuntimeException('Invalid storageId');
                }
            }
            else
            {
                $name = $map['YourProject'] ?? ($data->title ?? 'site');
                $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower((string) $name)), '-');
                $slug = rtrim(substr($slug, 0, 48), '-');
                $data->storageId = ($slug ?: 'site') . '-' . bin2hex(random_bytes(8));
            }
        }
        else
        {
            $data = replaceValues($data, $map);
        }
        return $before === serialize($data) ? $source : formatJson($data);
    }
    if ($file === 'index.php')
    {
        $updated = '';
        foreach (token_get_all($source, TOKEN_PARSE) as $token)
        {
            if (!is_array($token))
            {
                $updated .= $token;
            }
            elseif ($token[0] === T_INLINE_HTML)
            {
                $updated .= replaceHtml($token[1], $map);
            }
            elseif ($token[0] === T_CONSTANT_ENCAPSED_STRING && in_array($token[1], ["'&copy; {year} YourProject'", "'&copy; {year} YourCopyright'"], true) && isset($map['YourCopyright']))
            {
                $updated .= var_export('&copy; {year} ' . encodeHtml($map['YourCopyright']), true);
            }
            else
            {
                $updated .= $token[1];
            }
        }
        token_get_all($updated, TOKEN_PARSE);
        return $updated;
    }
    if (str_ends_with($file, '.html'))
    {
        return replaceHtml($source, $map);
    }
    if ($file === 'sitemap.xml')
    {
        return strtr($source, array_map(static fn(string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_XML1, 'UTF-8'), $map));
    }
    return strtr($source, $map);
}

try
{
    $root = $argv[1];
    $core = $argv[2] === '1';
    $modules = $core ? registerModules($root, array_slice($argv, 3)) : [];
    $files = configurationFiles($root, $modules);
    $sources = [];
    $needed = [];

    if ($core)
    {
        $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator("$root/data", FilesystemIterator::SKIP_DOTS));
        foreach ($iterator as $file)
        {
            if ($file->isFile() && $file->getExtension() === 'json')
            {
                readJson($file->getPathname());
            }
        }
    }

    foreach ($files as $file)
    {
        $source = file_get_contents("$root/$file");
        if ($source === false)
        {
            throw new RuntimeException("Cannot read $file");
        }
        $sources[$file] = $source;
        preg_match_all('/Your(?:Project|Tagline|Description|Keywords|Author|Domain|Email|Copyright)/', $source, $matches);
        foreach ($matches[0] as $token)
        {
            $needed[$token] = true;
        }
    }

    $labels = [
        'YourProject' => 'Project name',
        'YourTagline' => 'Tagline',
        'YourDescription' => 'SEO description',
        'YourKeywords' => 'SEO keywords',
        'YourAuthor' => 'Author name',
        'YourDomain' => 'Domain',
        'YourEmail' => 'Contact email',
        'YourCopyright' => 'Copyright holder'
    ];
    $map = [];
    echo "\nProject configuration:\n\n";
    foreach ($labels as $token => $label)
    {
        if (isset($needed[$token]))
        {
            $map[$token] = readValue($label, in_array($token, ['YourProject', 'YourDomain', 'YourEmail', 'YourCopyright'], true));
        }
    }
    if (isset($map['YourDomain']) && !filter_var($map['YourDomain'], FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME))
    {
        throw new RuntimeException('Enter a domain without a scheme, port or path');
    }
    if (isset($map['YourEmail']) && !filter_var($map['YourEmail'], FILTER_VALIDATE_EMAIL))
    {
        throw new RuntimeException('Invalid contact email');
    }

    $updates = [];
    foreach ($sources as $file => $source)
    {
        $updated = configureFile($file, $source, $map);
        if ($source !== $updated)
        {
            $updates[$file] = $updated;
        }
    }

    echo "\nConfiguration summary:\n";
    foreach ($map as $token => $value)
    {
        echo '  ' . $labels[$token] . ': ' . $value . "\n";
    }
    echo "  Configuration files: " . count($updates) . "\n\n";
    if (strtolower(readValue('Proceed? [y/N]')) !== 'y')
    {
        throw new RuntimeException('Cancelled');
    }
    foreach ($updates as $file => $contents)
    {
        writeFile("$root/$file", $contents);
        echo "  Configured: $file\n";
    }
}
catch (Throwable $error)
{
    fwrite(STDERR, 'Pixelian Installer: ' . $error->getMessage() . "\n");
    exit(1);
}
PHP

    php "$WORK/configure.php" "$WORK/project" "$INSTALL_CORE" "${MODULES[@]}"
}

# Prepare and activate a new project only after validation.
do_install()
{
    [ "$EUID" -ne 0 ] || die "run as the project user, not root"
    require_tools
    resolve_destination

    if [ "$INSTALL_CORE" -eq 1 ]
    then
        check_nginx
    fi

    local core_status="Not included" name
    local -a page_files=()

    if [ "$INSTALL_CORE" -eq 1 ]
    then
        core_status="Included (with Card)"
    fi

    for name in "${PAGES[@]}"
    do
        page_files+=("$name.html")
    done

    step "Project installation:"
    step "  Destination: $DESTINATION"
    step "  Core: $core_status"
    step "  Modules: ${MODULES[*]:-None}"
    step "  Standalone pages: ${page_files[*]:-None}"
    step ""

    WORK=$(mktemp -d -- "$(dirname -- "$DESTINATION")/.pixelian-install.XXXXXXXX") || die "cannot create temporary project"
    mkdir -m 0755 -- "$WORK/project"
    trap cleanup_work EXIT
    trap 'exit 130' INT
    trap 'exit 143' TERM

    if [ "$INSTALL_CORE" -eq 1 ]
    then
        copy_core "$WORK/project"
        for name in "${MODULES[@]}"
        do
            copy_module "$name" "$WORK/project"
        done
        exclude_development_files "$WORK/project"
    fi
    copy_pages "$WORK/project"
    configure_project

    [ ! -e "$DESTINATION" ] && [ ! -L "$DESTINATION" ] || die "project appeared during installation: $DESTINATION"
    mv -T -n -- "$WORK/project" "$DESTINATION" || die "cannot create project: $DESTINATION"
    [ ! -e "$WORK/project" ] || die "project appeared during installation: $DESTINATION"

    step ""
    step "Project created: $DESTINATION"
    if [ "$INSTALL_CORE" -eq 1 ]
    then
        step "Local preview: php -S localhost:8000 (from the project directory)"
        step "Documentation and production examples: see the source repository."
    fi
    if [[ " ${PAGES[*]} " == *" error "* ]]
    then
        step "Configure the error-specific placeholders before deployment."
    fi
}

# ENTRY

main()
{
    parse_args "$@"
    do_install
}

main "$@"