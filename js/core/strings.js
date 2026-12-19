/**
 * Shared string formatting and manipulation helpers.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/**
 * Caller-supplied values.
 */
function getOwnValue(object, key)
{
    return object != null && Object.hasOwn(object, key)
        ? object[key]
        : undefined;
}

/**
 * Message template resolution.
 * Uses fallback templates when the primary key is missing.
 * Unmatched substitution variables become empty strings.
 *
 * @param {Object} templates - Primary templates.
 * @param {string} key - Template key.
 * @param {Object} [vars] - Substitution variables.
 * @param {Object} [fallback] - Fallback templates.
 * @returns {string} Resolved message.
 */
export function formatMessage(templates, key, vars = {}, fallback = {})
{
    const template = getOwnValue(templates, key)
        ?? getOwnValue(fallback, key)
        ?? '';

    return String(template).replace(/\{(\w+)\}/g, (_, name) =>
        getOwnValue(vars, name) ?? ''
    );
}

/**
 * Maximum text length including suffix.
 *
 * @param {string} text - Source text.
 * @param {number} maxLength - Maximum result length.
 * @param {string} [suffix='…'] - Truncation suffix.
 * @returns {string} Truncated text.
 */
export function truncate(text, maxLength, suffix = '…')
{
    const s = String(text ?? '');

    if (maxLength <= 0) return '';
    if (s.length <= maxLength) return s;
    if (suffix.length >= maxLength) return suffix.slice(0, maxLength);

    return s.slice(0, maxLength - suffix.length) + suffix;
}

/**
 * Lowercase ASCII slug.
 *
 * @param {string} text - Source text.
 * @returns {string} URL-safe slug.
 */
export function slugify(text)
{
    return String(text ?? '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

/**
 * Construct a root-relative path from encoded segments.
 *
 * @param {string[]} segments - Individual path segments.
 * @returns {string} Root-relative path.
 */
export function buildPath(segments)
{
    return '/' + segments.map(segment => encodeURIComponent(segment)).join('/');
}

/**
 * Format a lowercase tag with hyphen-separated words.
 *
 * @param {string} text - Source tag.
 * @returns {string} Formatted tag without a leading hashtag.
 */
export function formatTag(text)
{
    return String(text ?? '')
        .trim()
        .replace(/^#+\s*/, '')
        .toLowerCase()
        .replace(/\s+/g, '-');
}

/**
 * Normalize unique, nonempty tags in their original order.
 *
 * @param {string[]} tags - Source tag values.
 * @param {Object} [options] - Label formatting options.
 * @param {boolean} [options.preserveLabels=false] - Preserve labels.
 * @returns {string[]} Unique tags or display labels.
 */
export function normalizeTags(tags, { preserveLabels = false } = {})
{
    if (!Array.isArray(tags)) return [];

    const values = new Map();

    for (const tag of tags)
    {
        if (typeof tag !== 'string') continue;

        const key = formatTag(tag);

        if (!key || values.has(key)) continue;

        const label = preserveLabels
            ? tag.trim().replace(/^#+\s*/, '')
            : key;

        values.set(key, label);
    }

    return [...values.values()];
}

/**
 * Trimmed nonempty paragraphs.
 *
 * @param {string} text - Source text.
 * @returns {string[]} Non-empty paragraphs.
 */
export function splitParagraphs(text)
{
    if (!text) return [];

    return String(text)
        .replace(/\r\n?/g, '\n')
        .split('\n\n')
        .map(p => p.trim())
        .filter(Boolean);
}

/**
 * Longest shared prefix.
 *
 * @param {string[]} strings - Strings to compare.
 * @returns {string} Common prefix, or empty string if none.
 */
export function longestCommonPrefix(strings)
{
    if (strings.length === 0) return '';

    let prefix = strings[0];

    for (let i = 1; i < strings.length; i++)
    {
        while (!strings[i].startsWith(prefix))
        {
            prefix = prefix.slice(0, -1);

            if (!prefix) return '';
        }
    }

    return prefix;
}