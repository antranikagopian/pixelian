/**
 * Shared theme-aware tag presentation.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { normalizeTags } from './strings.js';

/* PUBLIC API */

/**
 * Create a collection of normalized, unique text tags.
 *
 * @param {string[]} tags - Source tag values.
 * @param {Object} [options] - Additional styling classes.
 * @param {string} [options.className=''] - Collection classes.
 * @param {string} [options.tagClassName=''] - Individual tag classes.
 * @returns {HTMLElement|null} Tag collection or null when empty.
 */
export function createTagList(tags, { className = '', tagClassName = '' } = {})
{
    const values = normalizeTags(tags);

    if (!values.length) return null;

    const container = document.createElement('div');

    container.className = ['core-tags', className].filter(Boolean).join(' ');

    for (const value of values)
    {
        const tag = document.createElement('span');

        tag.className = ['core-tag', tagClassName].filter(Boolean).join(' ');
        tag.textContent = value;

        container.appendChild(tag);
    }

    return container;
}