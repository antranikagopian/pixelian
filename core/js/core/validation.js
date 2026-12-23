/**
 * Shared enum normalization and status payload validation.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { isValidCompactDateTime } from './dates.js';
import { isSafeUrl } from './security.js';

/* ENUMS */

/**
 * Numeric and named enum values.
 *
 * Numeric strings resolve through the supplied code map.
 * Canonical names are checked against the supplied valid set.
 *
 * @param {*} input - Numeric code or string name.
 * @param {Object} options
 * @param {Object} options.codeMap - Numeric code to name map.
 * @param {Set<string>} options.validSet - Canonical names.
 * @returns {string|null} Normalized name, or null if unknown.
 */
export function normalizeEnum(input, { codeMap, validSet })
{
    /* Numeric codes in JSON strings */
    if (typeof input === 'string' && /^\d+$/.test(input.trim()))
    {
        input = Number(input);
    }

    if (typeof input === 'number' && codeMap)
    {
        return codeMap[input] || null;
    }

    if (typeof input === 'string' && validSet)
    {
        return validSet.has(input) ? input : null;
    }

    return null;
}

/* PAYLOAD */

/**
 * Remote status payload validation.
 *
 * The caller defines supported codes, canonical names, and
 * statuses that require a URL. Compact timestamps and supplied
 * URLs must pass the shared validators.
 *
 * @param {*} data - Parsed response.
 * @param {Object} options
 * @param {Object} options.codeMap - Numeric code to name map.
 * @param {Set<string>} options.validSet - Canonical names.
 * @param {string[]} [options.urlRequiredFor=[]] - Statuses
 *   that require a URL.
 * @returns {Object|null} Normalized status, setAt, modifiedAt,
 *   and url properties, or null when validation fails.
 */
export function validateStatusPayload(data, { codeMap, validSet, urlRequiredFor = [] })
{
    if (!data || typeof data !== 'object') return null;

    const status = normalizeEnum(data.status, { codeMap, validSet });

    if (!status) return null;
    if (!isValidCompactDateTime(data.setAt)) return null;

    if (data.modifiedAt != null && !isValidCompactDateTime(data.modifiedAt))
    {
        return null;
    }

    if (data.url != null && !isSafeUrl(data.url)) return null;
    if (urlRequiredFor.includes(status) && !data.url) return null;

    return {
        status,
        setAt: data.setAt,
        modifiedAt: data.modifiedAt || null,
        url: data.url || null
    };
}