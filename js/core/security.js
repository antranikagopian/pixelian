/**
 * URL protocol validation for links, resources, and navigation.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* CONSTANTS */

// These protocols are blocked even when explicitly allowed.
const FORBIDDEN_URL_PROTOCOLS = new Set([
    'javascript:', 'data:', 'vbscript:', 'file:'
]);

/* PUBLIC API */

/**
 * URL protocol validation.
 *
 * Relative URLs resolve against the current origin. Forbidden
 * protocols are rejected even when explicitly allow-listed.
 *
 * Protocol validation does not establish destination trust.
 *
 * @param {*} url - Value to validate.
 * @param {Object} [options]
 * @param {string[]} [options.allowedProtocols] - Allowed protocols.
 *   Defaults to ['http:', 'https:'].
 * @returns {boolean} True when the protocol is permitted.
 */
export function isSafeUrl(url, { allowedProtocols = ['http:', 'https:'] } = {})
{
    if (typeof url !== 'string' || !url) return false;

    try
    {
        const parsed = new URL(url, window.location.origin);
        const protocol = parsed.protocol.toLowerCase();

        if (FORBIDDEN_URL_PROTOCOLS.has(protocol)) return false;

        return allowedProtocols.includes(protocol);
    }
    catch
    {
        return false;
    }
}