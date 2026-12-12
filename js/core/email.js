/**
 * Shared email masking, encoding, and decoding helpers.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/**
 * Masked email address.
 * 
 * @param {string} user - Email username.
 * @param {string} domain - Email domain.
 * @returns {string} Masked address, or empty string if incomplete.
 */
export function maskEmail(user, domain)
{
    if (!user || !domain) return '';

    return `${user} [at] ${String(domain).replace(/\./g, ' [dot] ')}`;
}

/**
 * Client-side email encoding.
 * Base64 encoding provides obfuscation, not encryption.
 *
 * @param {string} user - Email username.
 * @param {string} domain - Email domain.
 * @returns {string} Base64 payload.
 * @throws {DOMException} If the input cannot be encoded by btoa().
 */
export function encodeEmail(user, domain)
{
    return btoa(`${user}|${domain}`);
}

/**
 * Email payload decoding.
 * 
 * @param {string} payload - Base64 payload.
 * @returns {{user: string, domain: string}|null} Decoded address, or null 
 *   if invalid or incomplete.
 */
export function decodeEmail(payload)
{
    try
    {
        const [user, domain] = atob(payload).split('|');

        if (!user || !domain) return null;

        return { user, domain };
    }
    catch
    {
        return null;
    }
}