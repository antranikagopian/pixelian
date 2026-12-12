/**
 * Card rendered as a headerless panel.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { Panel } from '../../core/panel.js';

/* PUBLIC API */

export class Card
{
    /**
     * @param {Object} [options]
     * @param {string} [options.target='#module'] - container selector
     * @param {'first'|'last'} [options.position='first'] - where to
     *   insert
     * @param {Object} [options.data] - content from /data/card.json
     */
    constructor({ target = '#module', position = 'first', data } = {})
    {
        this.container = document.querySelector(target);
        this.position = position;
        this.data = data;
    }

    /**
     * @returns {Promise<void>}
     */
    async init()
    {
        if (!this.container) return;

        const content = this.data || {
            heading: 'Welcome',
            body: 'Add content to /data/card.json to customize this card.'
        };

        const panel = new Panel({ showHeader: false });

        const h2 = document.createElement('h2');
        h2.textContent = content.heading || '';
        const p = document.createElement('p');
        p.textContent = content.body || '';
        panel.appendContent(h2, p);

        if (this.position === 'last')
        {
            this.container.appendChild(panel.element);
        }
        else
        {
            this.container.insertBefore(panel.element, this.container.firstChild);
        }
    }
}

/**
 * Card readiness. The promise resolves when the card is ready.
 *
 * @param {Object} [options] - Same options as Card constructor.
 * @returns {Promise<void>}
 */
export function initCard(options)
{
    const card = new Card(options);
    return card.init();
}