/**
 * URL protocol validation and link-target handling.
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

/**
 * Apply the browsing target for a navigation link.
 *
 * Cross-origin HTTP links open in a separate browsing context.
 * Other links retain native navigation behavior.
 *
 * @param {HTMLAnchorElement} link - Navigation link.
 */
export function setLinkTarget(link)
{
    const href = link.getAttribute('href');

    link.removeAttribute('target');

    if (!href) return;

    try
    {
        const url = new URL(href, document.baseURI);

        if ((url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== window.location.origin)
        {
            link.target = '_blank';
            link.relList.remove('opener');
            link.relList.add('noopener', 'noreferrer');
        }
    }
    catch {}
}