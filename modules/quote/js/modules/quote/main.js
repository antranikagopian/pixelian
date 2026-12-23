/**
 * Configurable quotation panel with timed rotation and navigation.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { Panel, resolvePanelOptions } from '../../core/panel.js';
import { createActionButton, setActionIcon } from '../../core/buttons.js';
import { TextRotator } from '../../core/rotator.js';
import { normalizeQuotes, formatQuoteAttribution, getQuotePermalink, createQuoteActions, createQuoteDate } from './utils.js';
import { createTagList } from '../../core/tags.js';
import { prefersReducedMotion } from '../../core/utils.js';
import { EVENTS } from '../../core/events.js';
import { WINDOW_REGISTRY } from '../../core/window.js';
import { buildPath } from '../../core/strings.js';

/* CONSTANTS */

const DEFAULT_PANEL = Object.freeze(
{
    enabled: true,
    showFrame: true,
    showHeader: false,
    id: 'quote',
    icon: 'pixel',
    draggable: false,
    showMinimize: true,
    showMaximize: true,
    showInTaskbar: true,
    persistInTaskbar: false,
    startClosed: false,
    autoExpand: true,
    autoMaximizeMobile: true,
    zIndexBase: 3000,
    minWidth: 260,
    minHeight: 80
});

const POSITIONS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

/* STATE */

let _registeredOptions = null;
let _windowPromise = null;
let _managedInstance = null;

/* HELPERS */

/**
 * Resolve quotation panel configuration.
 *
 * @param {Object} [panel] - Quotation panel overrides.
 * @returns {Object} Resolved panel configuration.
 */
function resolveQuotePanel(panel)
{
    return resolvePanelOptions(
        DEFAULT_PANEL,
        window.__SITE_DATA__?.panelDefaults,
        panel
    );
}

/**
 * Determine whether the configured panel supports window behavior.
 *
 * @param {Object} [panel] - Panel configuration.
 * @returns {boolean} Whether window behavior is enabled.
 */
function isWindowPanel(panel = {})
{
    return panel.showFrame !== false
        && panel.showHeader === true
        && panel.draggable === true;
}

/* PUBLIC API */

export class Quote
{
    /**
     * Configure an independent quotation panel.
     *
     * @param {Object} [options] - Module options.
     * @param {string} [options.target='#module'] - Mount selector.
     * @param {string} [options.position='first'] - Mount position.
     * @param {Object} [options.data] - Quote JSON data.
     * @param {Object|null} [options.delegatedPaths=null] - Peer paths.
     */
    constructor({ target = '#module', position = 'first', data, delegatedPaths = null } = {})
    {
        const panel = resolveQuotePanel(data?.panel);

        this._panelOptions = panel;

        this._container = panel.enabled
            ? document.querySelector(target)
            : null;

        this._position = position;
        this._display = data?.display || {};
        this._showFrame = panel.showFrame;
        this._showHeader = this._showFrame && panel.showHeader;
        this._draggable = isWindowPanel(panel);
        this._windowId = panel.id || DEFAULT_PANEL.id;
        this._startClosed = this._draggable && panel.startClosed;

        this._counterInHeader = this._showHeader
            && ['auto', 'titlebar'].includes(this._display.counterPosition ?? 'auto');

        this._headerTitle = null;
        this._windowEventUnsubs = [];

        this._items = normalizeQuotes(data?.quotes);
        this._automatic = data?.rotation?.enabled !== false;
        this._shuffle = data?.rotation?.shuffle === true;

        const interval = data?.rotation?.intervalMs;
        const transition = data?.rotation?.transitionMs;
        const paths = delegatedPaths ?? data?.deepLinks ?? {};

        this._intervalMs = Number.isInteger(interval) && interval >= 1000 && interval <= 2147483647 ? interval : 15000;
        this._transitionMs = Number.isInteger(transition) && transition >= 0 && transition <= 1000 ? transition : 200;
        this._title = panel.title ?? (
            typeof this._display.title === 'string'
                ? this._display.title.trim()
                : 'Quote'
        );

        this._pathEnabled = paths.pathEnabled !== false;
        this._pathPrefix = typeof paths.pathPrefix === 'string'
            ? paths.pathPrefix
            : '';

        this._handlePaths = this._pathEnabled && delegatedPaths === null;
        this._collectionOpen = false;

        this._panel = null;
        this._rotator = null;
        this._animation = null;
        this._listeners = new AbortController();
        this._slots = new Map();
        this._destroyed = false;
        this._hovered = false;
        this._focused = false;
        this._interactionSuspended = false;
    }

    /**
     * Mount the enabled panel when valid quotation data is available.
     *
     * @returns {Promise<Quote>} Initialized instance.
     */
    async init()
    {
        if (this._destroyed || this._panel || !this._container || !this._items.length) return this;

        this._rotator = new TextRotator(this._items, {
            intervalMs: this._intervalMs,
            shuffle: this._shuffle,
            onChange: (item, index, reason) => this._render(item, index, reason)
        });

        const title = this._display.showTitle !== false ? this._title : '';

        if (this._draggable && WINDOW_REGISTRY.has(this._windowId))
        {
            throw new Error(`Quote: window ID "${this._windowId}" is already in use.`);
        }

        const classes = ['module-quote'];

        if (!this._showFrame) classes.push('is-unframed');
        if (this._draggable) classes.push('is-window');

        this._panel = new Panel(
        {
            ...this._panelOptions,
            title,
            label: this._panelOptions.label ?? (this._title || 'Quote'),
            showHeader: this._showHeader,
            id: this._draggable ? this._windowId : null,
            draggable: this._draggable,
            className: classes.join(' ')
        });

        this._headerTitle = title;

        this._panel.element.setAttribute('role', 'region');
        this._panel.element.setAttribute('aria-label', this._title || 'Quote');

        this._build();
        this._render(this._rotator.current, this._rotator.index, 'initial');
        this._panel.mount(this._container, this._position);

        if (this._draggable)
        {
            this._panel.mountWindow();
        }

        this._bind();

        if (this._automatic && !prefersReducedMotion()) this._rotator.start();

        if (this._startClosed)
        {
            this._panel.window.close();
        }

        if (this._handlePaths) this._applyPath();

        this._syncControls();

        return this;
    }

    /**
     * Open the window with a quotation or the collection.
     *
     * @param {Object} [options] - Requested presentation.
     * @param {string|null} [options.id=null] - Quotation identifier.
     * @param {boolean} [options.collection=false] - Show collection.
     * @returns {boolean} Whether the window was opened.
     */
    open({ id = null, collection = false } = {})
    {
        const win = this._panel?.window;

        if (this._destroyed || !win) return false;

        const item = id === null
            ? null
            : this._items.find(quote => quote.id === id);

        if (id !== null && !item) return false;

        win.restore();

        if (collection)
        {
            this._setCollection(true);
        }
        else
        {
            this._setCollection(false);

            if (item)
            {
                this._setPlaying(false);
                this._rotator.select(item);
            }
            else
            {
                const random = this._items[Math.floor(Math.random() * this._items.length)];

                this._rotator.select(random);
            }
        }

        this._syncSuspension();
        win.focus();

        return true;
    }

    /**
     * Release listeners, animations, timers, and the mounted panel.
     */
    destroy()
    {
        if (this._destroyed) return;

        this._destroyed = true;

        if (_managedInstance === this)
        {
            _managedInstance = null;
            _windowPromise = null;
        }

        this._listeners.abort();

        for (const unsubscribe of this._windowEventUnsubs)
        {
            unsubscribe();
        }

        this._windowEventUnsubs.length = 0;

        this._animation?.cancel();
        this._rotator?.destroy();
        this._panel?.destroy();

        this._panel = null;
        this._rotator = null;
        this._slots.clear();
    }

    /* RENDERING */

    /**
     * Create a module element with a scoped class.
     *
     * @param {string} tag - Element name.
     * @param {string} name - Class suffix.
     * @returns {HTMLElement} New element.
     */
    _element(tag, name)
    {
        const element = document.createElement(tag);
        element.className = `module-quote-${name}`;

        return element;
    }

    /**
     * Create a row with independent left and right slots.
     *
     * @param {string} position - Top or bottom row.
     * @returns {HTMLElement} New row.
     */
    _row(position)
    {
        const row = this._element('div', 'row');

        for (const side of ['left', 'right'])
        {
            const slot = this._element('div', 'slot');
            slot.classList.add(`module-quote-slot-${side}`);

            this._slots.set(`${position}-${side}`, slot);
            row.appendChild(slot);
        }

        return row;
    }

    /**
     * Place an element in a configured slot.
     *
     * @param {HTMLElement} element - Element to place.
     * @param {string} position - Configured position.
     * @param {string} fallback - Default position.
     */
    _place(element, position, fallback)
    {
        const slot = POSITIONS.includes(position) ? position : fallback;
        this._slots.get(slot).appendChild(element);
    }

    /**
     * Construct the panel and its optional elements.
     */
    _build()
    {
        const top = this._row('top');
        const bottom = this._row('bottom');
        const display = this._display;

        if (!this._showHeader && display.showTitle !== false && this._title)
        {
            this._titleElement = this._element('h2', 'title');

            this._place(this._titleElement, display.titlePosition, 'top-left');
        }

        if (display.showCounter !== false && !this._counterInHeader)
        {
            this._counter = this._element('span', 'counter');

            this._place(this._counter, display.counterPosition, 'top-right');
        }

        this._content = this._element('figure', 'content');
        this._text = this._element('blockquote', 'text');
        this._caption = this._element('figcaption', 'caption');
        this._metadata = this._element('div', 'metadata');

        this._content.append(this._text, this._caption);

        this._collection = this._element('ul', 'collection');
        this._collection.setAttribute('role', 'list');
        this._collection.hidden = true;

        this._rotationFooter = this._element('div', 'footer');

        this._leftActions = this._element('div', 'actions');
        this._leftActions.classList.add('core-actions');

        this._actions = this._element('div', 'current-actions');
        this._actions.classList.add('core-actions');

        this._leftActions.appendChild(this._actions);

        if (display.showCollection !== false && this._items.length > 1)
        {
            this._allQuotes = this._button(
                'list', 'All quotes', () => this._setCollection(true, true), false
            );

            this._leftActions.appendChild(this._allQuotes);
        }

        this._controls = this._element('div', 'controls');
        this._controls.classList.add('core-actions');
        this._controls.setAttribute('role', 'group');
        this._controls.setAttribute('aria-label', 'Quote controls');

        if (this._rotator.length > 1)
        {
            if (display.showControls !== false)
            {
                this._controls.appendChild(this._button(
                    'chevron-left', 'Previous quote', () => this._navigate(-1)
                ));
            }

            if (this._automatic)
            {
                this._toggle = this._button(
                    'play', 'Play quote rotation', () => this._setPlaying(!this._rotator.playing)
                );

                this._controls.appendChild(this._toggle);
            }

            if (display.showControls !== false)
            {
                this._controls.appendChild(this._button(
                    'chevron-right', 'Next quote', () => this._navigate(1)
                ));
            }
        }

        this._controls.hidden = !this._controls.childElementCount;

        this._rotationFooter.append(this._leftActions, this._controls);

        this._collectionFooter = this._element('div', 'collection-footer');
        this._collectionFooter.classList.add('core-actions');
        this._collectionFooter.hidden = true;

        this._back = this._button(
            'chevron-left', 'Back', () => this._setCollection(false, true), false
        );

        this._collectionFooter.appendChild(this._back);

        this._announcer = document.createElement('div');
        this._announcer.className = 'sr-only';
        this._announcer.setAttribute('aria-live', 'polite');
        this._announcer.setAttribute('aria-atomic', 'true');

        for (const row of [top, bottom])
        {
            for (const slot of row.children) slot.hidden = !slot.childElementCount;

            row.hidden = Array.from(row.children).every(slot => slot.hidden);
        }

        this._panel.appendContent(
            top,
            this._content,
            this._metadata,
            this._collection,
            bottom,
            this._rotationFooter,
            this._collectionFooter,
            this._announcer
        );
    }

    /**
     * Create a shared action bound to this instance.
     *
     * @param {string} icon - Core icon name.
     * @param {string} label - Accessible action label.
     * @param {Function} action - Activation callback.
     * @param {boolean} iconOnly - Hide the visible label.
     * @returns {HTMLElement} Shared action button.
     */
    _button(icon, label, action, iconOnly = true)
    {
        return createActionButton(icon, label,
        {
            iconOnly,
            onClick: action,
            signal: this._listeners.signal
        });
    }

    /**
     * Format the configured visible quotation attribution.
     *
     * @param {Object} item - Normalized quotation.
     * @returns {string} Formatted attribution.
     */
    _attribution(item)
    {
        return formatQuoteAttribution(item,
        {
            showAuthor: this._display.showAuthor !== false,
            showSource: this._display.showSource === true
        });
    }

    /**
     * Create shared actions for the supplied quotation.
     *
     * @param {Object} item - Normalized quotation.
     * @returns {HTMLElement} Quotation action container.
     */
    _createActions(item)
    {
        const url = this._pathEnabled
            ? getQuotePermalink(item.id, this._pathPrefix)
            : null;

        return createQuoteActions(item,
        {
            url,
            showCopy: this._display.showCopy !== false,
            showLink: this._display.showLink !== false
        });
    }

    /**
     * Render one quotation and its available metadata.
     *
     * @param {Object} item - Normalized quotation.
     * @param {number} index - Display position.
     * @param {string} reason - Initial, manual, or automatic change.
     */
    _render(item, index, reason)
    {
        this._text.textContent = item.text;

        const attribution = this._attribution(item);

        this._caption.textContent = attribution;
        this._caption.hidden = !attribution;

        this._metadata.replaceChildren();

        if (this._display.showTags !== false)
        {
            const tags = createTagList(item.tagLabels ?? item.tags);

            if (tags) this._metadata.appendChild(tags);
        }

        if (this._display.showPublishedAt !== false)
        {
            const date = createQuoteDate(item);

            if (date)
            {
                date.className = 'module-quote-date';
                this._metadata.appendChild(date);
            }
        }

        const previousActions = Array.from(
            this._actions.querySelectorAll('button, a')
        );

        const focused = previousActions.indexOf(document.activeElement);
        const actions = this._createActions(item);

        this._actions.replaceChildren(...actions.childNodes);
        this._actions.hidden = !this._actions.childElementCount;

        this._syncView();
        this._animation?.cancel();

        if (!this._collectionOpen && reason !== 'initial' && this._transitionMs && !prefersReducedMotion() && typeof this._content.animate === 'function')
        {
            this._animation = this._content.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                { duration: this._transitionMs }
            );
        }

        if (focused !== -1)
        {
            const currentActions = this._actions.querySelectorAll('button, a');

            const target = currentActions[focused]
                || this._allQuotes
                || this._controls.querySelector('button');

            if (target) target.focus({ preventScroll: true });
        }

        if (reason === 'manual')
        {
            const total = this._rotator.length;

            this._announcer.textContent = `${item.text}${attribution} Quote ${index + 1} of ${total}.`;
        }
    }

    /**
     * Construct the collection in its original configured order.
     */
    _buildCollection()
    {
        for (const item of this._items)
        {
            const entry = this._element('li', 'collection-item');
            const body = this._element('div', 'collection-body');
            const text = this._element('div', 'collection-text');

            if (item.id)
            {
                const identifier = this._element('div', 'collection-id');
                const button = this._element('button', 'collection-id-value');

                button.type = 'button';
                button.textContent = item.id;
                button.setAttribute('aria-label', `View quote ${item.id}`);

                button.addEventListener('click', () =>
                {
                    this._setPlaying(false);
                    this._rotator.select(item);
                    this._setCollection(false, true);
                }, { signal: this._listeners.signal });

                const label = document.createElement('span');

                label.className = 'core-meta-label';
                label.textContent = 'ID: ';

                identifier.append(label, button);
                entry.appendChild(identifier);
            }

            text.textContent = item.text;

            const attribution = this._attribution(item);

            if (attribution)
            {
                const caption = this._element('span', 'caption');

                caption.textContent = attribution;
                text.appendChild(caption);
            }

            body.appendChild(text);

            const actions = this._createActions(item);

            if (actions.childElementCount)
            {
                actions.classList.add('module-quote-collection-actions');
                body.appendChild(actions);
            }

            entry.appendChild(body);
            this._collection.appendChild(entry);
        }
    }

    /**
     * Switch between rotation and collection presentation.
     *
     * @param {boolean} active - Whether to show the collection.
     * @param {boolean} [focus=false] - Move focus to the new control.
     */
    _setCollection(active, focus = false)
    {
        if (this._collectionOpen === active) return;

        this._collectionOpen = active;

        if (active && !this._collection.childElementCount)
        {
            this._buildCollection();
        }

        this._animation?.cancel();
        this._syncView(active);
        this._syncSuspension();

        if (focus)
        {
            const target = active
                ? this._back
                : this._allQuotes || this._controls.querySelector('button');

            if (target)
            {
                target.focus({ preventScroll: true });
            }
            else
            {
                const root = this._panel.element;

                root.tabIndex = -1;
                root.focus({ preventScroll: true });
            }
        }
    }

    /**
     * Adjust the window height to its visible quotation content.
     *
     * @param {boolean} [growOnly=true] - Prevent shrinking.
     */
    _fitWindow(growOnly = true)
    {
        this._panel?.fitContentHeight({ growOnly });
    }

    /**
     * Synchronize visible content, controls, and position metadata.
     *
     * @param {boolean} [growOnly=true] - Prevent window shrinking.
     */
    _syncView(growOnly = true)
    {
        const collection = this._collectionOpen;
        const total = this._rotator.length;
        const title = collection ? 'Quotes' : this._title;
        const headerTitle = this._display.showTitle !== false && this._title ? title : '';

        this._panel.element.classList.toggle('is-collection', collection);
        this._panel.element.setAttribute('aria-label', title || 'Quote');

        if (this._showHeader && this._headerTitle !== headerTitle)
        {
            this._panel.setTitle(
                headerTitle,
                {
                    updateLabel: this._panelOptions.label == null && Boolean(headerTitle)
                }
            );

            this._headerTitle = headerTitle;
        }

        if (this._titleElement)
        {
            this._titleElement.textContent = title;
        }

        const counter = collection
            ? `${total} ${total === 1 ? 'entry' : 'entries'}`
            : `${this._rotator.index + 1} / ${total}`;

        if (this._counter)
        {
            this._counter.textContent = counter;
        }

        if (this._counterInHeader)
        {
            this._panel.setTitleMetadata(this._display.showCounter !== false ? `(${counter})` : '');
        }

        this._content.hidden = collection;
        this._collection.hidden = !collection;

        this._metadata.hidden = collection
            || !this._metadata.childElementCount;

        this._leftActions.hidden = this._actions.hidden && !this._allQuotes;

        this._rotationFooter.hidden = collection
            || (this._leftActions.hidden && this._controls.hidden);

        this._collectionFooter.hidden = !collection;

        this._fitWindow(growOnly);
    }

    /* DEEP LINKS */

    /**
     * Display a quotation or collection addressed by the path.
     *
     * Singular quotation paths normalize to the plural permalink.
     */
    _applyPath()
    {
        if (!this._handlePaths) return;

        const prefix = this._pathPrefix.split('/').filter(Boolean);
        const base = buildPath([...prefix, 'quotes']);
        const singularBase = buildPath([...prefix, 'quote']);
        const path = window.location.pathname.replace(/\/+$/, '');

        if (path === base)
        {
            this._panel.window?.restore();
            this._setCollection(true);
            return;
        }

        const singular = path.startsWith(singularBase + '/');

        if (!singular && !path.startsWith(base + '/')) return;

        const id = path.slice((singular ? singularBase : base).length + 1);
        const item = this._items.find(quote => quote.id && quote.id === id);

        if (!item) return;

        this._panel.window?.restore();
        this._setPlaying(false);
        this._setCollection(false);
        this._rotator.select(item);

        if (singular)
        {
            const url = new URL(getQuotePermalink(item.id, this._pathPrefix));

            url.search = window.location.search;
            url.hash = window.location.hash;

            // URL normalization must not interrupt quotation selection.
            try
            {
                history.replaceState(history.state, '', url.href);
            }
            catch {}
        }
    }

    /* PLAYBACK */

    /**
     * Update the playback button to reflect the requested state.
     */
    _syncControls()
    {
        if (!this._toggle) return;

        const playing = this._rotator.playing;
        const label = playing ? 'Pause quote rotation' : 'Play quote rotation';

        this._toggle.title = label;
        this._toggle.setAttribute('aria-label', label);

        setActionIcon(this._toggle, playing ? 'pause' : 'play');
    }

    /**
     * Set the requested playback state.
     *
     * @param {boolean} playing - Whether to play automatically.
     */
    _setPlaying(playing)
    {
        if (playing)
        {
            this._interactionSuspended = false;
            this._syncSuspension();
            this._rotator.start();
        }
        else
        {
            this._rotator.pause();
        }

        this._syncControls();
    }

    /**
     * Pause automatic playback and navigate manually.
     *
     * @param {number} step - Navigation direction.
     */
    _navigate(step)
    {
        this._setPlaying(false);

        if (step < 0) this._rotator.previous();
        else this._rotator.next();
    }

    /**
     * Synchronize temporary playback suspension.
     */
    _syncSuspension()
    {
        const win = this._panel?.window;

        this._rotator?.setSuspended(
            document.hidden
            || this._interactionSuspended
            || this._collectionOpen
            || Boolean(win && !win.isVisible)
        );
    }

    /**
     * Track pointer and focus interaction independently.
     *
     * @param {string} type - Pointer or focus interaction.
     * @param {boolean} active - Current interaction state.
     */
    _setInteraction(type, active)
    {
        const wasActive = this._hovered || this._focused;

        if (type === 'pointer') this._hovered = active;
        else this._focused = active;

        const isActive = this._hovered || this._focused;

        if (wasActive !== isActive) this._interactionSuspended = isActive;

        this._syncSuspension();
    }

    /**
     * Bind page visibility, motion preferences, and interaction.
     */
    _bind()
    {
        const root = this._panel.element;
        const options = { signal: this._listeners.signal };

        this._syncSuspension();

        if (this._draggable)
        {
            const onWindowState = event =>
            {
                if (event.id !== this._windowId) return;

                if (!this._panel.window.isVisible)
                {
                    this._hovered = false;
                    this._focused = false;
                    this._interactionSuspended = false;

                    this._animation?.cancel();
                }

                this._syncSuspension();
            };

            this._windowEventUnsubs.push(
                EVENTS.on('window:closed', onWindowState),
                EVENTS.on('window:minimized', onWindowState),
                EVENTS.on('window:restored', onWindowState)
            );
        }

        document.addEventListener('visibilitychange', () => this._syncSuspension(), options);

        if (this._handlePaths)
        {
            window.addEventListener('popstate', () => this._applyPath(), options);
        }

        root.addEventListener('focusin', event =>
        {
            this._setInteraction('focus', event.target !== root);
        }, options);

        root.addEventListener('focusout', event =>
        {
            if (!root.contains(event.relatedTarget)) this._setInteraction('focus', false);
        }, options);

        root.addEventListener('pointerenter', event =>
        {
            if (event.pointerType === 'mouse') this._setInteraction('pointer', true);
        }, options);

        root.addEventListener('pointerleave', event =>
        {
            if (event.pointerType === 'mouse') this._setInteraction('pointer', false);
        }, options);

        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

        motion.addEventListener('change', event =>
        {
            if (!event.matches) return;

            this._animation?.cancel();
            this._setPlaying(false);
        }, options);
    }
}

/**
 * Initialize an independent Quote instance.
 *
 * @param {Object} [options] - Quote constructor options.
 * @returns {Promise<Quote>} Initialized instance.
 */
export async function initQuote(options)
{
    const instance = new Quote(options);

    try
    {
        return await instance.init();
    }
    catch (err)
    {
        instance.destroy();
        throw err;
    }
}

/**
 * Initialize or reuse the managed quotation window.
 *
 * @param {Object} options - Quote constructor options.
 * @returns {Promise<Quote>} Managed quotation instance.
 */
function getManagedWindow(options)
{
    if (!_windowPromise)
    {
        _windowPromise = initQuote(options).then(instance =>
        {
            if (instance._panel?.window)
            {
                _managedInstance = instance;
            }
            else
            {
                _windowPromise = null;
            }

            return instance;
        }, err =>
        {
            _windowPromise = null;
            throw err;
        });
    }

    return _windowPromise;
}

/**
 * Initialize Quote using its registered module configuration.
 *
 * @param {Object} options - Registered module options.
 * @returns {Promise<Quote>} Initialized quotation instance.
 */
export function initRegisteredQuote(options)
{
    const panel = resolveQuotePanel(options.data?.panel);

    _registeredOptions =
    {
        ...options,
        data:
        {
            ...options.data,
            panel
        }
    };

    if (panel.enabled && isWindowPanel(panel))
    {
        return getManagedWindow(_registeredOptions);
    }

    return initQuote(_registeredOptions);
}

/**
 * Open or restore the managed quotation window.
 *
 * @param {Object} [options] - Requested presentation.
 * @param {string|null} [options.id=null] - Quotation identifier.
 * @param {boolean} [options.collection=false] - Show collection.
 * @returns {Promise<boolean>} Whether the window was opened.
 */
export async function openQuoteWindow({ id = null, collection = false } = {})
{
    if (!_registeredOptions) return false;

    const data = _registeredOptions.data || {};
    const quotes = normalizeQuotes(data.quotes);

    if (!quotes.length) return false;
    if (id !== null && !quotes.some(quote => quote.id === id)) return false;

    const paths = _registeredOptions.delegatedPaths
        ?? (data.panel?.enabled === false
            ? { pathEnabled: false }
            : data.deepLinks ?? {});

    const options =
    {
        ..._registeredOptions,
        delegatedPaths: paths,
        data:
        {
            ...data,
            panel:
            {
                ...data.panel,
                enabled: true,
                showFrame: true,
                showHeader: true,
                draggable: true,
                startClosed: false
            }
        }
    };

    const instance = await getManagedWindow(options);

    return instance.open({ id, collection });
}