/**
 * Draggable and resizable windows with responsive bounds,
 * geometry persistence, focus management, and lifecycle events.
 *
 * @copyright Copyright (c) 2026 Antranik Agopian
 * @license Pixelian License (see LICENSE)
 * @author Antranik Agopian <hello@antranik.dev>
 */

/* IMPORTS */

import { EVENTS } from './events.js';
import { ICON_MINIMIZE, ICON_MAXIMIZE, ICON_RESTORE, ICON_CLOSE } from './icons.js';
import { canSaveAppearance } from './storage.js';

/* STATE */

// Per-tier focus counters.
const _zIndexCounters = new Map();

/* CONSTANTS */

// Fallback dimensions used when offsetWidth / offsetHeight is 0.
const FALLBACK_WIDTH = 500;
const FALLBACK_HEIGHT = 400;

// Suspiciously small saved states below this threshold are ignored.
const MIN_SAVED_DIMENSION = 100;

// Global resize floors (overridable per-window via minWidth / minHeight).
const DEFAULT_MIN_WIDTH = 260;
const DEFAULT_MIN_HEIGHT = 80;

// Default tier for content panels.
const DEFAULT_Z_INDEX_BASE = 2000;

// Resize handle directions. 
// cx / cy describe the effect on the rect.
const RESIZE_DIRECTIONS =
[
    { name: 'n',  cx: 0,  cy: -1 },
    { name: 's',  cx: 0,  cy: 1  },
    { name: 'e',  cx: 1,  cy: 0  },
    { name: 'w',  cx: -1, cy: 0  },
    { name: 'ne', cx: 1,  cy: -1 },
    { name: 'nw', cx: -1, cy: -1 },
    { name: 'se', cx: 1,  cy: 1  },
    { name: 'sw', cx: -1, cy: 1  }
];

/* REGISTRY */

/**
 * Registry of all live Window instances by id.
 */
export const WINDOW_REGISTRY =
{
    _map: new Map(),

    /**
     * Window registration.
     *
     * @param {string} id - Window identifier.
     * @param {Window} win - Window instance.
     */
    set(id, win)
    {
        this._map.set(id, win);
    },

    /**
     * Registered window lookup.
     *
     * @param {string} id - Window identifier.
     * @returns {Window|null} Registered window or null.
     */
    get(id)
    {
        return this._map.get(id) || null;
    },

    /**
     * Registered windows in registration order.
     *
     * @returns {Window[]}
     */
    getAll()
    {
        return Array.from(this._map.values());
    },
    /**
     * Frontmost visible window.
     * 
     * @returns {Window|null}
     */
    getFrontmost()
    {
        let front = null;

        for (const win of this._map.values())
        {
            if (!win.isVisible || !win.element.isConnected) continue;

            if (!front)
            {
                front = win;
                continue;
            }

            const z = Number(win.element.style.zIndex) || 0;
            const frontZ = Number(front.element.style.zIndex) || 0;

            if (z > frontZ || (z === frontZ && front.element.compareDocumentPosition(win.element) & Node.DOCUMENT_POSITION_FOLLOWING))
            {
                front = win;
            }
        }

        return front;
    },
    /**
     * Window registration check.
     *
     * @param {string} id - Window identifier.
     * @returns {boolean}
     */
    has(id)
    {
        return this._map.has(id);
    },

    /**
     * Window registration removal.
     *
     * @param {string} id - Window identifier.
     */
    delete(id)
    {
        this._map.delete(id);
    }
};

/* HELPERS */

/**
 * Window event bus validation.
 *
 * @throws {Error} When required event methods are unavailable.
 */
function assertDependencies()
{
    if (typeof EVENTS?.on !== 'function' || typeof EVENTS?.emit !== 'function')
    {
        throw new Error(
            'Window: core/events.js is missing or does not export a working events bus.'
        );
    }
}

/* PUBLIC API */

export class Window
{
    /**
     * @param {Object} options
     * @param {string} options.id - Unique id (persistence key).
     * @param {HTMLElement} options.element - Root element to drag/resize.
     * @param {HTMLElement} options.header - Drag handle.
     * @param {string} [options.label] - Taskbar label.
     * @param {string} [options.icon] - Taskbar icon glyph.
     * @param {Object|null} [options.taskbarGroup=null] - Group.
     * @param {string} options.taskbarGroup.id - Group identifier.
     * @param {string} [options.taskbarGroup.label] - Group label.
     * @param {string} [options.taskbarGroup.icon] - Group icon.
     * @param {boolean} [options.showInTaskbar=true] - Show a taskbar button.
     * @param {boolean} [options.showMinimize=true] - Add a minimize button.
     * @param {boolean} [options.showMaximize=true] - Add a maximize button.
     * @param {boolean} [options.persistInTaskbar=false] - Keep the taskbar button visible 
     *   after the window is closed.
     * @param {boolean} [options.autoMaximizeMobile=false] - Auto-maximize on mobile (<=768px). 
     *   Default false so detail panels peek; the primary-interface panels opt in.
     * @param {number} [options.zIndexBase=2000] - Z-index tier base.
     * @param {number} [options.minWidth=260] - Resize floor width.
     * @param {number} [options.minHeight=80] - Resize floor height.
     * @throws {Error} When the event bus lacks required methods.
     * @throws {Error} When the ID, element, or header is missing.
     */
    constructor({ id, element, header, label = '', icon = '', taskbarGroup = null, showInTaskbar = true, showMinimize = true, showMaximize = true, persistInTaskbar = false, autoMaximizeMobile = false, zIndexBase = DEFAULT_Z_INDEX_BASE, minWidth = DEFAULT_MIN_WIDTH, minHeight = DEFAULT_MIN_HEIGHT } = {})
    {
        assertDependencies();
        if (!id) throw new Error('Window: id is required.');
        if (!element) throw new Error('Window: element is required.');
        if (!header) throw new Error('Window: header is required.');

        this.id = id;
        this.element = element;
        this.header = header;
        this.label = label || id;
        this.icon = icon || 'pixel';
        this.taskbarGroup = null;

        if (typeof taskbarGroup?.id === 'string' && taskbarGroup.id.trim())
        {
            const groupId = taskbarGroup.id.trim();
            const groupLabel = typeof taskbarGroup.label === 'string' ? taskbarGroup.label.trim() : '';
            const groupIcon = typeof taskbarGroup.icon === 'string' ? taskbarGroup.icon.trim() : '';

            this.taskbarGroup = Object.freeze(
            {
                id: groupId,
                label: groupLabel || groupId,
                icon: groupIcon || 'pixel'
            });
        }

        this.showInTaskbar = showInTaskbar;
        this.persistInTaskbar = persistInTaskbar;
        this._showMinimize = showMinimize;
        this._showMaximize = showMaximize;
        this._autoMaximizeMobile = autoMaximizeMobile;
        this._zIndexBase = zIndexBase;
        this._minWidth = minWidth;
        this._minHeight = minHeight;

        this._isDragging = false;
        this._isResizing = false;
        this._isMinimized = false;
        this._isMaximized = false;
        this._dragOffset = { x: 0, y: 0 };
        this._resizeDir = null;
        this._resizeStart = null;
        this._pos = { x: 0, y: 0 };
        this._preMaxRect = null;
        this._needsReset = false;
        this._btnMax = null;

        this.element.classList.add('core-panel-window');

        if (!this.element.hasAttribute('tabindex'))
        {
            this.element.tabIndex = -1;
        }

        this._controls = this._createControls();
        this.header.appendChild(this._controls);
        this._createResizeHandles();

        WINDOW_REGISTRY.set(id, this);
        this._loadState();

        this.focus();

        // Preserve handler references for removal during teardown.
        this._onHeaderDown = this._onHeaderDown.bind(this);
        this._onHeaderDblClick = this._onHeaderDblClick.bind(this);
        this._onElementMouseDown = this._onElementMouseDown.bind(this);
        this._onElementFocusIn = this._onElementFocusIn.bind(this);
        this._onDocMove = this._onDocMove.bind(this);
        this._onDocUp = this._onDocUp.bind(this);
        this._onResizeViewport = this._onResizeViewport.bind(this);

        this.header.addEventListener('mousedown', this._onHeaderDown);
        this.header.addEventListener('touchstart', this._onHeaderDown, { passive: false });
        this.header.addEventListener('dblclick', this._onHeaderDblClick);
        this.element.addEventListener('mousedown', this._onElementMouseDown);
        this.element.addEventListener('focusin', this._onElementFocusIn);
        window.addEventListener('resize', this._onResizeViewport);

        EVENTS.emit('window:opened', this._payload());

        if (this._shouldAutoMaximizeOnMobile() && this._autoMaximizeMobile)
        {
            this.maximize();
        }
    }

    /* PROPERTIES */

    /** 
     * @returns {boolean} 
     */
    get isMinimized()
    {
        return this._isMinimized;
    }

    /** 
     * @returns {boolean} 
     */
    get isMaximized()
    {
        return this._isMaximized;
    }

    /**
     * @returns {boolean} True when the window is neither closed.
     */
    get isVisible()
    {
        if (this._isMinimized) return false;
        return this.element.style.display !== 'none';
    }

    /** 
     * @returns {boolean} Reflects showMinimize option. 
     */
    get canMinimize()
    {
        return this._showMinimize;
    }

    /** 
     * @returns {boolean} Reflects showMaximize option. 
     */
    get canMaximize()
    {
        return this._showMaximize;
    }

    /* ACTIONS */

    /**
     * Window minimization and focus transfer. Emits window:minimized.
     * 
     * @returns {void}
     */
    minimize()
    {
        if (!this._showMinimize || this._isMinimized) return;

        const wasFrontmost = WINDOW_REGISTRY.getFrontmost() === this;

        this._isMinimized = true;
        this.element.classList.add('is-minimized');

        EVENTS.emit('window:minimized', this._payload());

        if (wasFrontmost)
        {
            WINDOW_REGISTRY.getFrontmost()?.focus();
        }
    }

    /** 
     * Window restoration and focus. Emits window:restored. 
     * Resets to default layout when reopening from closed. 
     */
    restore()
    {
        if (this._isMinimized)
        {
            this._isMinimized = false;
            this.element.classList.remove('is-minimized');
            this.focus();
            EVENTS.emit('window:restored', this._payload());
            return;
        }
        if (this.element.style.display === 'none')
        {
            if (this._needsReset)
            {
                this.element.style.visibility = 'hidden';
                this.element.style.display = '';
                this._needsReset = false;
                this._resetToDefault();
                this.element.style.visibility = '';
            }
            else
            {
                this.element.style.display = '';
            }
            this.focus();
            EVENTS.emit('window:restored', this._payload());
        }
    }

    /** 
     * minimize() <-> restore(). No-op if showMinimize is false. 
     */
    toggleMinimize()
    {
        if (!this._showMinimize) return;
        if (this._isMinimized) this.restore();
        else this.minimize();
    }

    /**
     * Maximized window bounds. fill the available space. 
     * Desktop uses a 20px viewport inset (CSS fallback). 
     * Mobile uses <main>'s bounds computed by _applyMaximizeBounds() 
     * so the panel never overlaps the sticky header or the footer/taskbar.
     */
    maximize()
    {
        if (!this._showMaximize) return;
        if (this._isMaximized) return;
        this._preMaxRect = {
            x: this._pos.x,
            y: this._pos.y,
            width: this.element.offsetWidth,
            height: this.element.offsetHeight
        };
        this._isMaximized = true;
        this.element.classList.add('is-maximized');

        this._applyMaximizeBounds();

        if (this._btnMax)
        {
            this._btnMax.innerHTML = ICON_RESTORE;
            this._btnMax.setAttribute('aria-label', 'Restore');
        }

        EVENTS.emit('window:maximized', this._payload());
    }

    /** 
     * Pre-maximize geometry. Emits window:unmaximized. 
     */
    unmaximize()
    {
        if (!this._isMaximized) return;
        this._isMaximized = false;
        this.element.classList.remove('is-maximized');

        this.element.style.removeProperty('--maximize-top');
        this.element.style.removeProperty('--maximize-bottom');
        this.element.style.removeProperty('--maximize-left');
        this.element.style.removeProperty('--maximize-right');

        if (this._preMaxRect)
        {
            this._applyRect(this._preMaxRect);
            this._preMaxRect = null;
        }
        if (this._btnMax)
        {
            this._btnMax.innerHTML = ICON_MAXIMIZE;
            this._btnMax.setAttribute('aria-label', 'Maximize');
        }
        EVENTS.emit('window:unmaximized', this._payload());
    }

    /** 
     * maximize() <-> unmaximize(). No-op if showMaximize is false. 
     */
    toggleMaximize()
    {
        if (!this._showMaximize) return;
        if (this._isMaximized) this.unmaximize();
        else this.maximize();
    }

    /* LIFECYCLE */

    /**
     * Window centering in the visible main area.
     * Use viewport bounds when the main area is unavailable.
     * 
     * @returns {void}
     */
    centerInMain()
    {
        if (!this.isVisible || this.isMaximized) return;

        const viewport = document.documentElement;
        const main = document.querySelector('main');
        const bounds = main?.getBoundingClientRect();

        let left = 0;
        let top = 0;
        let right = viewport.clientWidth;
        let bottom = viewport.clientHeight;

        if (bounds)
        {
            const header = document.querySelector('body > header');
            const headerBottom = header?.getBoundingClientRect().bottom ?? 0;

            const visibleLeft = Math.max(left, bounds.left);
            const visibleTop = Math.max(top, bounds.top, headerBottom);
            const visibleRight = Math.min(right, bounds.right);
            const visibleBottom = Math.min(bottom, bounds.bottom);

            if (visibleRight > visibleLeft && visibleBottom > visibleTop)
            {
                left = visibleLeft;
                top = visibleTop;
                right = visibleRight;
                bottom = visibleBottom;
            }
        }

        // Reachable title bar.
        const width = this.element.offsetWidth;
        const height = this.element.offsetHeight;
        const x = left + Math.max(0, (right - left - width) / 2);
        const y = top + Math.max(0, (bottom - top - height) / 2);

        this._setPosition(Math.round(x), Math.round(y));
    }

    /**
     * Foreground window and keyboard focus.
     * 
     * @returns {void}
     */
    focus()
    {
        if (!this.isVisible) return;

        const base = this._zIndexBase;
        const max = base + 999;
        let counter = _zIndexCounters.get(base) || base;

        counter++;
        if (counter > max) counter = max;

        _zIndexCounters.set(base, counter);
        this.element.style.zIndex = String(counter);

        if (WINDOW_REGISTRY.getFrontmost() === this && !this.element.contains(document.activeElement))
        {
            this.element.focus({ preventScroll: true });
        }

        EVENTS.emit('window:focused', this._payload());
    }

    /** 
     * Closed window state. Emits window:closed. 
     */
    close()
    {
        const wasFrontmost = WINDOW_REGISTRY.getFrontmost() === this;

        this.element.style.display = 'none';
        if (this._canSaveLayout())
        {
            try
            {
                localStorage.removeItem(this._storageKey());
            }
            catch {}
        }

        this._isMinimized = false;
        this._isMaximized = false;
        this.element.classList.remove('is-minimized', 'is-maximized');
        this._preMaxRect = null;
        this._needsReset = true;

        if (this._btnMax)
        {
            this._btnMax.innerHTML = ICON_MAXIMIZE;
            this._btnMax.setAttribute('aria-label', 'Maximize');
        }

        EVENTS.emit('window:closed', this._payload());

        if (wasFrontmost)
        {
            WINDOW_REGISTRY.getFrontmost()?.focus();
        }
    }

    /**
     * Window teardown.
     */
    destroy()
    {
        const wasFrontmost = WINDOW_REGISTRY.getFrontmost() === this;

        window.removeEventListener('resize', this._onResizeViewport);
        this.header.removeEventListener('mousedown', this._onHeaderDown);

        if (this._resizeHandles)
        {
            for (const { el, handler } of this._resizeHandles)
            {
                el.removeEventListener('mousedown', handler);
                el.removeEventListener('touchstart', handler);
            }
            this._resizeHandles = null;
        }

        this.header.removeEventListener('touchstart', this._onHeaderDown);
        this.header.removeEventListener('dblclick', this._onHeaderDblClick);
        this.element.removeEventListener('mousedown', this._onElementMouseDown);
        this.element.removeEventListener('focusin', this._onElementFocusIn);

        // Document listeners during interrupted interactions.
        document.removeEventListener('mousemove', this._onDocMove);
        document.removeEventListener('touchmove', this._onDocMove);
        document.removeEventListener('mouseup', this._onDocUp);
        document.removeEventListener('touchend', this._onDocUp);
        this._isDragging = false;
        this._isResizing = false;

        WINDOW_REGISTRY.delete(this.id);
        EVENTS.emit('window:destroyed', this._payload());

        if (wasFrontmost)
        {
            WINDOW_REGISTRY.getFrontmost()?.focus();
        }
    }

    /* CONTROLS */

    /** 
     * Window header controls.
     */
    _createControls()
    {
        const wrap = document.createElement('div');
        wrap.className = 'core-panel-controls';

        if (this._showMinimize)
        {
            const btnMin = document.createElement('button');
            btnMin.className = 'core-panel-btn core-panel-btn-minimize';
            btnMin.type = 'button';
            btnMin.setAttribute('aria-label', 'Minimize');
            btnMin.innerHTML = ICON_MINIMIZE;
            btnMin.addEventListener('click', (e) =>
            {
                e.stopPropagation(); this.toggleMinimize();
            });
            wrap.appendChild(btnMin);
        }

        if (this._showMaximize)
        {
            const btnMax = document.createElement('button');
            btnMax.className = 'core-panel-btn core-panel-btn-maximize';
            btnMax.type = 'button';
            btnMax.setAttribute('aria-label', 'Maximize');
            btnMax.innerHTML = ICON_MAXIMIZE;
            btnMax.addEventListener('click', (e) =>
            {
                e.stopPropagation(); this.toggleMaximize();
            });
            this._btnMax = btnMax;
            wrap.appendChild(btnMax);
        }

        const btnClose = document.createElement('button');
        btnClose.className = 'core-panel-btn core-panel-btn-close';
        btnClose.type = 'button';
        btnClose.setAttribute('aria-label', 'Close');
        btnClose.innerHTML = ICON_CLOSE;
        btnClose.addEventListener('click', (e) =>
        {
            e.stopPropagation(); this.close();
        });
        wrap.appendChild(btnClose);

        return wrap;
    }

    /* RESIZE */

    /** 
     * Resize handles for all eight directions. 
     */
    _createResizeHandles()
    {
        this._resizeHandles = [];
        for (const dir of RESIZE_DIRECTIONS)
        {
            const handle = document.createElement('div');
            handle.className = `core-panel-resize core-panel-resize-${dir.name}`;
            handle.setAttribute('aria-hidden', 'true');

            const onDown = (e) => this._onResizeStart(e, dir);
            handle.addEventListener('mousedown', onDown);
            handle.addEventListener('touchstart', onDown, { passive: false });

            this._resizeHandles.push({ el: handle, handler: onDown });
            this.element.appendChild(handle);
        }
    }

    /** 
     * Initial resize geometry and pointer position. 
     * Captures start rect + pointer. 
     */
    _onResizeStart(e, dir)
    {
        if (this._isMaximized || this._isMinimized) return;

        const isTouch = e.type === 'touchstart';
        const point = isTouch ? e.touches[0] : e;
        if (!point) return;

        e.preventDefault();
        e.stopPropagation();

        this._isResizing = true;
        this._resizeDir = dir;

        const rect = this.element.getBoundingClientRect();
        this._resizeStart = {
            x: point.clientX,
            y: point.clientY,
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height
        };

        this.element.classList.add('is-resizing');
        this.focus();

        document.addEventListener('mousemove', this._onDocMove);
        document.addEventListener('touchmove', this._onDocMove, { passive: false });
        document.addEventListener('mouseup', this._onDocUp);
        document.addEventListener('touchend', this._onDocUp);
    }

    /** 
     * Pointer-relative resize bounds. 
     */
    _resizeMove(clientX, clientY)
    {
        const dir = this._resizeDir;
        const start = this._resizeStart;
        const dx = clientX - start.x;
        const dy = clientY - start.y;

        let width = start.width;
        let height = start.height;
        let left = start.left;
        let top = start.top;

        if (dir.cx === 1) width = start.width + dx;
        if (dir.cx === -1)
        {
            width = start.width - dx;
            left = start.left + dx;
        }
        if (dir.cy === 1) height = start.height + dy;
        if (dir.cy === -1)
        {
            height = start.height - dy;
            top = start.top + dy;
        }

        if (width < this._minWidth)
        {
            if (dir.cx === -1) left = start.left + (start.width - this._minWidth);
            width = this._minWidth;
        }
        if (height < this._minHeight)
        {
            if (dir.cy === -1) top = start.top + (start.height - this._minHeight);
            height = this._minHeight;
        }

        const clamped = this._clampRectToBounds({ x: left, y: top, width, height });

        this._pos = { x: clamped.x, y: clamped.y };
        this.element.style.left = clamped.x + 'px';
        this.element.style.top = clamped.y + 'px';
        this.element.style.width = clamped.width + 'px';
        this.element.style.height = clamped.height + 'px';
    }

    /* DRAG */

    /** 
     * Window drag from the header.
     */
    _onHeaderDown(e)
    {
        if (this._isMaximized) return;
        if (e.target.closest('.core-panel-btn')) return;
        if (e.target.closest('.core-panel-resize')) return;

        const isTouch = e.type === 'touchstart';
        const point = isTouch ? e.touches[0] : e;
        if (!point) return;

        e.preventDefault();

        const rect = this.element.getBoundingClientRect();
        this._dragOffset = {
            x: point.clientX - rect.left,
            y: point.clientY - rect.top
        };
        this._isDragging = true;
        this.element.classList.add('is-dragging');
        this.focus();

        document.addEventListener('mousemove', this._onDocMove);
        document.addEventListener('touchmove', this._onDocMove, { passive: false });
        document.addEventListener('mouseup', this._onDocUp);
        document.addEventListener('touchend', this._onDocUp);
    }

    /**
     * Header double-click maximize toggle. Skipped when
     * showMaximize is false and when the click lands on a control
     * button.
     * 
     * @param {MouseEvent} e
     */
    _onHeaderDblClick(e)
    {
        if (!this._showMaximize) return;
        if (e.target.closest('.core-panel-btn')) return;
        e.preventDefault();
        this.toggleMaximize();
    }

    /**
     * Foreground activation on pointer press. Buttons call stopPropagation 
     * in their own handlers, so this fires only for non-button events.
     */
    _onElementMouseDown()
    {
        this.focus();
    }

    /** 
     * Window activation on keyboard focus.
     */
    _onElementFocusIn()
    {
        if (WINDOW_REGISTRY.getFrontmost() !== this)
        {
            this.focus();
        }
    }

    /** 
     * Active move or resize operation. 
     */
    _onDocMove(e)
    {
        const isTouch = e.type === 'touchmove';
        const point = isTouch ? e.touches[0] : e;
        if (!point) return;

        if (this._isDragging)
        {
            e.preventDefault();
            this._moveTo(point.clientX - this._dragOffset.x, point.clientY - this._dragOffset.y);
        }
        else if (this._isResizing)
        {
            e.preventDefault();
            this._resizeMove(point.clientX, point.clientY);
        }
    }

    /** 
     * Drag and resize completion
     */
    _onDocUp()
    {
        if (this._isDragging)
        {
            this._isDragging = false;
            this.element.classList.remove('is-dragging');
        }
        if (this._isResizing)
        {
            this._isResizing = false;
            this._resizeDir = null;
            this._resizeStart = null;
            this.element.classList.remove('is-resizing');
        }
        document.removeEventListener('mousemove', this._onDocMove);
        document.removeEventListener('touchmove', this._onDocMove);
        document.removeEventListener('mouseup', this._onDocUp);
        document.removeEventListener('touchend', this._onDocUp);
        this._saveState();
    }

    /** 
     * Bounded window position 
     */
    _moveTo(x, y)
    {
        const w = this.element.offsetWidth;
        const h = this.element.offsetHeight;
        const clamped = this._clampRectToBounds({ x, y, width: w, height: h });

        this._pos = { x: clamped.x, y: clamped.y };
        this.element.style.left = clamped.x + 'px';
        this.element.style.top = clamped.y + 'px';
    }

    /* VIEWPORT */

    /** 
     * Desktop and mobile window bounds. viewport on desktop, <main> rect on mobile <=768px. 
     */
    _getBounds()
    {
        if (window.matchMedia('(max-width: 768px)').matches)
        {
            const main = document.querySelector('main');
            if (main)
            {
                const rect = main.getBoundingClientRect();
                if (rect.width > 100 && rect.height > 100)
                {
                    return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
                }
            }
        }
        return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
    }

    /**
     * @returns {boolean} True when the viewport matches the mobile breakpoint.
     */
    _shouldAutoMaximizeOnMobile()
    {
        return window.matchMedia('(max-width: 768px)').matches;
    }

    /**
     * Platform-specific maximized bounds.
     * Mobile insets exclude the header and footer.
     * Desktop uses the CSS fallback.
     */
    _applyMaximizeBounds()
    {
        if (!window.matchMedia('(max-width: 768px)').matches)
        {
            this.element.style.removeProperty('--maximize-top');
            this.element.style.removeProperty('--maximize-bottom');
            this.element.style.removeProperty('--maximize-left');
            this.element.style.removeProperty('--maximize-right');
            return;
        }

        const inset = 10;
        const main = document.querySelector('main');

        let topGap = inset;
        let bottomGap = inset;

        if (main)
        {
            const rect = main.getBoundingClientRect();
            topGap = Math.max(inset, rect.top + inset);
            bottomGap = Math.max(
                inset,
                window.innerHeight - (rect.top + rect.height) + inset
            );
        }

        // Horizontal: equal from viewport edges.
        this.element.style.setProperty('--maximize-left', inset + 'px');
        this.element.style.setProperty('--maximize-right', inset + 'px');
        this.element.style.setProperty('--maximize-top', topGap + 'px');
        this.element.style.setProperty('--maximize-bottom', bottomGap + 'px');
    }

    /** 
     * Window rectangle within active bounds
     */
    _clampRectToBounds({ x, y, width, height })
    {
        const b = this._getBounds();

        if (typeof width === 'number') width = Math.min(width, b.width);
        if (typeof height === 'number') height = Math.min(height, b.height);

        if (typeof x === 'number')
        {
            const maxX = b.x + b.width - (width ?? 0);
            x = Math.max(b.x, Math.min(x, maxX));
        }
        else
        {
            x = this._pos.x;
        }
        if (typeof y === 'number')
        {
            const maxY = b.y + b.height - (height ?? 0);
            y = Math.max(b.y, Math.min(y, maxY));
        }
        else
        {
            y = this._pos.y;
        }

        return { x, y, width, height };
    }

    /** 
     * Geometry on viewport resize. re-clamp, or recompute mobile maximize bounds.
     */
    _onResizeViewport()
    {
        // Hidden windows during viewport resize.
        if (!this.isVisible) return;

        if (this._isMaximized)
        {
            this._applyMaximizeBounds();
            return;
        }
        const w = this.element.offsetWidth;
        const h = this.element.offsetHeight;
        const clamped = this._clampRectToBounds({
            x: this._pos.x,
            y: this._pos.y,
            width: w,
            height: h
        });
        if (clamped.x !== this._pos.x || clamped.y !== this._pos.y)
        {
            this._setPosition(clamped.x, clamped.y);
            this._saveState();
        }
    }

    /* PERSISTENCE */

    /**
     * Layout persistence eligibility.
     * 
     * @returns {void}
     */
    saveLayout()
    {
        this._saveState();
    }

    /** 
     * Temporary window persistence.
     */
    _canSaveLayout()
    {
        return !this.element.hasAttribute('data-transient')
            && canSaveAppearance();
    }

    /** 
     * Installation-scoped geometry 
     */
    _storageKey()
    {
        return siteStorageKey(`panel:${this.id}:state`);
    }

    /**
     * Geometry persistence for visible, non-maximized windows.
     * Hidden windows can report zero dimensions.
     */
    _saveState()
    {
        if (!this._canSaveLayout()) return;
        if (this._isMaximized || this._isMinimized) return;
        if (this.element.style.display === 'none') return;
        const rect =
        {
            x: this._pos.x,
            y: this._pos.y,
            width: this.element.offsetWidth,
            height: this.element.offsetHeight
        };
        try
        {
            localStorage.setItem(this._storageKey(), JSON.stringify(rect));
        }
        catch {}
    }

    /**
     * Saved geometry or centered fallback. Missing or invalid saved geometry falls back to centering.
     * A saved state with width or height below MIN_SAVED_DIMENSION is
     * treated as corrupted (typically from an old save bug) and
     * ignored.
     */
    _loadState()
    {
        if (!this._canSaveLayout())
        {
            this._applyCenter();
            return;
        }

        let saved = null;
        try
        {
            const raw = localStorage.getItem(this._storageKey());
            if (raw) saved = JSON.parse(raw);
        }
        catch
        {
            saved = null;
        }

        const validSaved = saved
            && typeof saved.x === 'number'
            && typeof saved.y === 'number'
            && typeof saved.width === 'number'
            && saved.width >= MIN_SAVED_DIMENSION
            && typeof saved.height === 'number'
            && saved.height >= MIN_SAVED_DIMENSION;

        if (validSaved)
        {
            this.element.style.width = saved.width + 'px';
            this.element.style.height = saved.height + 'px';
            this._applyRect({
                x: saved.x,
                y: saved.y,
                width: this.element.offsetWidth || saved.width,
                height: this.element.offsetHeight || saved.height
            });
            return;
        }

        this._applyCenter();
    }

    /* LAYOUT */

    /**
     * Centering within the visible main area.
     * Use viewport bounds when the main area cannot be measured.
     * 
     * @returns {void}
     */
    _applyCenter()
    {
        const root = document.documentElement;
        const main = document.querySelector('main');
        const bounds = main?.getBoundingClientRect();

        let left = 0;
        let top = 0;
        let right = root.clientWidth;
        let bottom = root.clientHeight;

        if (bounds)
        {
            const header = document.querySelector('body > header');
            const headerBottom = header?.getBoundingClientRect().bottom ?? 0;

            const mainLeft = Math.max(0, bounds.left);
            const mainTop = Math.max(0, bounds.top, headerBottom);
            const mainRight = Math.min(right, bounds.right);
            const mainBottom = Math.min(bottom, bounds.bottom);

            if (mainRight > mainLeft && mainBottom > mainTop)
            {
                left = mainLeft;
                top = mainTop;
                right = mainRight;
                bottom = mainBottom;
            }
        }

        const availableWidth = right - left;
        const availableHeight = bottom - top;

        const width = this.element.offsetWidth || FALLBACK_WIDTH;
        const height = this.element.offsetHeight || FALLBACK_HEIGHT;

        this.element.style.width = `${Math.min(width, availableWidth)}px`;
        this.element.style.height = `${Math.min(height, availableHeight)}px`;

        // CSS minimums can affect the final rendered dimensions.
        const frame = this.element.getBoundingClientRect();
        const x = left + Math.max(0, (availableWidth - frame.width) / 2);
        const y = top + Math.max(0, (availableHeight - frame.height) / 2);

        this._setPosition(Math.round(x), Math.round(y));
    }

    /**
     * Default window size and position. On mobile, only panels that
     * opted into autoMaximizeMobile re-maximize here - the default
     * peek panels fall back to their CSS-defined size and centered
     * position, matching a fresh open.
     */
    _resetToDefault()
    {
        this.element.style.width = '';
        this.element.style.height = '';
        this.element.style.left = '';
        this.element.style.top = '';
        this._applyCenter();

        if (this._shouldAutoMaximizeOnMobile() && this._autoMaximizeMobile)
        {
            this.maximize();
        }
    }

    /** 
     * Bounded window rectangle 
     */
    _applyRect({ x, y, width, height })
    {
        const clamped = this._clampRectToBounds({ x, y, width, height });

        if (typeof clamped.width === 'number') this.element.style.width = clamped.width + 'px';
        if (typeof clamped.height === 'number') this.element.style.height = clamped.height + 'px';

        this._pos = { x: clamped.x, y: clamped.y };
        this.element.style.left = clamped.x + 'px';
        this.element.style.top = clamped.y + 'px';
    }

    /** 
     * Unclamped position requires valid coordinates. 
     * Caller must ensure x/y are valid. 
     */
    _setPosition(x, y)
    {
        this._pos = { x, y };
        this.element.style.left = x + 'px';
        this.element.style.top = y + 'px';
    }

    /* PAYLOAD */

    /** 
     * Window lifecycle event payload 
     */
    _payload()
    {
        return {
            id: this.id,
            label: this.label,
            icon: this.icon,
            taskbarGroup: this.taskbarGroup,
            showInTaskbar: this.showInTaskbar,
            persistInTaskbar: this.persistInTaskbar
        };
    }
}