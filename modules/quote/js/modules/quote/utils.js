/**
 * Quotation normalization, attribution, and publication actions.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { parseDate, formatDate } from '../../core/dates.js';
import { normalizeTags, buildPath } from '../../core/strings.js';
import { createActionButton, createCopyButton } from '../../core/buttons.js';

/* PUBLIC API */

/**
 * Normalize quotations and optional publication metadata.
 *
 * @param {Array} items - Strings or quotation records.
 * @returns {Object[]} Normalized quotation records.
 */
export function normalizeQuotes(items)
{
    if (!Array.isArray(items)) return [];

    const quotes = [];
    const ids = new Set();

    for (const item of items)
    {
        const record = typeof item === 'string' ? { text: item } : item;

        if (typeof record?.text !== 'string' || !record.text.trim()) continue;

        let id = typeof record.id === 'string' ? record.id.trim() : '';

        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || ids.has(id))
        {
            id = '';
        }

        if (id) ids.add(id);

        const date = typeof record.publishedAt === 'string'
            ? record.publishedAt.trim()
            : '';

        const publishedAt = /^\d{8}$/.test(date)
            && date.slice(0, 4) !== '0000'
            && parseDate(date) !== null
                ? date
                : '';

        const tags = normalizeTags(record.tags);
        const tagLabels = normalizeTags(record.tags, { preserveLabels: true });

        quotes.push(
        {
            id,
            text: record.text.trim(),
            author: typeof record.author === 'string'
                ? record.author.trim()
                : '',
            source: typeof record.source === 'string'
                ? record.source.trim()
                : '',
            publishedAt,
            tags,
            tagLabels
        });
    }

    return quotes;
}

/**
 * Format inline attribution with its leading separator.
 *
 * @param {Object} quote - Normalized quotation.
 * @param {Object} [options] - Attribution visibility.
 * @param {boolean} [options.showAuthor=true] - Include author.
 * @param {boolean} [options.showSource=true] - Include source.
 * @returns {string} Formatted attribution or an empty string.
 */
export function formatQuoteAttribution(quote, { showAuthor = true, showSource = true } = {})
{
    const author = showAuthor ? quote.author : '';
    const source = showSource ? quote.source : '';

    if (author && source) return ` - ${author} (${source})`;
    if (author) return ` - ${author}`;
    if (source) return ` - ${source}`;

    return '';
}

/**
 * Format a quotation and all available attribution as plain text.
 *
 * @param {Object} quote - Normalized quotation.
 * @returns {string} Complete quotation text.
 */
export function formatQuoteText(quote)
{
    return quote.text + formatQuoteAttribution(quote);
}

/**
 * Construct an absolute quotation permalink.
 *
 * @param {string} id - Normalized quotation identifier.
 * @param {string} [pathPrefix=''] - Optional command path prefix.
 * @returns {string|null} Absolute URL or null for an invalid ID.
 */
export function getQuotePermalink(id, pathPrefix = '')
{
    if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))
    {
        return null;
    }

    const prefix = typeof pathPrefix === 'string'
        ? pathPrefix.split('/').filter(Boolean)
        : [];

    const path = buildPath([...prefix, 'quotes', id]);

    return new URL(path, window.location.origin).href;
}

/**
 * Create shared quotation copying and permalink actions.
 *
 * @param {Object} quote - Normalized quotation.
 * @param {Object} [options] - Action visibility and destination.
 * @param {string|null} [options.url=null] - Quotation permalink.
 * @param {boolean} [options.showCopy=true] - Display Copy.
 * @param {boolean} [options.showLink=true] - Display Link.
 * @returns {HTMLElement} Shared action container.
 */
export function createQuoteActions(quote, { url = null, showCopy = true, showLink = true } = {})
{
    const actions = document.createElement('div');

    actions.className = 'core-actions';

    if (showCopy)
    {
        const { button, status } = createCopyButton(
            formatQuoteText(quote),
            { title: 'Copy quotation' }
        );

        actions.append(button, status);
    }

    if (showLink && url)
    {
        const link = createActionButton('link', 'Link', { href: url });

        link.title = 'Open quotation permalink';
        link.setAttribute('aria-label', link.title);

        actions.appendChild(link);
    }

    return actions;
}

/**
 * Create an accessible quotation publication date.
 *
 * @param {Object} quote - Normalized quotation.
 * @returns {HTMLTimeElement|null} Publication date element.
 */
export function createQuoteDate(quote)
{
    const formatted = formatDate(quote.publishedAt, { style: 'compact' });

    if (!formatted) return null;

    const date = document.createElement('time');

    date.dateTime = formatted;

    const label = document.createElement('span');

    label.className = 'core-meta-label';
    label.textContent = 'Published: ';

    date.append(label, document.createTextNode(formatted));

    return date;
}