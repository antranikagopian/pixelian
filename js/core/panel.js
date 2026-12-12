/**
 * Shared panel frame with an optional header and window behavior.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { Window } from './window.js';
import { EVENTS } from './events.js';
import { renderIcon } from './icons.js';

/* PUBLIC API */

export class Panel
{
    /**
     * Panel configuration and optional window behavior.
     *
     * @param {Object} [options] - Panel configuration.
     * @param {string} [options.title=''] - Header title.
     * @param {string} [options.icon=''] - Header and taskbar icon.
     * @param {boolean} [options.showHeader=true] - Show header.
     * @param {string|null} [options.id=null] - Unique panel ID.
     * @param {boolean|null} [options.draggable=null]
     *   Defaults to true when a header and ID are present.
     * @param {boolean} [options.showMinimize=true] - Minimize control.
     * @param {boolean} [options.showMaximize=true] - Maximize control.
     * @param {boolean|null} [options.showInTaskbar=null]
     *   Defaults to showMinimize.
     * @param {boolean} [options.persistInTaskbar=false]
     *   Retain the taskbar entry after closure.
     * @param {boolean} [options.autoMaximizeMobile=false]
     *   Automatically maximize on mobile.
     * @param {string|null} [options.label=null] - Taskbar label.
     *   Defaults to title.
     * @param {Object|null} [options.taskbarGroup=null]
     *   Optional taskbar group descriptor.
     * @param {string} options.taskbarGroup.id - Group identifier.
     * @param {string} [options.taskbarGroup.label] - Group label.
     * @param {string} [options.taskbarGroup.icon] - Group icon.
     * @param {number} [options.zIndexBase=2000] - Stacking tier.
     * @param {number} [options.minWidth=260] - Minimum width in px.
     * @param {number} [options.minHeight=80] - Minimum height in px.
     * @param {string} [options.className=''] - Additional CSS classes.
     * @throws {Error} When a draggable panel lacks a header or ID.
     */
    constructor({ title = '', icon = '', showHeader = true, id = null, draggable = null, showMinimize = true, showMaximize = true, showInTaskbar = null, persistInTaskbar = false, autoMaximizeMobile = false, label = null, taskbarGroup = null, zIndexBase = 2000, minWidth = 260, minHeight = 80, className = '' } = {})
    {
        if (draggable === null) draggable = showHeader && id !== null;
        if (showInTaskbar === null) showInTaskbar = showMinimize;
        if (label === null) label = title;

        if (draggable && !showHeader)
        {
            throw new Error('Panel: draggable requires showHeader: true.');
        }
        if (draggable && !id)
        {
            throw new Error('Panel: draggable requires an id.');
        }

        this._id = id;
        this._draggable = draggable;
        this._showMinimize = showMinimize;
        this._showMaximize = showMaximize;
        this._persistInTaskbar = persistInTaskbar;
        this._autoMaximizeMobile = autoMaximizeMobile;
        this._zIndexBase = zIndexBase;
        this._minWidth = minWidth;
        this._minHeight = minHeight;
        this.window = null;

        this.el = document.createElement('div');
        this.el.className = 'core-panel' +
            (showHeader ? '' : ' core-panel-no-header') +
            (className ? ' ' + className : '');

        this._header = null;
        this._icon = null;
        this._title = null;

        if (showHeader)
        {
            this._header = document.createElement('div');
            this._header.className = 'core-panel-header';

            this._icon = document.createElement('span');
            this._icon.className = 'core-panel-icon';
            this._icon.setAttribute('aria-hidden', 'true');
            renderIcon(this._icon, icon);

            this._title = document.createElement('span');
            this._title.className = 'core-panel-title';
            this._title.textContent = title;
            this._title.title = title;

            this._header.appendChild(this._icon);
            this._header.appendChild(this._title);
            this.el.appendChild(this._header);
        }

        this._content = document.createElement('div');
        this._content.className = 'core-panel-content';
        this.el.appendChild(this._content);

        if (draggable)
        {
            this._pendingWindow =
            {
                label,
                icon,
                taskbarGroup,
                showInTaskbar,
                showMinimize,
                showMaximize,
                persistInTaskbar,
                autoMaximizeMobile
            };
        }
    }

    /* Public API */

    /** 
     * @returns {HTMLElement} Root .core-panel element. 
     */
    get element()
    {
        return this.el;
    }

    /** 
     * @returns {HTMLElement} .core-panel-content element. 
     */
    get content()
    {
        return this._content;
    }

    /** 
     * @returns {boolean} Whether the panel renders a title bar.
     */
    get hasHeader()
    {
        return this._header !== null;
    }

    /** 
     * @returns {boolean} Whether the panel has been wrapped in a Window. 
     */
    get hasWindow()
    {
        return this.window !== null;
    }

    /* Title and icon */

    /**
     * Panel header title. No-op when showHeader was false.
     * 
     * @param {string} text New title.
     * @returns {Panel} This panel (for chaining).
     */
    setTitle(text)
    {
        if (this._title)
        {
            this._title.textContent = text;
            this._title.title = text;
        }
        if (this.window)
        {
            this.window.label = text;
            EVENTS.emit('window:renamed', this.window._payload());
        }
        return this;
    }

    /**
     * Panel and taskbar icon.
     *
     * @param {string} icon - Core icon name or text glyph.
     * @returns {Panel} This panel.
     */
    setIcon(icon)
    {
        if (this._icon)
        {
            renderIcon(this._icon, icon);
        }

        if (this._pendingWindow)
        {
            this._pendingWindow.icon = icon;
        }

        if (this.window)
        {
            this.window.icon = icon;
            EVENTS.emit('window:renamed', this.window._payload());
        }

        return this;
    }

    /* Content */

    /**
     * Content area reset.
     * 
     * @returns {Panel} This panel (for chaining).
     */
    clearContent()
    {
        this._content.innerHTML = '';
        return this;
    }

    /**
     * Content area children.
     * 
     * @param {...HTMLElement} nodes Nodes to append.
     * @returns {Panel} This panel (for chaining).
     */
    appendContent(...nodes)
    {
        for (const n of nodes) this._content.appendChild(n);
        return this;
    }

    /* Lifecycle */

    /**
     * Post-mount window behavior. Window attachment requires a mounted, measurable element. Attaches the Window wrapper if draggable was
     * requested. Idempotent.
     * 
     * @throws {Error} When window creation fails.
     */
    mountWindow()
    {
        if (!this._pendingWindow || this.window) return;

        const pending = this._pendingWindow;
        this._pendingWindow = null;

        try
        {
            this.window = new Window(
            {
                id: this._id,
                element: this.el,
                header: this._header,
                label: pending.label,
                icon: pending.icon,
                taskbarGroup: pending.taskbarGroup,
                showInTaskbar: pending.showInTaskbar,
                showMinimize: pending.showMinimize,
                showMaximize: pending.showMaximize,
                persistInTaskbar: pending.persistInTaskbar,
                autoMaximizeMobile: pending.autoMaximizeMobile,
                zIndexBase: this._zIndexBase,
                minWidth: this._minWidth,
                minHeight: this._minHeight
            });
        }
        catch (err)
        {
            // Retry after a failed Window constructor
            this._pendingWindow = pending;
            throw err;
        }
    }

    /**
     * Panel teardown.
     */
    destroy()
    {
        if (this.window)
        {
            this.window.destroy();
            this.window = null;
        }
        this.el.remove();
    }
}