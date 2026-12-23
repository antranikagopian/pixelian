/**
 * Shared icon actions and clipboard feedback.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { renderIcon } from './icons.js';
import { copyToClipboard, wait } from './utils.js';
import { setLinkTarget } from './security.js';

/* CONSTANTS */

const COPY_FEEDBACK_MS = 1500;

/* PUBLIC API */

/**
 * Create an accessible shared action button or navigation link.
 *
 * @param {string} icon - Core icon name.
 * @param {string} label - Accessible action label.
 * @param {Object} [options] - Action options.
 * @param {string} [options.href] - Navigation destination.
 * @param {boolean} [options.iconOnly=false] - Hide visible label.
 * @param {Function} [options.onClick] - Activation callback.
 * @param {AbortSignal} [options.signal] - Listener cleanup signal.
 * @returns {HTMLElement} Native button or anchor.
 */
export function createActionButton(icon, label, { href, iconOnly = false, onClick, signal } = {})
{
    const element = document.createElement(href ? 'a' : 'button');

    element.className = iconOnly
        ? 'core-panel-btn core-action is-icon-only'
        : 'core-button core-action';

    if (href)
    {
        element.href = href;
        setLinkTarget(element);
    }
    else
    {
        element.type = 'button';
    }

    element.title = label;
    element.setAttribute('aria-label', label);

    const symbol = document.createElement('span');
    symbol.className = 'core-action-icon';

    renderIcon(symbol, icon);
    element.appendChild(symbol);

    if (!iconOnly)
    {
        const text = document.createElement('span');

        text.className = 'core-action-label';
        text.textContent = label;

        element.appendChild(text);
    }

    if (typeof onClick === 'function')
    {
        element.addEventListener('click', onClick, { signal });
    }

    return element;
}

/**
 * Update an action icon without replacing its label.
 *
 * @param {HTMLElement} element - Shared action element.
 * @param {string} icon - Core icon name.
 * @returns {void}
 */
export function setActionIcon(element, icon)
{
    const symbol = element.querySelector('.core-action-icon');

    if (symbol) renderIcon(symbol, icon);
}

/**
 * Create a clipboard button and accessible feedback region.
 *
 * @param {string} text - Plain text to copy.
 * @param {Object} [options] - Clipboard action options.
 * @param {string} [options.label='Copy'] - Visible action label.
 * @param {string} [options.title='Copy text'] - Accessible name.
 * @returns {Object} Button and status region.
 */
export function createCopyButton(text, { label = 'Copy', title = 'Copy text' } = {})
{
    const button = createActionButton('copy', label);

    button.title = title;
    button.setAttribute('aria-label', title);

    const status = document.createElement('span');

    status.className = 'sr-only';
    status.setAttribute('role', 'status');

    let request = 0;

    button.addEventListener('click', async () =>
    {
        const current = ++request;
        const copied = await copyToClipboard(text);

        if (!button.isConnected || current !== request) return;

        button.classList.toggle('is-copied', copied);
        button.title = copied ? 'Copied!' : 'Copy failed';

        setActionIcon(button, copied ? 'check' : 'warning');

        status.textContent = copied
            ? 'Copied to clipboard.'
            : 'Unable to copy to clipboard.';

        await wait(COPY_FEEDBACK_MS);

        if (!button.isConnected || current !== request) return;

        button.classList.remove('is-copied');
        button.title = title;

        setActionIcon(button, 'copy');
        status.textContent = '';
    });

    return { button, status };
}