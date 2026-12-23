/**
 * Shared JSON data loading, caching, placeholder resolution,
 * and module data normalization.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { CORE_SITE_DATA_SCHEMA } from './config.js';

/* STATE */

// Parsed response cache, including failures.
const _jsonCache = new Map();

/* INLINE DATA */

/**
 * Server-inlined JSON.
 *
 * @param {string} name - Identifier without the data- prefix.
 * @returns {Object|null} Parsed data, or null if unavailable.
 */
export function readInlineData(name)
{
    const el = document.getElementById(`data-${name}`);

    if (!el) return null;

    try
    {
        return JSON.parse(el.textContent);
    }
    catch (err)
    {
        console.warn(`Invalid inline JSON for "${name}":`, err);

        return null;
    }
}

/**
 * Inline identifier from a JSON URL.
 * Nested path segments are joined with hyphens.
 *
 * For example, /data/blog/about.json becomes blog-about.
 *
 * @param {string} url - JSON file URL.
 * @returns {string} Identifier without the data- prefix.
 */
export function urlToInlineId(url)
{
    const clean = String(url).split(/[?#]/)[0];

    return clean
        .replace(/^\/data\//, '')
        .replace(/\.json$/, '')
        .split('/')
        .join('-');
}

/* LOADING */

/**
 * JSON fetch and response cache.
 * Cache successful responses and failed requests by URL.
 *
 * @param {string} url - JSON file URL.
 * @returns {Promise<Object|null>} Parsed data, or null on failure.
 */
export async function loadJSON(url)
{
    if (_jsonCache.has(url))
    {
        return _jsonCache.get(url);
    }

    try
    {
        const response = await fetch(url);

        if (!response.ok)
        {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();

        _jsonCache.set(url, data);

        return data;
    }
    catch (err)
    {
        console.warn(`loadJSON failed for "${url}":`, err.message);

        _jsonCache.set(url, null);

        return null;
    }
}

/**
 * Site configuration sources.
 *
 * If neither source is available, return the Pixelian fallback
 * configuration using the current core schema.
 *
 * @returns {Promise<Object>} Site configuration.
 */
export async function fetchSiteData()
{
    const inline = readInlineData('site');

    if (inline) return inline;

    const data = await loadJSON('/data/site.json');

    if (data) return data;

    return {
        schemaVersion: CORE_SITE_DATA_SCHEMA,
        pixelPatterns:
        {
            default: [1,1,1,1,1,1,1]
        },
        title: 'Pixelian',
        tagline: 'The family of pixels',
        showBrand: true,
        showTagline: true,
        copyright: '© 2026 Pixelian',
        attribution: 'Powered by <a href="https://pixelian.dev" target="_blank" rel="noopener noreferrer">Pixelian.dev</a>',
        showAttribution: true
    };
}

/* PLACEHOLDERS */

/**
 * JSON placeholder resolution.
 * Unmatched tokens and replacement values are not reprocessed.
 *
 * @param {*} data - JSON value to process.
 * @param {Object} placeholders - Token replacement map.
 * @returns {*} Value with matching placeholders resolved.
 */
export function resolveDataPlaceholders(data, placeholders = {})
{
    if (typeof data === 'string')
    {
        return data.replace(/\{[^{}]+\}/g, token =>
            Object.prototype.hasOwnProperty.call(
                placeholders, token
            ) ? placeholders[token] : token
        );
    }

    if (Array.isArray(data))
    {
        return data.map(value =>
            resolveDataPlaceholders(value, placeholders)
        );
    }

    if (data && typeof data === 'object')
    {
        return Object.fromEntries(
            Object.entries(data).map(([key, value]) => [
                key,
                resolveDataPlaceholders(value, placeholders)
            ])
        );
    }

    return data;
}

/* NORMALIZATION */

/**
 * Keyed records and ID precedence.
 * Map keys take precedence over existing id properties.
 * Non-object entries are ignored.
 *
 * @param {Object} data - Keyed object map.
 * @returns {Object[]} Array of identified objects.
 */
export function mapToItems(data)
{
    if (!data || typeof data !== 'object') return [];

    const items = [];

    for (const [id, value] of Object.entries(data))
    {
        if (!value || typeof value !== 'object') continue;

        items.push({ ...value, id });
    }

    return items;
}

/**
 * Module data merge rules.
 *
 * The main configuration spreads at the top level. Files in
 * the module's data directory are assigned under their paths
 * relative to that directory, without the JSON extension.
 *
 * For example, /data/blog/about.json becomes data.about.
 *
 * @param {Object} raw - URL-keyed module data.
 * @param {string} moduleName - Module directory name.
 * @returns {Object} Merged module data.
 */
export function mergeModuleData(raw, moduleName)
{
    const merged = {};
    const flatUrl = `/data/${moduleName}.json`;
    const prefix = `/data/${moduleName}/`;

    for (const [url, data] of Object.entries(raw || {}))
    {
        if (!data) continue;

        const clean = String(url).split(/[?#]/)[0];

        if (clean === flatUrl)
        {
            Object.assign(merged, data);
        }
        else if (clean.startsWith(prefix))
        {
            const key = clean.slice(prefix.length).replace(/\.json$/, '');

            merged[key] = data;
        }
    }

    return merged;
}