/**
 * Allow-list HTML sanitization and escaping helpers.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { isSafeUrl } from './security.js';

/* CONSTANTS */

// Default rules allow basic rich text without active content.
export const DEFAULT_RULES =
{
    allowedTags:
    [
        'p',
        'br',
        'hr',
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'ul',
        'ol',
        'li',
        'strong',
        'em',
        'b',
        'i',
        'u',
        's',
        'del',
        'ins',
        'a',
        'code',
        'pre',
        'blockquote'
    ],
    allowedAttrs:
    {
        a: ['href', 'title']
    },
    allowedProtocols:
    [
        'http',
        'https',
        'mailto'
    ]
};

/* ESCAPING */

/**
 * HTML text escaping.
 *
 * Uses the browser's HTML serializer to encode text.
 * Use escapeAttr() for quoted attribute values.
 *
 * @param {*} text - Value to escape.
 * @returns {string} Escaped HTML text.
 */
export function escapeHTML(text)
{
    const div = document.createElement('div');

    div.textContent = String(text ?? '');

    return div.innerHTML;
}

/**
 * Quoted HTML attribute escaping.
 *
 * Encodes HTML-sensitive characters and both quote characters.
 * URL attributes still require separate protocol validation.
 *
 * @param {*} text - Value to escape.
 * @returns {string} Escaped attribute value.
 */
export function escapeAttr(text)
{
    return String(text ?? '')
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"')
        .replace(/'/g, '&#39;');
}

/* SANITIZATION */

/**
 * HTML sanitization rules.
 *
 * Missing rule properties fall back to DEFAULT_RULES.
 * Custom allow-lists must contain only trusted tags and
 * attributes.
 *
 * @param {string} html - HTML to sanitize.
 * @param {Object} [rules] - Rule overrides.
 * @param {string[]} [rules.allowedTags] - Allowed elements.
 * @param {Object} [rules.allowedAttrs] - Attributes by element.
 * @param {string[]} [rules.allowedProtocols] - URL protocols.
 * @returns {string} Filtered HTML.
 */
export function sanitizeHTML(html, rules = {})
{
    if (typeof html !== 'string' || !html.trim()) return '';

    const merged =
    {
        allowedTags: rules.allowedTags ?? DEFAULT_RULES.allowedTags,
        allowedAttrs: rules.allowedAttrs ?? DEFAULT_RULES.allowedAttrs,
        allowedProtocols: rules.allowedProtocols ?? DEFAULT_RULES.allowedProtocols
    };

    const allowedTags = new Set(
        merged.allowedTags.map(t => t.toLowerCase())
    );

    const allowedProtocols = new Set(
        merged.allowedProtocols.map(p => p.toLowerCase())
    );

    // Inert document for HTML inspection.
    const doc = new DOMParser().parseFromString(
        `<div id="__sanitize_root">${html}</div>`,
        'text/html'
    );

    const root = doc.getElementById('__sanitize_root');

    if (!root) return '';

    /**
     * Child-first filtering preserves sanitized descendants
     * when unwrapping a parent.
     *
     * @param {Node} node - Node to sanitize.
     */
    function walk(node)
    {
        for (const child of Array.from(node.childNodes))
        {
            walk(child);
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const tag = node.tagName.toLowerCase();

        if (!allowedTags.has(tag))
        {
            const parent = node.parentNode;

            if (parent)
            {
                while (node.firstChild)
                {
                    parent.insertBefore(node.firstChild, node);
                }

                parent.removeChild(node);
            }

            return;
        }

        const allowed = (merged.allowedAttrs[tag] || []).map(a => a.toLowerCase());

        for (const attr of Array.from(node.attributes))
        {
            const name = attr.name.toLowerCase();

            if (!allowed.includes(name))
            {
                node.removeAttribute(attr.name);
                continue;
            }

            if (name === 'href' || name === 'src')
            {
                const value = String(attr.value || '').trim();

                if (value.startsWith('#') || value.startsWith('/') || value.startsWith('./') || value.startsWith('../'))
                {
                    continue;
                }

                if (!isSafeUrl(value, { allowedProtocols: [...allowedProtocols].map(p => p.endsWith(':') ? p : `${p}:`) }))
                {
                    node.removeAttribute(attr.name);
                }
            }
        }

        // Source page isolation for opened links.
        if (tag === 'a')
        {
            node.setAttribute('rel', 'noopener noreferrer');
            node.setAttribute('target', '_blank');
        }
    }

    // Serialization wrapper.
    for (const child of Array.from(root.childNodes))
    {
        walk(child);
    }

    return root.innerHTML;
}