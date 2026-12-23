/**
 * Shared error dialogs and URL-triggered error handling.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { loadCSS } from './loader.js';
import { Panel } from './panel.js';
import { ICON_CLOSE } from './icons.js';

/* CONSTANTS */

const DEFAULT_MESSAGE = 'An unexpected error occurred.';

/* STATE */

let _urlErrorDialog = null;

/* ERROR DIALOG */

/**
 * Error presentation modes.
 */
export class ErrorDialog
{
    /**
     * Dialog renderer and mount target.
     *
     * @param {Object} [options] - Dialog options.
     * @param {string|HTMLElement} [options.target='#module'] - Mount element or selector.
     * @param {'panel'|'overlay'|Function} [options.mode='panel'] - Built-in mode or a 
     *   renderer that receives an object with title, message, and container and manages 
     *   its own cleanup.
     * @param {string} [options.panelId='error-dialog'] - Window identifier for panel mode.
     */
    constructor({ target = '#module', mode = 'panel', panelId = 'error-dialog' } = {})
    {
        this.container = typeof target === 'string'
            ? document.querySelector(target)
            : target;
        this.mode = mode;
        this.panelId = panelId;
        this.panel = null;
        this.overlay = null;
        this._loaded = false;
        this._escTarget = null;
        this._escHandler = null;
    }

    /**
     * Configured error renderer.
     *
     * @param {string} title - Dialog title.
     * @param {string} message - Error message.
     * @returns {Promise<void>} Resolves after invoking the renderer.
     */
    async show(title, message)
    {
        try
        {
            await this._ensureCSS();
        }
        catch {}

        this.hide();

        if (typeof this.mode === 'function')
        {
            this.mode({ title, message, container: this.container });
            return;
        }

        if (!this.container) return;

        if (this.mode === 'overlay')
        {
            this._showOverlay(title, message);
            this._attachEscapeHandler(document);
            return;
        }

        this._showPanel(title, message);
        this._attachEscapeHandler(this.panel.element);
    }

    /**
     * Dialog and keyboard listener cleanup.
     *
     * @returns {void}
     */
    hide()
    {
        this._detachEscapeHandler();

        if (this.panel)
        {
            this.panel.destroy();
            this.panel = null;
        }

        if (this.overlay)
        {
            this.overlay.remove();
            this.overlay = null;
        }
    }

    /**
     * Stylesheet retry after failure. 
     */
    async _ensureCSS()
    {
        if (this._loaded) return;

        await loadCSS('/css/error.css');
        this._loaded = true;
    }

    /** 
     * Escape key scope. 
     */
    _attachEscapeHandler(target)
    {
        this._escTarget = target;
        this._escHandler = (event) =>
        {
            if (event.key !== 'Escape' || event.defaultPrevented)
            {
                return;
            }

            event.preventDefault();
            event.stopPropagation();
            this.hide();
        };

        target.addEventListener('keydown', this._escHandler, true);
    }

    /**
     * Listener lifetime. The listener must be gone before its target 
     * is destroyed or replaced. 
     */
    _detachEscapeHandler()
    {
        if (!this._escTarget) return;

        this._escTarget.removeEventListener(
            'keydown',
            this._escHandler,
            true
        );
        this._escTarget = null;
        this._escHandler = null;
    }

    /**
     * Close-only error panel.
     */
    _showPanel(title, message)
    {
        this.panel = new Panel({
            title: title || 'Error',
            icon: 'warning',
            id: this.panelId,
            draggable: true,
            showMinimize: false,
            showMaximize: false,
            autoMaximizeMobile: false,
            zIndexBase: 4000,
            minWidth: 320,
            minHeight: 160,
            className: 'core-error-panel'
        });

        const body = document.createElement('div');
        body.className = 'core-error-message';
        body.setAttribute('role', 'alert');
        body.textContent = message || DEFAULT_MESSAGE;
        this.panel.appendContent(body);

        const element = this.panel.element;
        element.dataset.transient = 'true';
        element.tabIndex = -1;

        this.container.appendChild(element);
        this.panel.mountWindow();
        element.focus({ preventScroll: true });
    }

    /**
     * Dismissible full-page error overlay.
     *
     * @param {string} title - Error title.
     * @param {string} message - Error message.
     */
    _showOverlay(title, message)
    {
        const overlay = document.createElement('div');
        overlay.className = 'core-error-overlay';
        overlay.innerHTML = 
        `<div class="core-error-overlay-dialog" role="alertdialog" aria-modal="true" aria-labelledby="core-error-title" aria-describedby="core-error-body" tabindex="-1">
                <div class="core-error-overlay-header">
                    <span class="core-error-overlay-title" id="core-error-title"></span>
                    <button class="core-error-overlay-close" type="button" aria-label="Close">${ICON_CLOSE}</button>
                </div>
                <div class="core-error-overlay-body" id="core-error-body"></div>
            </div>`;

        const dialog = overlay.querySelector('.core-error-overlay-dialog');
        const heading = dialog.querySelector('.core-error-overlay-title');
        const body = dialog.querySelector('.core-error-overlay-body');
        const closeButton = dialog.querySelector('.core-error-overlay-close');

        heading.textContent = title || 'Error';
        body.textContent = message || DEFAULT_MESSAGE;

        closeButton.addEventListener('click', () => this.hide());
        overlay.addEventListener('click', (event) =>
        {
            if (event.target === overlay) this.hide();
        });

        this.overlay = overlay;
        document.body.appendChild(overlay);
        dialog.focus({ preventScroll: true });
    }
}

/* URL ERRORS */

/**
 * URL error presentation and cleanup.
 *
 * @param {string|number} code - Error code to display.
 * @param {Object} [messages={}] - Messages keyed by error code.
 * @param {Object} [options] - URL dialog options.
 * @param {string|HTMLElement} [options.target='#module'] -
 *   Mount target used when the panel service is first created.
 * @returns {void}
 */
export function showUrlErrorDialog(code, messages = {}, { target = '#module' } = {})
{
    if (!code) return;

    if (!_urlErrorDialog)
    {
        _urlErrorDialog = new ErrorDialog({
            target,
            mode: 'panel',
            panelId: 'error-dialog-url'
        });
    }

    const message = messages[code] || DEFAULT_MESSAGE;
    _urlErrorDialog.show(`Error ${code}`, message);
    stripUrlErrorParam(messages);
}

/**
 * History cleanup for recognized error codes.
 * Preserve the other query parameters, fragment, and history state.
 *
 * @param {Object} [messages={}] - Messages keyed by error code.
 * @returns {void}
 */
export function stripUrlErrorParam(messages = {})
{
    const url = new URL(window.location.href);
    const code = url.searchParams.get('error');
    if (!code || !messages[code]) return;

    url.searchParams.delete('error');
    const target = url.pathname + url.search + url.hash;

    try
    {
        history.replaceState(history.state, '', target);
    }
    catch {}
}