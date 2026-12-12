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

/* PUBLIC API */

const configuredModules = readInlineData('modules')?.modules;
const hasModuleList = Array.isArray(configuredModules);
const _raw = hasModuleList ? configuredModules : FALLBACK;

if (configuredModules != null && !hasModuleList)
{
    console.warn('[modules] Expected an array. Using the default module list.');
}
const _active = _raw
    .map(entry => typeof entry === 'string' ? { name: entry } : entry)
    .filter(entry => typeof entry?.name === 'string' && /^[a-z0-9_-]+$/i.test(entry.name));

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
 * Modules to load at boot, in the order listed in data/modules.json.
 * Modules not present on disk are silently skipped. Each descriptor
 * carries a `mount` object with target/position from the manifest
 * entry (or undefined when the entry was a plain string).
 *
 * @type {Array<{ name: string, config: Object, init: Function, mount: { target?: string, position?: string } }>}
 */
export const MODULE_LIST = _loaded.filter(Boolean);