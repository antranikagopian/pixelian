/**
 * Shared project status definitions and data normalization.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { normalizeEnum } from './validation.js';
import { isSafeUrl } from './security.js';

/* CONSTANTS */

export const PROJECT_STATUS_CODES = Object.freeze(
{
    1: 'shipped',
    2: 'development',
    3: 'paused',
    4: 'scheduled'
});

export const PROJECT_STATUSES = Object.freeze(Object.values(PROJECT_STATUS_CODES));

const VALID_STATUSES = new Set(PROJECT_STATUSES);
const SETAT_REQUIRED_STATUSES = new Set(['development', 'paused', 'scheduled']);

/* PUBLIC API */

/**
 * Normalize a project status code or canonical name.
 *
 * @param {*} input - Candidate status.
 * @returns {string|null} Canonical name, or null if unsupported.
 */
export function normalizeProjectStatus(input)
{
    return normalizeEnum(input, { codeMap: PROJECT_STATUS_CODES, validSet: VALID_STATUSES });
}

/**
 * Check whether a value is a canonical project status name.
 *
 * @param {*} input - Candidate status name.
 * @returns {boolean}
 */
export function isProjectStatus(input)
{
    return VALID_STATUSES.has(input);
}

/**
 * Check whether a canonical status requires setAt.
 *
 * @param {string} status - Canonical status name.
 * @returns {boolean}
 */
export function requiresProjectSetAt(status)
{
    return SETAT_REQUIRED_STATUSES.has(status);
}

/**
 * Resolve keyed links and optionally convert legacy arrays.
 *
 * This function preserves link values without validating URLs.
 * Legacy entries without a truthy url are omitted.
 *
 * @param {*} links - Keyed links or a legacy array.
 * @param {Object} [options]
 * @param {boolean} [options.allowLegacy=false] - Accept arrays.
 * @returns {Object} Links keyed by identifier.
 */
export function mapProjectLinks(links, { allowLegacy = false } = {})
{
    if (!links || typeof links !== 'object') return {};
    if (!Array.isArray(links)) return links;
    if (!allowLegacy) return {};

    const map =
    {
    };

    links.forEach((link, i) =>
    {
        if (link && link.url) map[`link-${i}`] = link;
    });

    return map;
}

/**
 * Normalize project links and discard invalid entries individually.
 *
 * @param {*} links - Keyed links or a legacy array.
 * @param {Object} [options]
 * @param {boolean} [options.allowLegacy=false] - Accept arrays.
 * @param {boolean} [options.preserveMetadata=false] - Keep fields.
 * @param {string[]} [options.allowedProtocols] - URL protocols.
 *   Defaults to HTTP and HTTPS.
 * @returns {Object} Valid links keyed by identifier.
 */
export function normalizeProjectLinks(links, { allowLegacy = false, preserveMetadata = false, allowedProtocols = ['http:', 'https:'] } = {})
{
    const map = mapProjectLinks(links, { allowLegacy });
    const entries = [];

    for (const [key, link] of Object.entries(map))
    {
        if (!link || typeof link !== 'object') continue;
        if (typeof link.url !== 'string' || !link.url.trim()) continue;
        if (!isSafeUrl(link.url, { allowedProtocols })) continue;

        const normalized = preserveMetadata
            ? { ...link }
            : { url: link.url, label: typeof link.label === 'string' ? link.label : null };

        entries.push([key, normalized]);
    }

    return Object.fromEntries(entries);
}