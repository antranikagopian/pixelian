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

/* CONSTANTS */

const PANEL_FLAGS =
[
    'enabled',
    'showFrame',
    'showHeader',
    'draggable',
    'showMinimize',
    'showMaximize',
    'showInTaskbar',
    'persistInTaskbar',
    'startClosed',
    'autoExpand',
    'autoMaximizeMobile'
];

const PANEL_NUMBERS =
[
    'minWidth',
    'minHeight',
    'zIndexBase'
];

const PANEL_TEXT =
[
    'id',
    'title',
    'label',
    'icon'
];

/* PUBLIC API */

/**
 * Resolve panel configuration from successive override layers.
 * Site defaults apply to behavior rather than window identity.
 * Invalid and unsupported values retain the inherited value.
 *
 * @param {Object} [defaults] - Component fallback configuration.
 * @param {Object} [siteDefaults] - Shared application defaults.
 * @param {...Object} overrides - Successive configuration layers.
 * @returns {Object} Resolved panel configuration.
 */
export function resolvePanelOptions(defaults = {}, siteDefaults = {}, ...overrides)
{
    const result = {};
    const layers = [defaults, siteDefaults, ...overrides];

    for (const [index, layer] of layers.entries())
    {
        if (!layer || typeof layer !== 'object' || Array.isArray(layer)) continue;

        for (const key of PANEL_FLAGS)
        {
            if (Object.hasOwn(layer, key) && typeof layer[key] === 'boolean')
            {
                result[key] = layer[key];
            }
        }

        for (const key of PANEL_NUMBERS)
        {
            const value = layer[key];

            if (Object.hasOwn(layer, key) && Number.isSafeInteger(value) && value > 0 && value <= 2147482647)
            {
                result[key] = value;
            }
        }

        if (index === 1) continue;

        for (const key of PANEL_TEXT)
        {
            if (!Object.hasOwn(layer, key)) continue;

            const value = layer[key];

            if (value === null && (key === 'id' || key === 'label'))
            {
                result[key] = null;
            }
            else if (typeof value === 'string' && (key !== 'id' || value.trim()))
            {
                result[key] = value.trim();
            }
        }
    }

    return result;
}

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
     * @param {boolean} [options.autoExpand=false]
     *   Enable adaptive window height.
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
    constructor({ title = '', icon = '', showHeader = true, id = null, draggable = null, showMinimize = true, showMaximize = true, showInTaskbar = null, persistInTaskbar = false, autoExpand = false, autoMaximizeMobile = false, label = null, taskbarGroup = null, zIndexBase = 2000, minWidth = 260, minHeight = 80, className = '' } = {})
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
        this._autoExpand = autoExpand === true;
        this._autoMaximizeMobile = autoMaximizeMobile;
        this._zIndexBase = zIndexBase;
        this._minWidth = minWidth;
        this._minHeight = minHeight;
        this.window = null;
        this._windowEventUnsubs = [];

        this.el = document.createElement('div');
        this.el.className = 'core-panel' +
            (showHeader ? '' : ' core-panel-no-header') +
            (draggable && this._autoExpand ? ' core-panel-auto-expand' : '') +
            (className ? ' ' + className : '');

        this._header = null;
        this._icon = null;
        this._title = null;
        this._titleMetadata = null;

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

            const heading = document.createElement('div');
            heading.className = 'core-panel-heading';

            this._titleMetadata = document.createElement('span');
            this._titleMetadata.className = 'core-panel-title-metadata';
            this._titleMetadata.hidden = true;

            heading.append(this._title, this._titleMetadata);

            this._header.append(this._icon, heading);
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
     * Update the panel title and optionally the window label.
     *
     * @param {string} text - New title.
     * @param {Object} [options] - Title update options.
     * @param {boolean} [options.updateLabel=true] - Rename label.
     * @returns {Panel} This panel.
     */
    setTitle(text, { updateLabel = true } = {})
    {
        if (this._title)
        {
            this._title.textContent = text;
            this._title.title = text;
        }

        if (updateLabel)
        {
            if (this._pendingWindow)
            {
                this._pendingWindow.label = text;
            }

            if (this.window && this.window.label !== text)
            {
                this.window.label = text;
                EVENTS.emit('window:renamed', this.window._payload());
            }
        }

        return this;
    }

    /**
     * Set secondary titlebar text without changing the window label.
     *
     * @param {string} text - Metadata text or an empty string.
     * @returns {Panel} This panel.
     */
    setTitleMetadata(text)
    {
        if (this._titleMetadata)
        {
            this._titleMetadata.textContent = text;
            this._titleMetadata.hidden = !text;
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
     * Insert the panel without attaching window behavior.
     *
     * @param {HTMLElement} container - Mount container.
     * @param {'first'|'last'} [position='first'] - Mount position.
     */
    mount(container, position = 'first')
    {
        if (position === 'last')
        {
            container.appendChild(this.el);
        }
        else
        {
            container.insertBefore(this.el, container.firstChild);
        }
    }

    /**
     * Attach window behavior to a mounted, measurable panel.
     *
     * Repeated calls preserve the existing Window instance.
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
            // Retry after a failed Window constructor.
            this._pendingWindow = pending;
            throw err;
        }

        if (this._autoExpand)
        {
            const fit = event =>
            {
                if (this.window && event?.id === this.window.id)
                {
                    this.fitContentHeight();
                }
            };

            this._windowEventUnsubs.push(
                EVENTS.on('window:restored', fit),
                EVENTS.on('window:unmaximized', fit)
            );
        }

        this.fitContentHeight();
    }

    /**
     * Fit an adaptive window to its current content.
     *
     * @param {Object} [options] - Content sizing options.
     * @param {boolean} [options.growOnly=true] - Prevent shrinking.
     */
    fitContentHeight({ growOnly = true } = {})
    {
        if (!this._autoExpand) return;

        this.window?.fitContentHeight({ growOnly });
    }

    /**
     * Panel teardown.
     */
    destroy()
    {
        for (const unsubscribe of this._windowEventUnsubs)
        {
            unsubscribe();
        }

        this._windowEventUnsubs.length = 0;

        if (this.window)
        {
            this.window.destroy();
            this.window = null;
        }

        this.el.remove();
    }
}