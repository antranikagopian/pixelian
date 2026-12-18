/**
 * Module discovery, manifest loading, and mount configuration.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { readInlineData } from '../core/data.js';

/* CONSTANTS */

const FALLBACK = ['card'];
const RESERVED_NAMES = new Set(['site', 'modules', 'placeholders']);

/* PUBLIC API */

const configuredModules = readInlineData('modules')?.modules;
const hasModuleList = Array.isArray(configuredModules);
const _raw = hasModuleList ? configuredModules : FALLBACK;

if (configuredModules != null && !hasModuleList)
{
    console.warn('[modules] Expected an array. Using the default module list.');
}
const _active = [];
const _seen = new Set();

for (const rawEntry of _raw)
{
    const entry = typeof rawEntry === 'string' ? { name: rawEntry } : rawEntry;
    const name = entry?.name;

    if (typeof name !== 'string' || !/^[a-z0-9_-]+$/i.test(name)) continue;
    if (RESERVED_NAMES.has(name) || _seen.has(name)) continue;

    _seen.add(name);
    _active.push(entry);
}

const _loaded = await Promise.all(
    _active.map(async (entry) =>
    {
        try
        {
            const mod = await import(`./${entry.name}/manifest.js`);
            return {
                ...mod.default,
                mount:
                {
                    target: entry.target,
                    position: entry.position
                }
            };
        }
        catch (err)
        {
            console.warn(`[modules] "${entry.name}" not found, skipping:`, err.message);
            return null;
        }
    })
);

/**
 * Imported module descriptors in registration order.
 *
 * Failed manifest imports are logged and skipped. Each descriptor
 * includes the configured target and position.
 *
 * @type {Object[]}
 */
export const MODULE_LIST = _loaded.filter(Boolean);